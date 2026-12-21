"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { create } = require("../media-session.js");

function harness() {
  const handlers = new Map();
  const mediaSession = {
    metadata: null,
    playbackState: "none",
    setActionHandler(name, handler) { handlers.set(name, handler); }
  };
  class Metadata {
    constructor(values) { Object.assign(this, values); }
  }
  return { mediaSession, handlers, Metadata };
}

test("registers lock-screen play, pause and stop actions", () => {
  const h = harness();
  let plays = 0, pauses = 0;
  const session = create({ mediaSession: h.mediaSession, MediaMetadata: h.Metadata,
    onPlay: () => { plays += 1; }, onPause: () => { pauses += 1; } });
  assert.equal(session.supported, true);
  h.handlers.get("play")();
  h.handlers.get("pause")();
  h.handlers.get("stop")();
  assert.equal(plays, 1);
  assert.equal(pauses, 2);
});

test("publishes bounded, non-secret RF983 metadata and playback state", () => {
  const h = harness();
  const session = create({ mediaSession: h.mediaSession, MediaMetadata: h.Metadata });
  assert.equal(session.update("  A".padEnd(300, "x"), "playing"), true);
  assert.equal(h.mediaSession.metadata.title.length, 200);
  assert.equal(h.mediaSession.metadata.artist, "RF983 Radio");
  assert.equal(h.mediaSession.playbackState, "playing");
  session.update("", "paused");
  assert.equal(h.mediaSession.metadata.title, "RF983 Radio");
  assert.equal(h.mediaSession.playbackState, "paused");
});

test("degrades safely when Media Session API is unavailable", () => {
  const session = create({ mediaSession: null, MediaMetadata: null });
  assert.equal(session.supported, false);
  assert.equal(session.update("Track", "playing"), false);
  assert.doesNotThrow(() => session.destroy());
});

test("destroy clears handlers and prevents subsequent updates", () => {
  const h = harness();
  const session = create({ mediaSession: h.mediaSession, MediaMetadata: h.Metadata });
  session.destroy();
  assert.equal(h.handlers.get("play"), null);
  assert.equal(h.handlers.get("pause"), null);
  assert.equal(h.mediaSession.playbackState, "none");
  assert.equal(session.update("Track", "playing"), false);
});
