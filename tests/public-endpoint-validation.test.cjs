"use strict";

const assert = require("node:assert/strict");
const { describe, test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "public-endpoint-validation.js"), "utf8");
const window = {};
vm.runInNewContext(source, { window, URL });
const validate = window.RF983EndpointValidation;

describe("RF983 public endpoint validation", () => {
  test("accepts canonical HTTPS stream and API endpoints", () => {
    assert.equal(validate.isPublicStreamUrl("https://radio.rf983.in/stream"), true);
    assert.equal(validate.isPublicApiBaseUrl("https://radio.rf983.in"), true);
    assert.equal(validate.isPublicApiBaseUrl("https://radio.rf983.in/"), true);
  });

  test("rejects non-HTTPS, relative and credential-bearing endpoints", () => {
    for (const value of [
      "http://radio.rf983.in/stream",
      "/stream",
      "https://user:secret@radio.rf983.in/stream",
      "https://radio.rf983.in:8443/stream",
      "https://radio.rf983.in/stream?token=x",
      "https://radio.rf983.in/stream#fragment"
    ]) assert.equal(validate.isPublicStreamUrl(value), false, value);
  });

  test("requires the exact public listener mount", () => {
    for (const path of ["/", "/rf983.mp3", "/stream/", "/stream/extra", "/api/live"]) {
      assert.equal(validate.isPublicStreamUrl("https://radio.rf983.in" + path), false, path);
    }
  });

  test("requires an origin-only API base", () => {
    for (const value of [
      "https://radio.rf983.in/api",
      "https://radio.rf983.in/api/live",
      "https://radio.rf983.in/?debug=1",
      "https://radio.rf983.in/#fragment"
    ]) assert.equal(validate.isPublicApiBaseUrl(value), false, value);
  });

  test("rejects placeholder, private and malformed hostnames", () => {
    for (const host of [
      "localhost",
      "radio.local",
      "radio.example",
      "radio.invalid",
      "192.168.1.20",
      "radio_rf983.in",
      "-radio.rf983.in",
      "radio..rf983.in",
      "singlelabel"
    ]) {
      assert.equal(validate.isPublicStreamUrl("https://" + host + "/stream"), false, host);
    }
  });

  test("requires stream and API to share the RF983-controlled public origin", () => {
    assert.equal(validate.endpointsShareOrigin(
      "https://radio.rf983.in/stream", "https://radio.rf983.in"
    ), true);
    assert.equal(validate.endpointsShareOrigin(
      "https://radio.rf983.in/stream", "https://api.rf983.in"
    ), false);
    assert.equal(validate.endpointsShareOrigin(
      "https://radio.rf983.in/stream", "https://radio.rf983.in/api"
    ), false);
    assert.equal(validate.endpointsShareOrigin(
      "http://radio.rf983.in/stream", "https://radio.rf983.in"
    ), false);
  });

  test("rejects non-string and whitespace-padded configuration", () => {
    for (const value of [null, undefined, 42, {}, " https://radio.rf983.in/stream "]) {
      assert.equal(validate.isPublicStreamUrl(value), false);
      assert.equal(validate.isPublicApiBaseUrl(value), false);
    }
  });
});
