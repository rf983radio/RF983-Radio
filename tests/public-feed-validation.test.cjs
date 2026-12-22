"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "public-feed-validation.js"), "utf8");
const commonJsModule = { exports: {} };
vm.runInNewContext(source, {
  module: commonJsModule,
  exports: commonJsModule.exports,
  Intl, Date, Object, Set, Number, String, RegExp
});
const { validate } = commonJsModule.exports;

function item(kind = "programme") {
  const value = {
    id: "show-1",
    kind,
    title: "Morning Mix",
    start_at: "2026-12-23T09:00:00+05:30",
    end_at: "2026-12-23T10:00:00+05:30",
    timezone: "Asia/Kolkata"
  };
  if (kind === "news") value.language = "ml";
  return value;
}

function feed(kind = "programme", items = [item(kind)]) {
  return {
    items,
    range: {
      from: "2026-12-22T00:00:00+00:00",
      to: "2026-12-29T00:00:00+00:00"
    }
  };
}

test("accepts a valid programme feed with IANA-consistent timestamps", () => {
  const result = validate(feed(), "programme");
  assert.equal(result.ok, true);
  assert.equal(result.items.length, 1);
});

test("accepts only Malayalam news metadata on the news feed", () => {
  assert.equal(validate(feed("news"), "news").ok, true);
  const invalid = item("news");
  invalid.language = "en";
  assert.equal(validate(feed("news", [invalid]), "news").ok, false);
});

test("accepts empty feeds with a valid requested range", () => {
  assert.equal(validate(feed("programme", []), "programme").ok, true);
  assert.equal(validate(feed("news", []), "news").ok, true);
});

test("rejects private fields, malformed envelope fields and invalid item kinds", () => {
  const privateItem = item();
  privateItem.media_path = "/private/audio.mp3";
  assert.equal(validate(feed("programme", [privateItem]), "programme").ok, false);

  const extraEnvelope = feed();
  extraEnvelope.debug = "private";
  assert.equal(validate(extraEnvelope, "programme").ok, false);

  const wrongKind = item();
  wrongKind.kind = "news";
  assert.equal(validate(feed("programme", [wrongKind]), "programme").ok, false);
});

test("rejects malformed or timezone-naive timestamps and reversed intervals", () => {
  const naive = item();
  naive.start_at = "2026-12-23T09:00:00";
  assert.equal(validate(feed("programme", [naive]), "programme").ok, false);

  const reversed = item();
  reversed.end_at = reversed.start_at;
  assert.equal(validate(feed("programme", [reversed]), "programme").ok, false);

  const invalidRange = feed();
  invalidRange.range.to = invalidRange.range.from;
  assert.equal(validate(invalidRange, "programme").ok, false);
});

test("rejects unknown IANA zones and timestamp offsets inconsistent with the zone", () => {
  const unknown = item();
  unknown.timezone = "Not/A_Real_Zone";
  assert.equal(validate(feed("programme", [unknown]), "programme").ok, false);

  const mismatch = item();
  mismatch.timezone = "America/New_York";
  assert.equal(validate(feed("programme", [mismatch]), "programme").ok, false);
});

test("detects duplicate occurrences across equivalent timestamp representations", () => {
  const original = item();
  const duplicate = { ...original, start_at: "2026-12-23T09:00:00.000+05:30" };
  assert.equal(validate(feed("programme", [original, duplicate]), "programme").ok, false);
});

test("accepts entries overlapping either edge of the requested window", () => {
  const startsBefore = item();
  startsBefore.start_at = "2026-12-22T05:00:00+05:30";
  startsBefore.end_at = "2026-12-22T06:30:00+05:30";
  assert.equal(validate(feed("programme", [startsBefore]), "programme").ok, true);

  const endsAfter = item();
  endsAfter.start_at = "2026-12-29T05:00:00+05:30";
  endsAfter.end_at = "2026-12-29T06:30:00+05:30";
  assert.equal(validate(feed("programme", [endsAfter]), "programme").ok, true);
});

test("rejects entries wholly outside the requested window", () => {
  const old = item();
  old.start_at = "2026-12-21T09:00:00+05:30";
  old.end_at = "2026-12-21T10:00:00+05:30";
  assert.equal(validate(feed("programme", [old]), "programme").ok, false);
});

test("rejects unsupported feed kinds and oversized item collections", () => {
  assert.equal(validate(feed(), "track").ok, false);
  const tooMany = Array.from({ length: 501 }, (_, index) => ({ ...item(), id: "id-" + index }));
  assert.equal(validate(feed("programme", tooMany), "programme").ok, false);
});
