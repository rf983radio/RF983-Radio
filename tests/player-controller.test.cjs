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
    stalledAfterMs: options.stalledAfterMs || 5000,
    random: options.random || (() => 0.5),
    retryJitterRatio: options.retryJitterRatio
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


test("reconnect jitter spreads retry timing within the configured bounds", async () => {
  const early = harness({ baseDelayMs: 1000, maxDelayMs: 3000, random: () => 0 });
  early.audio.playImpl = async () => { throw new Error("network failure"); };
  await early.controller.play();
  assert.equal(await early.runNext(), 800);

  const late = harness({ baseDelayMs: 1000, maxDelayMs: 3000, random: () => 1 });
  late.audio.playImpl = async () => { throw new Error("network failure"); };
  await late.controller.play();
  assert.equal(await late.runNext(), 1200);
});

test("jitter never exceeds the configured maximum reconnect delay", async () => {
  const h = harness({ baseDelayMs: 1000, maxDelayMs: 1100, random: () => 1 });
  h.audio.playImpl = async () => { throw new Error("network failure"); };
  await h.controller.play();
  assert.equal(await h.runNext(), 1100);
});

test("invalid random samples fall back to neutral timing and jitter can be disabled", async () => {
  const invalid = harness({ baseDelayMs: 1000, random: () => Number.NaN });
  invalid.audio.playImpl = async () => { throw new Error("network failure"); };
  await invalid.controller.play();
  assert.equal(await invalid.runNext(), 1000);

  const disabled = harness({ baseDelayMs: 1000, random: () => 0, retryJitterRatio: 0 });
  disabled.audio.playImpl = async () => { throw new Error("network failure"); };
  await disabled.controller.play();
  assert.equal(await disabled.runNext(), 1000);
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

test("playback errors are announced while a bounded reconnect is scheduled", async () => {
  const h = harness();
  await h.controller.play();
  h.controller.onError();
  assert.equal(h.states.at(-1), "reconnecting");
  assert.equal(h.messages.at(-1), "Playback failed. RF983 is trying to reconnect…");
  assert.equal(h.timers.size, 1);
});

test("waiting schedules a delayed recovery rather than opening another player", async () => {
  const h = harness({ stalledAfterMs: 7000, maxDelayMs: 10000 });
  await h.controller.play();
  h.controller.onWaiting();
  assert.equal(h.timers.size, 1);
  assert.equal([...h.timers.values()][0].delay, 7000);
  assert.equal(h.audio.playCalls, 1);
});

test("a timed retry replaces an unresolved initial live-stream play promise", async () => {
  const h = harness({ stalledAfterMs: 7000, maxDelayMs: 10000 });
  let resolveFirst;
  h.audio.playImpl = () => {
    if (h.audio.playCalls === 1) {
      return new Promise(resolve => { resolveFirst = resolve; });
    }
    h.audio.paused = false;
    return Promise.resolve();
  };

  const firstAttempt = h.controller.play();
  h.controller.onWaiting();
  assert.equal(h.timers.size, 1);
  assert.equal(await h.runNext(), 7000);
  assert.equal(h.audio.playCalls, 2, "retry starts a fresh browser play operation");
  assert.equal(h.audio.loads, 1, "retry resets the stalled media element");

  const pausesBeforeObsoleteCompletion = h.audio.pauses;
  resolveFirst();
  assert.equal(await firstAttempt, false);
  assert.equal(h.audio.pauses, pausesBeforeObsoleteCompletion,
    "late completion from the obsolete attempt must not pause the replacement stream");
  assert.equal(h.controller.wantsPlayback, true);
  assert.equal(h.audio.paused, false);
  assert.equal(h.timers.size, 0);
});

test("a late play promise cannot restart audio after the visitor pauses", async () => {
  const h = harness();
  let resolvePlay;
  h.audio.playImpl = () => new Promise(resolve => { resolvePlay = resolve; });
  const pending = h.controller.play();
  assert.equal(h.audio.playCalls, 1);
  h.controller.pause();
  const pauseCountAtIntent = h.audio.pauses;
  resolvePlay();
  assert.equal(await pending, false);
  assert.equal(h.audio.pauses, pauseCountAtIntent + 1);
  assert.equal(h.controller.wantsPlayback, false);
  assert.equal(h.timers.size, 0);
  assert.equal(h.states.at(-1), "paused");
});

test("duplicate play requests share one in-flight browser audio operation", async () => {
  const h = harness();
  let resolvePlay;
  h.audio.playImpl = () => new Promise(resolve => { resolvePlay = resolve; });
  const first = h.controller.play();
  const second = h.controller.play();
  assert.equal(h.audio.playCalls, 1);
  resolvePlay();
  assert.equal(await first, true);
  assert.equal(await second, true);
  assert.equal(h.audio.playCalls, 1);
});

test("a new Play after Pause waits for the obsolete attempt before reconnecting", async () => {
  const h = harness();
  let resolveFirst;
  let calls = 0;
  h.audio.playImpl = () => {
    calls += 1;
    if (calls === 1) return new Promise(resolve => { resolveFirst = resolve; });
    h.audio.paused = false;
    return Promise.resolve();
  };

  const first = h.controller.play();
  h.controller.pause();
  const resumed = h.controller.play();
  const duplicate = h.controller.play();
  assert.equal(h.audio.playCalls, 1, "new intent waits for the old browser operation");
  assert.equal(resumed, duplicate, "duplicate Play presses share the queued intent");

  resolveFirst();
  assert.equal(await first, false);
  assert.equal(await resumed, true);
  assert.equal(h.audio.playCalls, 2);
  assert.equal(h.controller.wantsPlayback, true);
  assert.equal(h.audio.paused, false);
  assert.equal(h.timers.size, 0);
});

test("Pause cancels a queued Play intent while an older attempt is settling", async () => {
  const h = harness();
  let resolveFirst;
  h.audio.playImpl = () => new Promise(resolve => { resolveFirst = resolve; });
  const first = h.controller.play();
  h.controller.pause();
  const queued = h.controller.play();
  h.controller.pause();
  resolveFirst();
  assert.equal(await first, false);
  assert.equal(await queued, false);
  assert.equal(h.audio.playCalls, 1);
  assert.equal(h.controller.wantsPlayback, false);
  assert.equal(h.timers.size, 0);
});

test("a rejected play promise from an obsolete intent does not schedule a retry", async () => {
  const h = harness();
  let rejectPlay;
  h.audio.playImpl = () => new Promise((resolve, reject) => { rejectPlay = reject; });
  const pending = h.controller.play();
  h.controller.pause();
  rejectPlay(new Error("late network failure"));
  assert.equal(await pending, false);
  assert.equal(h.timers.size, 0);
  assert.equal(h.controller.wantsPlayback, false);
  assert.equal(h.states.at(-1), "paused");
});

test("late playing events after manual pause are ignored and force audio pause", async () => {
  const h = harness();
  await h.controller.play();
  h.controller.pause();
  const pauses = h.audio.pauses;
  h.controller.onPlaying();
  assert.equal(h.audio.pauses, pauses + 1);
  assert.equal(h.states.at(-1), "paused");
});
