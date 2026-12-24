"use strict";

const assert = require("node:assert/strict");
const { describe, test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "public-status-validation.js"), "utf8");
const window = {};
vm.runInNewContext(source, { window, Date });
const validate = window.RF983PublicStatusValidation.validate;

function healthyStatus() {
  return {
    status: "playing",
    title: "RF983 Radio",
    kind: "music",
    item_id: "asset-001",
    updated_at: "2026-12-23T10:00:00+05:30",
    stale: false,
    listener_status: "healthy",
    listener_verified: true,
    listener_checked_at: "2026-12-23T10:00:00Z"
  };
}

describe("RF983 public live-status contract", () => {
  test("accepts a complete healthy public status", () => {
    assert.equal(validate(healthyStatus()).ok, true);
  });

  test("accepts valid offline state with unverified listener", () => {
    const value = healthyStatus();
    value.status = "offline";
    value.stale = true;
    value.listener_status = "offline";
    value.listener_verified = false;
    value.title = null;
    value.kind = null;
    value.item_id = null;
    assert.equal(validate(value).ok, true);
  });

  test("rejects non-object payloads", () => {
    for (const value of [null, [], "playing", 42]) {
      assert.equal(validate(value).ok, false);
    }
  });

  test("rejects unknown fields that could expose private data", () => {
    const value = healthyStatus();
    value.operator_token = "must-not-be-public";
    assert.equal(validate(value).ok, false);
  });

  test("requires explicit status, stale and listener verification fields", () => {
    for (const key of ["status", "updated_at", "stale", "listener_status", "listener_verified", "listener_checked_at"]) {
      const value = healthyStatus();
      delete value[key];
      assert.equal(validate(value).ok, false, key);
    }
  });

  test("rejects malformed types instead of coercing them", () => {
    for (const [key, invalid] of [
      ["stale", "false"],
      ["listener_verified", 1],
      ["listener_status", "HEALTHY"],
      ["title", 123],
      ["item_id", {}]
    ]) {
      const value = healthyStatus();
      value[key] = invalid;
      assert.equal(validate(value).ok, false, key);
    }
  });

  test("rejects contradictory listener status and verification", () => {
    const value = healthyStatus();
    value.listener_status = "degraded";
    assert.equal(validate(value).ok, false);
    value.listener_status = "healthy";
    value.listener_verified = false;
    assert.equal(validate(value).ok, false);
  });

  test("rejects timestamps without explicit timezone or invalid dates", () => {
    for (const timestamp of [
      "2026-12-23T10:00:00",
      "not-a-date",
      "2026-99-99T10:00:00Z"
    ]) {
      const value = healthyStatus();
      value.updated_at = timestamp;
      assert.equal(validate(value).ok, false, timestamp);
    }
  });

  test("accepts nullable timestamps but rejects malformed optional fields", () => {
    const value = healthyStatus();
    value.updated_at = null;
    value.listener_checked_at = null;
    assert.equal(validate(value).ok, true);
    value.kind = false;
    assert.equal(validate(value).ok, false);
  });

  test("matches server probe identifier types and rejects unsafe numeric IDs", () => {
    const value = healthyStatus();
    value.item_id = 123;
    assert.equal(validate(value).ok, true);
    value.item_id = Number.MAX_SAFE_INTEGER + 1;
    assert.equal(validate(value).ok, false);
    value.item_id = {};
    assert.equal(validate(value).ok, false);
  });

  test("rejects impossible calendar dates and invalid clock or offset values", () => {
    for (const timestamp of [
      "2026-02-30T10:00:00Z",
      "2026-12-23T24:00:00Z",
      "2026-12-23T10:60:00Z",
      "2026-12-23T10:00:60Z",
      "2026-12-23T10:00:00+24:00",
      "2026-12-23T10:00:00+05:60"
    ]) {
      const value = healthyStatus();
      value.updated_at = timestamp;
      assert.equal(validate(value).ok, false, timestamp);
    }
  });

  test("requires fresh playout and independent listener timestamps for ON AIR", () => {
    const value = healthyStatus();
    const nowMs = Date.parse("2026-12-24T10:00:00Z");
    value.updated_at = "2026-12-24T09:59:30Z";
    value.listener_checked_at = "2026-12-24T09:59:20Z";
    assert.equal(window.RF983PublicStatusValidation.isFresh(value, { nowMs }), true);

    value.updated_at = "2026-12-24T09:59:14Z";
    assert.equal(window.RF983PublicStatusValidation.isFresh(value, { nowMs }), false,
      "status older than 45 seconds must fail closed");

    value.updated_at = "2026-12-24T09:59:30Z";
    value.listener_checked_at = "2026-12-24T09:58:59Z";
    assert.equal(window.RF983PublicStatusValidation.isFresh(value, { nowMs }), false,
      "listener probe older than 60 seconds must fail closed");
  });

  test("rejects missing, malformed and excessively future-dated freshness evidence", () => {
    const nowMs = Date.parse("2026-12-24T10:00:00Z");
    const value = healthyStatus();
    assert.equal(window.RF983PublicStatusValidation.isFresh(value, { nowMs }), false,
      "null timestamps cannot verify ON AIR");
    value.updated_at = "2026-12-24T10:00:31Z";
    value.listener_checked_at = "2026-12-24T10:00:00Z";
    assert.equal(window.RF983PublicStatusValidation.isFresh(value, { nowMs }), false);
    value.updated_at = "2026-12-24T10:00:00Z";
    value.listener_checked_at = "not-a-timestamp";
    assert.equal(window.RF983PublicStatusValidation.isFresh(value, { nowMs }), false);
  });

  test("rejects blank status values", () => {
    const value = healthyStatus();
    value.status = "   ";
    assert.equal(validate(value).ok, false);
  });

});
