"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983PublicFeedCache = api;
})(typeof globalThis === "object" ? globalThis : this, function buildPublicFeedCache() {
  function create(options = {}) {
    const requestedLimit = Number(options.maxItems);
    const maxItems = Number.isFinite(requestedLimit)
      ? Math.min(100, Math.max(1, Math.floor(requestedLimit))) : 40;
    const snapshots = new Map();

    function remember(key, items) {
      if (typeof key !== "string" || !key.trim()) {
        throw new TypeError("a non-empty feed key is required");
      }
      if (!Array.isArray(items)) throw new TypeError("feed items must be an array");
      const safeItems = items.slice(0, maxItems).map(item => {
        const value = item && typeof item === "object" && !Array.isArray(item) ? item : {};
        return {
          start_at: typeof value.start_at === "string" ? value.start_at.slice(0, 80) : "",
          title: typeof value.title === "string" ? value.title.slice(0, 200) : "Untitled item"
        };
      });
      snapshots.set(key, { items: safeItems, savedAt: Date.now() });
      return read(key);
    }

    function read(key) {
      const snapshot = snapshots.get(key);
      if (!snapshot) return null;
      return {
        items: snapshot.items.map(item => ({ ...item })),
        savedAt: snapshot.savedAt
      };
    }

    function clear(key) {
      if (typeof key === "undefined") snapshots.clear();
      else snapshots.delete(key);
    }

    return { remember, read, clear };
  }

  return { create };
});
