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
  Intl, Date, Object, Set, Number, String, RegExp, Math
});
const { validate, validatePair } = commonJsModule.exports;

const RANGE_FROM = "2026-12-22T00:00:00+00:00";
const RANGE_TO = "2026-12-29T00:00:00+00:00";
const START_MS = Date.parse(RANGE_FROM);
const END_MS = Date.parse(RANGE_TO);
const NEWS_OFFSET_MS = 330 * 60 * 1000;
const HALF_HOUR_MS = 30 * 60 * 1000;

function item(kind = "programme", start = "2026-12-23T09:00:00+05:30") {
  const value = {
    id: "show-1",
    kind,
    title: kind === "news" ? "മലയാളം വാർത്ത" : "Morning Mix",
    start_at: start,
    end_at: kind === "news"
      ? new Date(Date.parse(start) + 600000).toISOString().replace("Z", "+00:00")
      : "2026-12-23T10:00:00+05:30",
    timezone: "Asia/Kolkata"
  };
  if (kind === "news") value.language = "ml";
  return value;
}

function programmeFeed(items = [item()]) {
  return { items, range: { from: RANGE_FROM, to: RANGE_TO } };
}

function completeNewsItems() {
  const items = [];
  let localCursor = Math.floor((START_MS + NEWS_OFFSET_MS) / HALF_HOUR_MS) * HALF_HOUR_MS;
  if (localCursor < START_MS + NEWS_OFFSET_MS) localCursor += HALF_HOUR_MS;
  for (let local = localCursor; local < END_MS + NEWS_OFFSET_MS; local += HALF_HOUR_MS) {
    const start = local - NEWS_OFFSET_MS;
    const startAt = new Date(start + NEWS_OFFSET_MS).toISOString().replace("Z", "+05:30");
    const endAt = new Date(start + 600000 + NEWS_OFFSET_MS).toISOString().replace("Z", "+05:30");
    items.push({
      id: "news-" + items.length,
      kind: "news",
      title: "മലയാളം വാർത്ത",
      start_at: startAt,
      end_at: endAt,
      timezone: "Asia/Kolkata",
      language: "ml"
    });
  }
  return items;
}

function newsFeed(items = completeNewsItems()) {
  return { items, range: { from: RANGE_FROM, to: RANGE_TO } };
}

test("accepts non-overlapping public programme and news collections", () => {
  const programmes = [
    { start_at: "2026-12-22T06:00:00+05:30", end_at: "2026-12-22T06:20:00+05:30" },
    { start_at: "2026-12-22T06:40:00+05:30", end_at: "2026-12-22T06:50:00+05:30" }
  ];
  const news = [
    { start_at: "2026-12-22T06:30:00+05:30", end_at: "2026-12-22T06:40:00+05:30" }
  ];
  assert.equal(validatePair(programmes, news).ok, true);
});

test("rejects programme and Malayalam news intervals that overlap", () => {
  const programmes = [
    { start_at: "2026-12-22T06:35:00+05:30", end_at: "2026-12-22T07:00:00+05:30" }
  ];
  const news = [
    { start_at: "2026-12-22T06:30:00+05:30", end_at: "2026-12-22T06:40:00+05:30" }
  ];
  const result = validatePair(programmes, news);
  assert.equal(result.ok, false);
  assert.match(result.reason, /overlaps/);
});

test("rejects malformed public collection intervals during cross-feed validation", () => {
  assert.equal(validatePair(null, []).ok, false);
  assert.equal(validatePair([{ start_at: "bad", end_at: "bad" }], []).ok, false);
});

test("accepts a valid programme feed with IANA-consistent timestamps", () => {
  const result = validate(programmeFeed(), "programme");
  assert.equal(result.ok, true);
  assert.equal(result.items.length, 1);
});

test("accepts complete Malayalam news cadence and exact ten-minute bulletins", () => {
  const result = validate(newsFeed(), "news");
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.items.length, 336);
});

test("rejects non-Malayalam news and wrong station timezone", () => {
  const invalidLanguage = completeNewsItems();
  invalidLanguage[0].language = "en";
  assert.equal(validate(newsFeed(invalidLanguage), "news").ok, false);

  const invalidZone = completeNewsItems();
  invalidZone[0].timezone = "UTC";
  assert.equal(validate(newsFeed(invalidZone), "news").ok, false);
});

