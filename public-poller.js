"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983PublicPoller = api;
})(typeof globalThis === "object" ? globalThis : this, function buildPublicPoller() {
  function create(options) {
    if (!options || typeof options.task !== "function") {
      throw new TypeError("a polling task is required");
    }
    const doc = options.document || (typeof document === "object" ? document : null);
    const win = options.window || (typeof window === "object" ? window : null);
    if (!doc || !win || typeof win.setTimeout !== "function" ||
        typeof win.clearTimeout !== "function" ||
        typeof doc.addEventListener !== "function") {
      throw new TypeError("document and timer-capable window objects are required");
    }
    const intervalMs = Math.min(900000, Math.max(1000, Number(options.intervalMs) || 15000));
    const task = options.task;
    const onError = typeof options.onError === "function" ? options.onError : function () {};
    let timer = null;
    let controller = null;
    let active = false;
    let refreshRequested = false;
    let stopped = true;
    let destroyed = false;

    function clearScheduled() {
      if (timer !== null) {
        win.clearTimeout(timer);
        timer = null;
      }
    }
    function schedule() {
      if (stopped || destroyed || timer !== null || doc.visibilityState === "hidden") return;
      timer = win.setTimeout(() => {
        timer = null;
        void run();
      }, intervalMs);
    }
    async function run() {
      if (stopped || destroyed || active || doc.visibilityState === "hidden") return;
      active = true;
      const request = new AbortController();
      controller = request;
      try {
        await task(request.signal);
      } catch (error) {
        if (!error || error.name !== "AbortError") onError(error);
      } finally {
        if (controller === request) controller = null;
        active = false;
        if (refreshRequested && !stopped && !destroyed && doc.visibilityState !== "hidden") {
          refreshRequested = false;
          void run();
        } else {
          schedule();
        }
      }
    }
    function refresh() {
      clearScheduled();
      if (active) {
        refreshRequested = true;
        return Promise.resolve();
      }
      refreshRequested = false;
      return run();
    }
    function onVisibilityChange() {
      if (doc.visibilityState === "hidden") {
        clearScheduled();
        if (controller) controller.abort();
        return;
      }
      void refresh();
    }
    function start() {
      if (destroyed) return;
      if (!stopped) return;
      stopped = false;
      doc.addEventListener("visibilitychange", onVisibilityChange);
      void refresh();
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      refreshRequested = false;
      clearScheduled();
      if (controller) controller.abort();
      doc.removeEventListener("visibilitychange", onVisibilityChange);
    }
    function destroy() {
      stop();
      destroyed = true;
    }
    return {
      start, stop, refresh, destroy,
      get active() { return active; },
      get scheduled() { return timer !== null; },
      get stopped() { return stopped; }
    };
  }
  return { create };
});
