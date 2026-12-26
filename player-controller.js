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
    const retryJitterRatio = Number.isFinite(Number(options.retryJitterRatio))
      ? Math.min(0.5, Math.max(0, Number(options.retryJitterRatio))) : 0.2;
    const random = typeof options.random === "function" ? options.random : Math.random;
    let wantsPlayback = false;
    let retryCount = 0;
    let retryTimer = null;
    let intentVersion = 0;
    let connectPromise = null;
    let queuedPlayPromise = null;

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
    function scheduleRetry(delayOverride, messageOverride) {
      if (!wantsPlayback || retryTimer !== null) return;
      if (!isOnline()) {
        emit("offline", "Your device is offline. RF983 will try again when the connection returns.");
        return;
      }
      if (retryCount >= maxRetries) {
        emit("unavailable", "Automatic reconnection paused after repeated attempts. Press play to try again.");
        return;
      }
      let delay;
      if (delayOverride === undefined) {
        const exponential = Math.min(maxDelayMs, baseDelayMs * (2 ** retryCount));
        // Jitter spreads reconnects from many listeners after a shared outage.
        // Keep the multiplier bounded and clamp the final delay to station limits.
        let sample = 0.5;
        try {
          const candidate = Number(random());
          if (Number.isFinite(candidate)) sample = Math.min(1, Math.max(0, candidate));
        } catch (_) { /* use the neutral midpoint if the random source fails */ }
        const multiplier = 1 + ((sample * 2) - 1) * retryJitterRatio;
        delay = Math.max(250, Math.min(maxDelayMs, Math.round(exponential * multiplier)));
      } else {
        delay = Math.max(250, Math.min(maxDelayMs, delayOverride));
      }
      retryCount += 1;
      emit("reconnecting", messageOverride || ("Connection interrupted. Reconnecting (" + retryCount + "/" + maxRetries + ")…"));
      retryTimer = setTimer(function retry() {
        retryTimer = null;
        return connect(true);
      }, delay);
    }
    function connect(reload) {
      if (!wantsPlayback) return Promise.resolve(false);
      let resetPendingAttempt = false;
      if (connectPromise) {
        if (!reload) return connectPromise;
        // A live-stream play() promise can remain pending while the media
        // element waits for data. A timed recovery must replace that attempt
        // instead of returning the same unresolved promise.
        intentVersion += 1;
        audio.pause();
        if (typeof audio.load === "function") audio.load();
        connectPromise = null;
        resetPendingAttempt = true;
      }
      if (!isOnline()) {
        emit("offline", "Your device is offline. RF983 will try again when the connection returns.");
        return Promise.resolve(false);
      }
      const attemptVersion = intentVersion;
      if (reload && !resetPendingAttempt && typeof audio.load === "function") audio.load();

      const attempt = (async function () {
        try {
          await audio.play();
          // A play promise can settle after the visitor has pressed Pause.
          // Never let an obsolete asynchronous attempt restart playback.
          if (!wantsPlayback || attemptVersion !== intentVersion) {
            // Pause was already applied synchronously. Do not let an obsolete
            // attempt pause a newer retry that now owns the shared audio element.
            if (!wantsPlayback) audio.pause();
            return false;
          }
          return true;
        } catch (error) {
          if (!wantsPlayback || attemptVersion !== intentVersion) return false;
          if (error && error.name === "NotAllowedError") {
            wantsPlayback = false;
            intentVersion += 1;
            cancelRetry();
            emit("blocked", "Your browser needs another play-button press before audio can resume.");
            return false;
          }
          scheduleRetry(undefined, "Playback failed. RF983 is trying to reconnect…");
          return false;
        } finally {
          if (connectPromise === attempt) connectPromise = null;
        }
      })();
      connectPromise = attempt;
      return attempt;
    }
    function play() {
      // A fresh explicit Play press is a new intent, including after retries
      // have been exhausted. Concurrent presses still share one operation.
      if (connectPromise && wantsPlayback) {
        return queuedPlayPromise || connectPromise;
      }
      wantsPlayback = true;
      intentVersion += 1;
      const requestedVersion = intentVersion;
      retryCount = 0;
      cancelRetry();
      emit("connecting", "Connecting to the RF983 public audio stream…");

      if (connectPromise) {
        // A previous Play may still be settling after Pause. Wait for that
        // obsolete attempt to finish (and enforce its pause) before starting
        // the new user intent, so its late completion cannot pause new audio.
        const previousAttempt = connectPromise;
        const queued = previousAttempt.then(function () {
          if (!wantsPlayback || requestedVersion !== intentVersion) return false;
          return connect(false);
        }).finally(function () {
          if (queuedPlayPromise === queued) queuedPlayPromise = null;
        });
        queuedPlayPromise = queued;
        return queued;
      }
      return connect(false);
    }
    function pause() {
      wantsPlayback = false;
      intentVersion += 1;
      cancelRetry();
      audio.pause();
      emit("paused", "Playback paused. Press play whenever you're ready.");
    }
    function onPlaying() {
      if (!wantsPlayback) {
        audio.pause();
        return;
      }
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
      if (wantsPlayback) scheduleRetry(undefined, "Playback failed. RF983 is trying to reconnect…");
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
