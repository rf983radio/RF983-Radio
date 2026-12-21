"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { create } = require("../public-poller.js");

function harness(task, visibility = "visible", intervalMs = 15000) {
  let nextId = 1;
  const timers = new Map();
  const listeners = new Map();
  const document = {
    visibilityState: visibility,
    addEventListener(name, fn) { listeners.set(name, fn); },
    removeEventListener(name) { listeners.delete(name); },
    emit(name) { const fn = listeners.get(name); if (fn) fn(); }
  };
  const window = {
    setTimeout(fn, delay) { const id = nextId++; timers.set(id, { fn, delay }); return id; },
    clearTimeout(id) { timers.delete(id); }
  };
  const poller = create({ document, window, task, intervalMs });
  return {
    poller, document, window, timers, listeners,
    async runTimer() {
      const entry = timers.entries().next().value;
      assert.ok(entry, "expected a scheduled poll");
      timers.delete(entry[0]);
      await entry[1].fn();
      return entry[1].delay;
    }
  };
}

test("runs immediately and schedules the next poll only after completion", async () => {
  let calls = 0;
  const h = harness(async () => { calls += 1; });
  h.poller.start();
  await Promise.resolve();
  assert.equal(calls, 1);
  assert.equal(h.timers.size, 1);
  assert.equal(await h.runTimer(), 15000);
  await Promise.resolve();
  assert.equal(calls, 2);
  assert.equal(h.timers.size, 1);
});

test("does not poll while hidden and refreshes immediately when visible", async () => {
  let calls = 0;
  const h = harness(async () => { calls += 1; });
  h.document.visibilityState = "hidden";
  h.poller.start();
  await Promise.resolve();
  assert.equal(calls, 0);
  h.document.visibilityState = "visible";
  h.document.emit("visibilitychange");
  await Promise.resolve();
  assert.equal(calls, 1);
});

test("aborts an in-flight request and clears the scheduled timer when hidden", async () => {
  let signal;
  let finish;
  const h = harness(s => {
    signal = s;
    return new Promise(resolve => { finish = resolve; });
  });
  h.poller.start();
  await Promise.resolve();
  h.document.visibilityState = "hidden";
  h.document.emit("visibilitychange");
  assert.equal(signal.aborted, true);
  assert.equal(h.timers.size, 0);
  finish();
  await Promise.resolve();
  assert.equal(h.timers.size, 0);
});

test("stop aborts active work and prevents future scheduling", async () => {
  let signal;
  let finish;
  const h = harness(s => {
    signal = s;
    return new Promise(resolve => { finish = resolve; });
  });
  h.poller.start();
  await Promise.resolve();
  h.poller.stop();
  assert.equal(signal.aborted, true);
  finish();
  await Promise.resolve();
  assert.equal(h.timers.size, 0);
  assert.equal(h.poller.stopped, true);
});

test("bounds invalidly short polling intervals", async () => {
  const h = harness(async () => {}, "visible", 1);
  h.poller.start();
  await Promise.resolve();
  assert.equal([...h.timers.values()][0].delay, 1000);
});

test("reports task errors and continues with the next bounded poll", async () => {
  let errors = 0;
  const h = harness(async () => { throw new Error("offline"); });
  const poller = create({
    document: h.document,
    window: h.window,
    intervalMs: 2000,
    task: async () => { throw new Error("offline"); },
    onError: () => { errors += 1; }
  });
  poller.start();
  await Promise.resolve();
  assert.equal(errors, 1);
  assert.equal(poller.scheduled, true);
  poller.stop();
});

test("visibility resume runs immediately after an aborted request settles", async () => {
  let calls = 0;
  let finishFirst;
  const h = harness(() => {
    calls += 1;
    if (calls === 1) return new Promise(resolve => { finishFirst = resolve; });
    return Promise.resolve();
  });
  h.poller.start();
  await Promise.resolve();
  assert.equal(calls, 1);
  h.document.visibilityState = "hidden";
  h.document.emit("visibilitychange");
  h.document.visibilityState = "visible";
  h.document.emit("visibilitychange");
  assert.equal(calls, 1, "a second request must not overlap the first");
  finishFirst();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(calls, 2, "the queued refresh starts as soon as the first request settles");
  h.poller.stop();
});
