"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983MediaSession = api;
})(typeof globalThis === "object" ? globalThis : this, function buildMediaSession() {
  function create(options) {
    options = options || {};
    const media = Object.prototype.hasOwnProperty.call(options, "mediaSession")
      ? options.mediaSession : (typeof navigator === "object" ? navigator.mediaSession : null);
    const MediaMetadataCtor = options.MediaMetadata || (typeof MediaMetadata === "function" ? MediaMetadata : null);
    const onPlay = typeof options.onPlay === "function" ? options.onPlay : function () {};
    const onPause = typeof options.onPause === "function" ? options.onPause : function () {};
    const supported = Boolean(media && typeof media.setActionHandler === "function");
    let destroyed = false;

    function setAction(name, handler) {
      if (!supported || destroyed) return;
      try { media.setActionHandler(name, handler); } catch (_) { /* Unsupported action on this browser. */ }
    }
    function update(title, state) {
      if (!supported || destroyed) return false;
      const safeTitle = typeof title === "string" && title.trim() ? title.trim().slice(0, 200) : "RF983 Radio";
      if (MediaMetadataCtor) {
        try {
          media.metadata = new MediaMetadataCtor({
            title: safeTitle,
            artist: "RF983 Radio",
            album: "Your World. Your Sound."
          });
        } catch (_) { /* Metadata is optional; playback controls remain useful. */ }
      }
      if (state === "playing" || state === "paused" || state === "none") {
        try { media.playbackState = state; } catch (_) { /* Older implementations may omit this property. */ }
      }
      return true;
    }
    if (supported) {
      setAction("play", onPlay);
      setAction("pause", onPause);
      setAction("stop", onPause);
    }
    return {
      supported,
      update,
      destroy() {
        if (!supported || destroyed) return;
        destroyed = true;
        ["play", "pause", "stop"].forEach(name => {
          try { media.setActionHandler(name, null); } catch (_) { /* Best-effort cleanup. */ }
        });
        try { media.playbackState = "none"; } catch (_) {}
      }
    };
  }
  return { create };
});
