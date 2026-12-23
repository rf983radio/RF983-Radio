"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadWorker(missingAsset) {
  const listeners = {};
  const replies = [];
  const intercepted = [];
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
    caches: { open: async () => cache, keys: async () => [], match: async () => undefined },
    Response: { error() { return { error: true }; } },
    fetch: async () => ({ ok: true, type: "basic", clone() { return this; } })
  };
  vm.runInNewContext(fs.readFileSync("sw.js", "utf8"), context);
  return { listeners, replies, intercepted };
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


function dispatchFetch(listeners, request) {
  let responsePromise;
  listeners.fetch({
    request,
    respondWith(value) { responsePromise = value; }
  });
  return responsePromise;
}

test("service worker never intercepts public API requests", () => {
  const { listeners } = loadWorker();
  const response = dispatchFetch(listeners, {
    method: "GET",
    url: "https://radio.example/api/public/news",
    destination: "",
    headers: new Headers()
  });
  assert.equal(response, undefined);
});

test("service worker never intercepts audio, video or byte-range requests", () => {
  const { listeners } = loadWorker();
  const cases = [
    { method: "GET", url: "https://radio.example/stream", destination: "audio", headers: new Headers() },
    { method: "GET", url: "https://radio.example/clip", destination: "video", headers: new Headers() },
    { method: "GET", url: "https://radio.example/stream", destination: "", headers: new Headers({ Accept: "audio/mpeg" }) },
    { method: "GET", url: "https://radio.example/media/file", destination: "", headers: new Headers({ Range: "bytes=0-1023" }) }
  ];
  for (const request of cases) {
    assert.equal(dispatchFetch(listeners, request), undefined);
  }
});

test("service worker never intercepts cross-origin or non-GET requests", () => {
  const { listeners } = loadWorker();
  const cases = [
    { method: "GET", url: "https://external.example/app.js", destination: "script", headers: new Headers() },
    { method: "POST", url: "https://radio.example/submit", destination: "", headers: new Headers() }
  ];
  for (const request of cases) {
    assert.equal(dispatchFetch(listeners, request), undefined);
  }
});

test("service worker handles same-origin static assets with network-first fallback", () => {
  const { listeners } = loadWorker();
  const response = dispatchFetch(listeners, {
    method: "GET",
    url: "https://radio.example/app.js",
    destination: "script",
    headers: new Headers()
  });
  assert.ok(response instanceof Promise);
});