test("rejects missing cadence slots and duplicate distinct IDs at one slot", () => {
  const missing = completeNewsItems();
  missing.splice(12, 1);
  assert.equal(validate(newsFeed(missing), "news").ok, false);

  const duplicate = completeNewsItems();
  duplicate[1] = { ...duplicate[0], id: "different-id-same-slot" };
  assert.equal(validate(newsFeed(duplicate), "news").ok, false);
});

test("rejects off-grid starts and non-600-second news duration", () => {
  const offGrid = completeNewsItems();
  offGrid[0].start_at = "2026-12-22T00:15:00+05:30";
  offGrid[0].end_at = "2026-12-22T00:25:00+05:30";
  assert.equal(validate(newsFeed(offGrid), "news").ok, false);

  const wrongDuration = completeNewsItems();
  wrongDuration[0].end_at = "2026-12-22T00:11:00+05:30";
  assert.equal(validate(newsFeed(wrongDuration), "news").ok, false);
});

test("empty programme feeds are valid but empty news feeds fail cadence acceptance", () => {
  assert.equal(validate(programmeFeed([]), "programme").ok, true);
  assert.equal(validate(newsFeed([]), "news").ok, false);
});

test("rejects private fields, malformed envelope fields and invalid item kinds", () => {
  const privateItem = item();
  privateItem.media_path = "/private/audio.mp3";
  assert.equal(validate(programmeFeed([privateItem]), "programme").ok, false);

  const extraEnvelope = programmeFeed();
  extraEnvelope.debug = "private";
  assert.equal(validate(extraEnvelope, "programme").ok, false);

  const wrongKind = item();
  wrongKind.kind = "news";
  assert.equal(validate(programmeFeed([wrongKind]), "programme").ok, false);
});

test("rejects malformed or timezone-naive timestamps and reversed intervals", () => {
  const naive = item();
  naive.start_at = "2026-12-23T09:00:00";
  assert.equal(validate(programmeFeed([naive]), "programme").ok, false);

  const reversed = item();
  reversed.end_at = reversed.start_at;
  assert.equal(validate(programmeFeed([reversed]), "programme").ok, false);

  const invalidRange = programmeFeed();
  invalidRange.range.to = invalidRange.range.from;
  assert.equal(validate(invalidRange, "programme").ok, false);
});

test("rejects unknown IANA zones and timestamp offsets inconsistent with the zone", () => {
  const unknown = item();
  unknown.timezone = "Not/A_Real_Zone";
  assert.equal(validate(programmeFeed([unknown]), "programme").ok, false);

  const mismatch = item();
  mismatch.timezone = "America/New_York";
  assert.equal(validate(programmeFeed([mismatch]), "programme").ok, false);
});

test("detects duplicate programme occurrences across equivalent timestamp representations", () => {
  const original = item();
  const duplicate = { ...original, start_at: "2026-12-23T09:00:00.000+05:30" };
  assert.equal(validate(programmeFeed([original, duplicate]), "programme").ok, false);
});

test("accepts programme entries overlapping either edge of the requested window", () => {
  const startsBefore = item();
  startsBefore.start_at = "2026-12-22T05:00:00+05:30";
  startsBefore.end_at = "2026-12-22T06:30:00+05:30";
  assert.equal(validate(programmeFeed([startsBefore]), "programme").ok, true);

  const endsAfter = item();
  endsAfter.start_at = "2026-12-29T05:00:00+05:30";
  endsAfter.end_at = "2026-12-29T06:30:00+05:30";
  assert.equal(validate(programmeFeed([endsAfter]), "programme").ok, true);
});

test("rejects entries wholly outside the requested window", () => {
  const old = item();
  old.start_at = "2026-12-21T09:00:00+05:30";
  old.end_at = "2026-12-21T10:00:00+05:30";
  assert.equal(validate(programmeFeed([old]), "programme").ok, false);
});

test("rejects unsupported feed kinds and oversized item collections", () => {
  assert.equal(validate(programmeFeed(), "track").ok, false);
  const tooMany = Array.from({ length: 501 }, (_, index) => ({ ...item(), id: "id-" + index }));
  assert.equal(validate(programmeFeed(tooMany), "programme").ok, false);
});
