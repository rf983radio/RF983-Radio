"use strict";

const CACHE_NAME = "rf983-shell-v12";
const PRECACHE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./config.js",
  "./i18n.js",
  "./public-endpoint-validation.js",
  "./public-status-validation.js",
  "./player-controller.js",
  "./media-session.js",
  "./listener-diagnostics.js",
  "./offline-readiness.js",
  "./public-poller.js",
  "./public-feed-cache.js",
  "./public-feed-validation.js",
  "./public-feed-view.js",
  "./station-time.js",
  "./intro-player.js",
  "./favicon.svg",
  "./app-icon.svg",
  "./manifest.webmanifest",
  "./offline.html"
];
const STATIC_EXTENSIONS = /\.(?:css|js|svg|webmanifest|html)$/i;


self.addEventListener("message", event => {
  if (!event.data || event.data.type !== "RF983_GET_CACHE_STATUS") return;
  const port = event.ports && event.ports[0];
  if (!port) return;

  const report = async () => {
    const cache = await caches.open(CACHE_NAME);
    const checks = await Promise.all(PRECACHE.map(async asset => {
      const url = new URL(asset, self.registration.scope).href;
      return Boolean(await cache.match(url));
    }));
    const cachedCount = checks.filter(Boolean).length;
    port.postMessage({
      type: "RF983_CACHE_STATUS",
      cacheName: CACHE_NAME,
      cachedCount,
      requiredCount: PRECACHE.length,
      complete: cachedCount === PRECACHE.length,
      offlineFallback: Boolean(await cache.match(new URL("./offline.html", self.registration.scope).href))
    });
  };

  const task = report().catch(() => {
    port.postMessage({ type: "RF983_CACHE_STATUS", error: "cache-inspection-failed" });
  });
  if (typeof event.waitUntil === "function") event.waitUntil(task);
});

self.addEventListener("install", event => {
  // Do not activate a worker with a partial offline shell. If any required
  // asset is unavailable, discard only this versioned cache and keep the
  // currently active worker and its cache untouched.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await cache.addAll(PRECACHE);
    } catch (error) {
      try {
        await caches.delete(CACHE_NAME);
      } catch {
        // Preserve the original precache failure as the install reason.
      }
      throw error;
    }
    self.skipWaiting();
  })());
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
