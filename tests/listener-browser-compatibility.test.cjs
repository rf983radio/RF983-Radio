"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const html = read("index.html");
const app = read("app.js");
const css = read("styles.css");
const player = read("player-controller.js");
const mediaSession = read("media-session.js");

test("the complete public page contains exactly one native audio element and one player control pair", () => {
  assert.equal((html.match(/<audio\b/gi) || []).length, 1, "exactly one audio element");
  assert.equal((html.match(/id=["']radio-audio["']/g) || []).length, 1);
  assert.equal((html.match(/id=["']play-button["']/g) || []).length, 1);
  assert.equal((html.match(/id=["']radio-volume["']/g) || []).length, 1);
  assert.match(html, /<audio\b[^>]*preload=["']none["']/i);
  assert.doesNotMatch(html, /<audio\b[^>]*\bautoplay(?:\s|=|>)/i);
});

test("the player runtime never constructs a second Audio object or changes stream source", () => {
  for (const [name, source] of [["app.js", app], ["player-controller.js", player], ["media-session.js", mediaSession]]) {
    assert.doesNotMatch(source, /new\s+(?:window\.)?Audio\s*\(/, name + " must reuse the page audio element");
    assert.doesNotMatch(source, /createElement\s*\(\s*["']audio["']\s*\)/i, name + " must not create another audio element");
  }
  assert.match(app, /const audio = document\.getElementById\(["']radio-audio["']\)/);
  assert.match(app, /window\.RF983Player\.create\(\{\s*audio,/);
  assert.equal((app.match(/audio\.src\s*=/g) || []).length, 1, "one validated stream assignment");
  assert.doesNotMatch(app, /audio\.autoplay\s*=/);
});

test("Play/Pause and volume are wired to that same native audio element", () => {
  assert.match(app, /play\.addEventListener\(["']click["']/);
  assert.match(app, /playerController\.play\(\)/);
  assert.match(app, /playerController\.pause\(\)/);
  assert.match(player, /const audio = options\.audio/);
  assert.match(app, /audio\.volume = level \/ 100/);
  assert.match(html, /<button[^>]*id=["']play-button["'][^>]*type=["']button["']/);
  assert.match(html, /<label[^>]*for=["']radio-volume["']/);
  assert.match(html, /id=["']radio-volume["'][^>]*type=["']range["']/);
});

test("the public player exposes keyboard, focus and live-status semantics", () => {
  assert.match(html, /id=["']player-message["'][^>]*role=["']status["'][^>]*aria-live=["']polite["']/);
  assert.match(html, /id=["']play-button["'][^>]*aria-label=/);
  assert.match(html, /id=["']radio-volume["'][^>]*aria-label=/);
  assert.match(css, /:focus-visible\s*\{/);
  assert.match(css, /@media \(forced-colors:\s*active\)/);
});

test("responsive and reduced-motion fallbacks remain part of the public shell", () => {
  assert.match(css, /@media \(max-width:\s*900px\)/);
  assert.match(css, /@media \(max-width:\s*680px\)/);
  assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
});

test("optional Media Session support cannot be a playback prerequisite", () => {
  assert.match(app, /if \(window\.RF983MediaSession\)/);
  assert.match(mediaSession, /typeof navigator === ["']object["']/);
  assert.match(mediaSession, /if \(!supported \|\| destroyed\) return/);
  assert.match(mediaSession, /catch \(_\) \{ \/\* Unsupported action on this browser\./);
});

test("the public page does not autoplay or load third-party runtime scripts and styles", () => {
  const scriptSources = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map(match => match[1]);
  const stylesheetSources = [...html.matchAll(/<link[^>]+href=["']([^"']+\.css(?:\?[^"']*)?)["']/gi)].map(match => match[1]);
  for (const source of [...scriptSources, ...stylesheetSources]) {
    assert.doesNotMatch(source, /^https?:\/\//i, "runtime assets must be self-hosted");
  }
  assert.doesNotMatch(html, /<audio\b[^>]*\bautoplay/i);
});
