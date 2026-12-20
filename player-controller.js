"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983Player = api;
})(typeof globalThis === "object" ? globalThis : this, function buildPlayerController() {
  function create(options) {
    const audio = options.audio;
    if (!audio || typeof audio.play !== "function" || typeof audio.pause !== "function") throw new TypeError("an audio element is required");
    const onState = typeof options.onState === "function" ? options.onState : function () {};
    const onMessage = typeof options.onMessage === "function" ? options.onMessage : function () {};
    const setTimer = options.setTimeout || setTimeout;
    const clearTimer = options.clearTimeout || clearTimeout;
    const isOnline = options.isOnline || function () { return true; };
    const baseDelayMs = Math.max(250, Number(options.baseDelayMs) || 2000);
    const maxDelayMs = Math.max(baseDelayMs, Number(options.maxDelayMs) || 30000);
    const maxRetries = Math.max(1, Math.min(12, Number(options.maxRetries) || 6));
    const stalledAfterMs = Math.max(1000, Number(options.stalledAfterMs) || 15000);
    let wantsPlayback = false;
    let retryCount = 0;
    let retryTimer = null;

    function emit(state, message) {
      onState(state);
      if (message) onMessage(message);
    }
    function cancelRetry() {
      if (retryTimer !== null) {
        clearTimer(retryTimer);
        retryTimer = null;
      }
    }
    function scheduleRetry(delayOverride) {
      if (!wantsPlayback || retryTimer !== null) return;
      if (!isOnline()) {
        emit("offline", "Your device is offline. RF983 will try again when the connection returns.");
        return;
      }
      if (retryCount >= maxRetries) {
        emit("unavailable", "Automatic reconnection paused after repeated attempts. Press play to try again.");
        return;
      }
      const delay = delayOverride === undefined
        ? Math.min(maxDelayMs, baseDelayMs * (2 ** retryCount))
        : Math.max(250, Math.min(maxDelayMs, delayOverride));
      retryCount += 1;
      emit("reconnecting", "Connection interrupted. Reconnecting (" + retryCount + "/" + maxRetries + ")…");
      retryTimer = setTimer(function retry() {
        retryTimer = null;
        return connect(true);
      }, delay);
    }
    async function connect(reload) {
      if (!wantsPlayback) return false;
      if (!isOnline()) {
        emit("offline", "Your device is offline. RF983 will try again when the connection returns.");
        return false;
      }
      if (reload && typeof audio.load === "function") audio.load();
      try {
        await audio.play();
        return true;
      } catch (error) {
        if (!wantsPlayback) return false;
        if (error && error.name === "NotAllowedError") {
          wantsPlayback = false;
          cancelRetry();
          emit("blocked", "Your browser needs another play-button press before audio can resume.");
          return false;
        }
        scheduleRetry();
        return false;
      }
    }
    async function play() {
      wantsPlayback = true;
      retryCount = 0;
      cancelRetry();
      emit("connecting", "Connecting to the RF983 public audio stream…");
      return connect(false);
    }
    function pause() {
      wantsPlayback = false;
      cancelRetry();
      audio.pause();
      emit("paused", "Playback paused. Press play whenever you're ready.");
    }
    function onPlaying() {
      cancelRetry();
      retryCount = 0;
      emit("connected", "Connected to the RF983 public audio stream.");
    }
    function onWaiting() {
      if (!wantsPlayback) return;
      emit("buffering", "The stream is buffering. We'll reconnect if data does not return.");
      scheduleRetry(stalledAfterMs);
    }
    function onStalled() {
      if (!wantsPlayback) return;
      emit("reconnecting", "The stream has stalled. Preparing to reconnect…");
      scheduleRetry();
    }
    function onError() {
      if (wantsPlayback) scheduleRetry();
    }
    function onOffline() {
      if (!wantsPlayback) return;
      cancelRetry();
      emit("offline", "Your device is offline. RF983 will try again when the connection returns.");
    }
    function onOnline() {
      if (!wantsPlayback) return;
      cancelRetry();
      emit("reconnecting", "Network restored. Reconnecting to RF983…");
      connect(true);
    }
    return {
      play, pause, onPlaying, onWaiting, onStalled, onError, onOffline, onOnline,
      get wantsPlayback() { return wantsPlayback; },
      get retryCount() { return retryCount; },
      get retryExhausted() { return retryCount >= maxRetries; }
    };
  }
  return { create };
});
