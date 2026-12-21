"use strict";

const CACHE_NAME = "rf983-shell-v5";
const PRECACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./config.js",
  "./player-controller.js",
  "./media-session.js",
  "./listener-diagnostics.js",
  "./public-poller.js",
  "./public-feed-cache.js",
  "./intro-player.js",
  "./favicon.svg",
  "./app-icon.svg",
  "./manifest.webmanifest",
  "./offline.html"
];
const STATIC_EXTENSIONS = /\.(?:css|js|svg|webmanifest|html)$/i;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith("rf983-shell-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;
  if (request.destination === "audio" || request.destination === "video" ||
      request.headers.get("Accept")?.includes("audio/") ||
      request.headers.has("Range")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () =>
        (await caches.match("./offline.html")) ||
        (await caches.match("./index.html"))
      )
    );
    return;
  }

  if (!STATIC_EXTENSIONS.test(url.pathname)) return;
  // Network-first keeps the installed shell current after deployments;
  // the last known-good static asset remains available when the device is offline.
  event.respondWith(
    fetch(request).then(async response => {
      if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    }).catch(async () => (await caches.match(request)) || Response.error())
  );
});
