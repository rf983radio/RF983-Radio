"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const stationTime = require("../station-time.js");

test("formats schedule timestamps in India Standard Time, not the device timezone", () => {
  const value = "2026-12-23T09:00:00Z";
  const english = stationTime.formatScheduleTime(value, "en");
  const malayalam = stationTime.formatScheduleTime(value, "ml");
  assert.match(english, /2:30/);
  assert.match(english, /IST$/);
  assert.match(malayalam, /2:30/);
  assert.match(malayalam, /IST$/);
  assert.notEqual(english, malayalam);
});

test("formats live status update times in the same station timezone", () => {
  assert.match(stationTime.formatStatusTime("2026-12-23T09:00:00Z", "en"), /2:30.*IST$/);
  assert.match(stationTime.formatStatusTime("2026-12-23T09:00:00Z", "ml"), /2:30.*IST$/);
});

test("rejects missing and invalid timestamps without throwing", () => {
  for (const value of ["", null, undefined, "not-a-date"]) {
    assert.equal(stationTime.formatScheduleTime(value, "en"), "");
    assert.equal(stationTime.formatStatusTime(value, "ml"), "");
  }
});

test("unknown language safely falls back to English", () => {
  assert.equal(
    stationTime.formatScheduleTime("2026-12-23T09:00:00Z", "fr"),
    stationTime.formatScheduleTime("2026-12-23T09:00:00Z", "en")
  );
});
