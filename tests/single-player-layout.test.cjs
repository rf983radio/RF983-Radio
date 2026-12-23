"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");

function listenMarkup() {
  const match = html.match(/<section class="listen-section" id="listen">([\s\S]*?)<\/section>/);
  assert.ok(match, "the unified player section must exist");
  return match[1];
}

test("the unified player contains exactly one play button, volume control and audio element", () => {
  const player = listenMarkup();
  assert.equal((player.match(/<button\b/g) || []).length, 1);
  assert.equal((player.match(/type="range"/g) || []).length, 1);
  assert.equal((player.match(/<audio\b/g) || []).length, 1);
  assert.match(player, /id="play-button"/);
  assert.match(player, /id="radio-volume"/);
  assert.match(player, /id="radio-audio"/);
});

test("separate navigation and content sections are hidden from the public interface", () => {
  const hiddenSections = [
    ".site-header .menu-toggle", ".site-header .nav", ".hero", ".manifesto",
    ".sound-section", ".programme-section", ".news-section", ".updates-section",
    ".footer"
  ];
  for (const selector of hiddenSections) {
    assert.ok(css.includes(selector), selector + " must be hidden");
  }
  assert.match(css, /\.site-header \.menu-toggle,[\s\S]*?\.footer\s*\{\s*display:\s*none\s*!important;/);
});

test("duplicate player decorations and track panels are hidden", () => {
  const hiddenPlayerParts = [
    ".listen-section .section-heading", ".listen-section .player-visual",
    ".listen-section .player-top", ".listen-section .track-title",
    ".listen-section .track-detail", ".listen-section .control-copy",
    ".listen-section .player-note"
  ];
  for (const selector of hiddenPlayerParts) assert.ok(css.includes(selector));
  assert.match(css, /\.listen-section \.section-heading,[\s\S]*?\.listen-section \.player-note\s*\{\s*display:\s*none\s*!important;/);
});

test("the website does not poll separate programme or news feeds", () => {
  assert.doesNotMatch(app, /RF983PublicPoller\.create\(/);
  assert.doesNotMatch(app, /contentPoller/);
});

test("an accessible playback status remains available to listeners", () => {
  assert.match(listenMarkup(), /id="player-message"[^>]*role="status"[^>]*aria-live="polite"/);
});

test("the unified player has no dormant schedule or news feed client", () => {
  assert.doesNotMatch(app, /\/api\/public\/(?:schedule|news)/);
  assert.doesNotMatch(app, /loadPublicCollection|refreshPublicCollections|RF983PublicFeed/);
  assert.doesNotMatch(app, /publicFeedCache|publicFeedValidation|publicFeedView/);
});
