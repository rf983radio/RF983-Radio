"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { create } = require("../player-controller.js");

function harness(options = {}) {
  let nextId = 1;
  const timers = new Map();
  const states = [];
  const messages = [];
  const audio = {
    paused: true, loads: 0, pauses: 0, playCalls: 0,
    playImpl: async function () { this.paused = false; },
    async play() { this.playCalls += 1; return this.playImpl(); },
    pause() { this.pauses += 1; this.paused = true; },
    load() { this.loads += 1; }
  };
  const controller = create({
    audio,
    onState: state => states.push(state),
    onMessage: message => messages.push(message),
    setTimeout(fn, delay) { const id = nextId++; timers.set(id, { fn, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    isOnline: options.isOnline || (() => true),
    baseDelayMs: options.baseDelayMs || 1000,
    maxDelayMs: options.maxDelayMs || 4000,
    maxRetries: options.maxRetries || 3,
    stalledAfterMs: options.stalledAfterMs || 5000
  });
  return {
    audio, controller, timers, states, messages,
    async runNext() {
      const entry = timers.entries().next().value;
      assert.ok(entry, "expected a scheduled retry");
      timers.delete(entry[0]);
      await entry[1].fn();
      return entry[1].delay;
    }
  };
}

test("retries with capped exponential backoff and then pauses automatic retries", async () => {
  const h = harness({ maxRetries: 3, baseDelayMs: 1000, maxDelayMs: 2500 });
  h.audio.playImpl = async () => { throw new Error("network failure"); };
  await h.controller.play();
  assert.equal(h.timers.size, 1);
  assert.equal(await h.runNext(), 1000);
  assert.equal(await h.runNext(), 2000);
  assert.equal(await h.runNext(), 2500);
  assert.equal(h.timers.size, 0);
  assert.equal(h.states.at(-1), "unavailable");
  assert.equal(h.controller.wantsPlayback, true);
  assert.equal(h.controller.retryExhausted, true);
  h.audio.playImpl = async () => { h.audio.paused = false; };
  await h.controller.play();
  assert.equal(h.controller.retryExhausted, false);
});

test("manual pause cancels a pending retry and suppresses future reconnects", async () => {
  const h = harness();
  h.audio.playImpl = async () => { throw new Error("network failure"); };
  await h.controller.play();
  assert.equal(h.timers.size, 1);
  h.controller.pause();
  assert.equal(h.timers.size, 0);
  assert.equal(h.audio.pauses, 1);
  assert.equal(h.controller.wantsPlayback, false);
  h.controller.onError();
  assert.equal(h.timers.size, 0);
});

test("offline state waits for online event before reconnecting", async () => {
  let online = false;
  const h = harness({ isOnline: () => online });
  await h.controller.play();
  assert.equal(h.audio.playCalls, 0);
  assert.equal(h.states.at(-1), "offline");
  online = true;
  h.controller.onOnline();
  await Promise.resolve();
  assert.equal(h.audio.loads, 1);
  assert.equal(h.audio.playCalls, 1);
});

test("browser autoplay-policy rejection asks for a fresh user gesture", async () => {
  const h = harness();
  h.audio.playImpl = async () => {
    const error = new Error("gesture required");
    error.name = "NotAllowedError";
    throw error;
  };
  await h.controller.play();
  assert.equal(h.controller.wantsPlayback, false);
  assert.equal(h.timers.size, 0);
  assert.equal(h.states.at(-1), "blocked");
});

test("successful playback clears retries and resets the retry counter", async () => {
  const h = harness();
  h.audio.playImpl = async () => { throw new Error("temporary network error"); };
  await h.controller.play();
  assert.equal(h.controller.retryCount, 1);
  h.audio.playImpl = async () => { h.audio.paused = false; };
  h.controller.onPlaying();
  assert.equal(h.timers.size, 0);
  assert.equal(h.controller.retryCount, 0);
  assert.equal(h.states.at(-1), "connected");
});

test("waiting schedules a delayed recovery rather than opening another player", async () => {
  const h = harness({ stalledAfterMs: 7000, maxDelayMs: 10000 });
  await h.controller.play();
  h.controller.onWaiting();
  assert.equal(h.timers.size, 1);
  assert.equal([...h.timers.values()][0].delay, 7000);
  assert.equal(h.audio.playCalls, 1);
});
