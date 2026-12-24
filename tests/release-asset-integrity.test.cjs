"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const worker = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const workflow = fs.readFileSync(path.join(ROOT, ".github/workflows/site-checks.yml"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));

function localAsset(value) {
  return typeof value === "string" && value.length > 0 &&
    !/^(?:[a-z]+:|\/\/|#)/i.test(value) && !value.startsWith("data:");
}

function resolveAsset(value) {
  const pathname = decodeURIComponent(value.split(/[?#]/, 1)[0]);
  const resolved = path.resolve(ROOT, pathname);
  assert.ok(resolved === ROOT || resolved.startsWith(ROOT + path.sep),
    "asset path must remain inside the website root: " + value);
  return resolved;
}

test("every local HTML script and linked shell asset exists", () => {
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
    .map(match => match[1]);
  assert.ok(scripts.length > 0, "the page must load its application scripts");
  assert.equal(new Set(scripts).size, scripts.length, "HTML must not load a script twice");
  for (const asset of scripts) {
    assert.ok(localAsset(asset), "runtime scripts must be same-origin local assets: " + asset);
    assert.ok(fs.statSync(resolveAsset(asset)).isFile(), "missing script: " + asset);
  }

  const links = [...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)]
    .map(match => match[1]).filter(localAsset);
  for (const asset of links) {
    assert.ok(fs.statSync(resolveAsset(asset)).isFile(), "missing linked shell asset: " + asset);
  }
});

test("service-worker precache covers every runtime script and linked shell asset", () => {
  const match = worker.match(/const PRECACHE\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, "service worker must declare its static precache");
  const cached = new Set([...match[1].matchAll(/["']([^"']+)["']/g)].map(item => item[1]));
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
    .map(item => item[1]);
  const links = [...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)]
    .map(item => item[1]).filter(localAsset);
  for (const asset of [...scripts, ...links]) {
    assert.ok(cached.has("./" + asset.replace(/^\.\//, "")),
      "offline shell must precache the HTML dependency: " + asset);
  }
});

test("every first-party JavaScript module receives syntax validation in CI", () => {
  const modules = fs.readdirSync(ROOT).filter(name => name.endsWith(".js"));
  const syntaxChecks = new Set([...workflow.matchAll(/^\s*node --check ([^\s]+)\s*$/gm)]
    .map(match => match[1]));
  for (const module of modules) {
    assert.ok(syntaxChecks.has(module), "CI must syntax-check first-party module: " + module);
  }
});

test("every Node contract test is syntax-checked and executed in CI", () => {
  const tests = fs.readdirSync(path.join(ROOT, "tests")).filter(name => name.endsWith(".test.cjs"));
  const syntaxChecks = new Set([...workflow.matchAll(/^\s*node --check ([^\s]+)\s*$/gm)]
    .map(match => match[1]));
  const executions = new Set([...workflow.matchAll(/^\s*node --test ([^\s]+)\s*$/gm)]
    .map(match => match[1]));
  for (const name of tests) {
    const file = "tests/" + name;
    assert.ok(syntaxChecks.has(file), "CI must syntax-check contract test: " + file);
    assert.ok(executions.has(file), "CI must execute contract test: " + file);
  }
});

test("PWA icons are local files and the shell cache has a versioned identity", () => {
  assert.equal(manifest.name, "RF983 Radio");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.ok(localAsset(icon.src), "PWA icons must be local assets");
    assert.ok(fs.statSync(resolveAsset(icon.src)).isFile(), "missing PWA icon: " + icon.src);
  }
  assert.match(worker, /const CACHE_NAME\s*=\s*["']rf983-shell-v\d+["']/);
});
