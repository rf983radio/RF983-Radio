"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { create } = require("../public-feed-cache.js");

test("returns no snapshot before a successful feed response", () => {
  const cache = create();
  assert.equal(cache.read("/api/public/schedule"), null);
});

test("stores a bounded, sanitised snapshot for transient request failures", () => {
  const cache = create({ maxItems: 2 });
  const saved = cache.remember("/api/public/news", [
    { start_at: "2026-12-21T10:00:00+00:00", title: "Malayalam bulletin" },
    { start_at: "2026-12-21T11:00:00+00:00", title: "Second bulletin" },
    { start_at: "2026-12-21T12:00:00+00:00", title: "Not retained" }
  ]);
  assert.equal(saved.items.length, 2);
  assert.equal(saved.items[0].title, "Malayalam bulletin");
  assert.ok(Number.isFinite(saved.savedAt));
});

test("sanitises malformed items and caps untrusted text lengths", () => {
  const cache = create();
  const result = cache.remember("schedule", [
    null,
    { title: "x".repeat(250), start_at: "y".repeat(100) }
  ]);
  assert.equal(result.items[0].title, "Untitled item");
  assert.equal(result.items[1].title.length, 200);
  assert.equal(result.items[1].start_at.length, 80);
});

test("reads defensive copies so callers cannot mutate the saved snapshot", () => {
  const cache = create();
  cache.remember("schedule", [{ title: "Morning programme", start_at: "2026-12-21T08:00:00Z" }]);
  const first = cache.read("schedule");
  first.items[0].title = "tampered";
  assert.equal(cache.read("schedule").items[0].title, "Morning programme");
});

test("keeps independent feed snapshots and supports per-feed clearing", () => {
  const cache = create();
  cache.remember("schedule", [{ title: "Music" }]);
  cache.remember("news", [{ title: "Malayalam news" }]);
  cache.clear("schedule");
  assert.equal(cache.read("schedule"), null);
  assert.equal(cache.read("news").items[0].title, "Malayalam news");
  cache.clear();
  assert.equal(cache.read("news"), null);
});

test("rejects invalid keys and non-array feed payloads", () => {
  const cache = create();
  assert.throws(() => cache.remember("", []), TypeError);
  assert.throws(() => cache.remember("schedule", {}), TypeError);
});
