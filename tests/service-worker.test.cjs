"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadWorker(missingAsset) {
  const listeners = {};
  const replies = [];
  const cache = {
    async match(url) {
      return missingAsset && url.endsWith(missingAsset) ? undefined : {};
    }
  };
  const context = {
    URL,
    Promise,
    Boolean,
    self: {
      location: { origin: "https://radio.example" },
      registration: { scope: "https://radio.example/" },
      addEventListener(name, callback) { listeners[name] = callback; },
      skipWaiting() {},
      clients: { claim: async () => {} }
    },
    caches: { open: async () => cache, keys: async () => [] },
    Response: { error() { return { error: true }; } },
    fetch: async () => ({ ok: true, type: "basic", clone() { return this; } })
  };
  vm.runInNewContext(fs.readFileSync("sw.js", "utf8"), context);
  return { listeners, replies };
}

test("service worker reports a complete shell and cached offline fallback", async () => {
  const { listeners } = loadWorker();
  let response;
  let waited;
  listeners.message({
    data: { type: "RF983_GET_CACHE_STATUS" },
    ports: [{ postMessage(value) { response = value; } }],
    waitUntil(promise) { waited = promise; }
  });
  await waited;
  assert.equal(response.type, "RF983_CACHE_STATUS");
  assert.equal(response.complete, true);
  assert.equal(response.offlineFallback, true);
  assert.equal(response.cachedCount, response.requiredCount);
});

test("service worker identifies an incomplete shell instead of claiming offline readiness", async () => {
  const { listeners } = loadWorker("offline.html");
  let response;
  let waited;
  listeners.message({
    data: { type: "RF983_GET_CACHE_STATUS" },
    ports: [{ postMessage(value) { response = value; } }],
    waitUntil(promise) { waited = promise; }
  });
  await waited;
  assert.equal(response.complete, false);
  assert.equal(response.offlineFallback, false);
  assert.ok(response.cachedCount < response.requiredCount);
});

test("service worker ignores unrelated message types", () => {
  const { listeners } = loadWorker();
  let replied = false;
  listeners.message({
    data: { type: "UNRELATED" },
    ports: [{ postMessage() { replied = true; } }],
    waitUntil() {}
  });
  assert.equal(replied, false);
});
