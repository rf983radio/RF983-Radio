#!/usr/bin/env python3
"""Dependency-free contract checks for the RF983 public website."""
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
app = (ROOT / "app.js").read_text(encoding="utf-8")
config = (ROOT / "config.js").read_text(encoding="utf-8")
css = (ROOT / "styles.css").read_text(encoding="utf-8")

def require(condition, message):
    if not condition:
        raise SystemExit("FAIL: " + message)
    print("PASS: " + message)

require(html.count("<audio ") == 1, "exactly one public audio element")
require('id="radio-audio"' in html and 'id="play-button"' in html, "player controls are present")
require('id="station-state"' in html and 'id="track-detail"' in html, "live metadata targets are present")
require('src="config.js"' in html and html.index('src="config.js"') < html.index('src="player-controller.js"') < html.index('src="app.js"'), "public config and player controller load before app code")
require(r"\n" not in html, "HTML contains no escaped newline artifacts")
require('"/api/live"' in app, "website reads only the public live endpoint")
require('credentials: "omit"' in app and 'cache: "no-store"' in app, "status fetch omits credentials and cache")
require("AbortController" in app and "controller.abort()" in app, "status fetch has a bounded timeout")
require("playerController.play()" in app and "autoplay" not in html.lower(), "playback is user initiated")
require('streamUrl: ""' in config and 'apiBaseUrl: ""' in config, "real public endpoints remain unconfigured by default")
require("RF983_OPERATOR_TOKEN" not in config and "icecast://" not in config, "public config contains no source credentials or operator token")
require("prefers-reduced-motion" in css, "reduced-motion support remains available")
print("RF983 public website contract checks passed.")

require('id="programme-list"' in html and 'id="news-list"' in html, "programme and Malayalam news display regions exist")
require('"/api/public/schedule"' in app and '"/api/public/news"' in app, "website uses the public schedule and news APIs")
require('credentials: "omit"' in app and 'cache: "no-store"' in app, "public content requests omit credentials and cache")
require('timeZone: "Asia/Kolkata"' in app, "programme and news times use India Standard Time")
require("createElement" in app and "textContent" in app, "feed rendering uses safe DOM text insertion")

require('replace("Z", "+00:00")' in app, "API timestamps use a Python 3.10-compatible UTC offset")

require('playerController.onError()' in app and 'playerController.onStalled()' in app, "player routes stream failures into the recovery controller")
require('addEventListener("offline"' in app and 'addEventListener("online"' in app, "player responds to network connectivity changes")
require('player-controller.js' in html, "tested reconnection controller is loaded by the public page")

require('data.listener_verified === true' in app and 'data.listener_status === "healthy"' in app, "ON AIR requires fresh independent listener verification")
require('STREAM UNVERIFIED' in app, "local playout without listener proof is not presented as ON AIR")

import json

manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
worker = (ROOT / "sw.js").read_text(encoding="utf-8")
offline = (ROOT / "offline.html").read_text(encoding="utf-8")
icon = (ROOT / "app-icon.svg").read_text(encoding="utf-8")

require('rel="manifest" href="manifest.webmanifest"' in html, "installable web app manifest is linked")
require('id="install-app"' in html and "beforeinstallprompt" in app, "browser install prompt is wired progressively")
require(manifest["name"] == "RF983 Radio" and manifest["display"] == "standalone", "PWA manifest identifies the standalone radio app")
require(any(item.get("src") == "app-icon.svg" for item in manifest["icons"]), "PWA manifest includes the RF983 app icon")
require("offline.html" in worker and "caches.open" in worker, "service worker pre-caches the offline shell")
require("fetch(request)" in worker and "caches.match(request)" in worker, "static assets refresh online and fall back to cache offline")
require("/api/" in worker and "audio" in worker and "destination" in worker, "service worker explicitly excludes API and audio traffic")
require("BROADCAST-STATUS INDICATOR" in offline.upper() and "audio" in offline.lower(), "offline page clearly distinguishes cached shell from live broadcast")
require("<svg" in icon and "viewBox" in icon, "install icon is a scalable RF983 SVG")
import re
ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
app = (ROOT / "app.js").read_text(encoding="utf-8")
config = (ROOT / "config.js").read_text(encoding="utf-8")
css = (ROOT / "styles.css").read_text(encoding="utf-8")

def require(condition, message):
    if not condition:
        raise SystemExit("FAIL: " + message)
    print("PASS: " + message)

require(html.count("<audio ") == 1, "exactly one public audio element")
require('id="radio-audio"' in html and 'id="play-button"' in html, "player controls are present")
require('id="station-state"' in html and 'id="track-detail"' in html, "live metadata targets are present")
require('src="config.js"' in html and html.index('src="config.js"') < html.index('src="player-controller.js"') < html.index('src="app.js"'), "public config and player controller load before app code")
require(r"\n" not in html, "HTML contains no escaped newline artifacts")
require('"/api/live"' in app, "website reads only the public live endpoint")
require('credentials: "omit"' in app and 'cache: "no-store"' in app, "status fetch omits credentials and cache")
require("AbortController" in app and "controller.abort()" in app, "status fetch has a bounded timeout")
require("playerController.play()" in app and "autoplay" not in html.lower(), "playback is user initiated")
require('streamUrl: ""' in config and 'apiBaseUrl: ""' in config, "real public endpoints remain unconfigured by default")
require("RF983_OPERATOR_TOKEN" not in config and "icecast://" not in config, "public config contains no source credentials or operator token")
require("prefers-reduced-motion" in css, "reduced-motion support remains available")
print("RF983 public website contract checks passed.")

require('id="programme-list"' in html and 'id="news-list"' in html, "programme and Malayalam news display regions exist")
require('"/api/public/schedule"' in app and '"/api/public/news"' in app, "website uses the public schedule and news APIs")
require('credentials: "omit"' in app and 'cache: "no-store"' in app, "public content requests omit credentials and cache")
require('timeZone: "Asia/Kolkata"' in app, "programme and news times use India Standard Time")
require("createElement" in app and "textContent" in app, "feed rendering uses safe DOM text insertion")

require('replace("Z", "+00:00")' in app, "API timestamps use a Python 3.10-compatible UTC offset")

require('playerController.onError()' in app and 'playerController.onStalled()' in app, "player routes stream failures into the recovery controller")
require('addEventListener("offline"' in app and 'addEventListener("online"' in app, "player responds to network connectivity changes")
require('player-controller.js' in html, "tested reconnection controller is loaded by the public page")

require('data.listener_verified === true' in app and 'data.listener_status === "healthy"' in app, "ON AIR requires fresh independent listener verification")
require('STREAM UNVERIFIED' in app, "local playout without listener proof is not presented as ON AIR")

require(not re.search(r'<(?:script|link)\b[^>]+(?:src|href)\s*=\s*["\']https?://', html, re.IGNORECASE), "HTML has no remotely hosted script, stylesheet or font dependency")
require(not re.search(r'@import\s+url\(\s*["\']?https?://|url\(\s*["\']?https?://', css, re.IGNORECASE), "CSS has no remotely hosted imports, fonts or images")
require("https://" not in app and "http://" not in app and "https://" not in config and "http://" not in config, "API and stream destinations are configuration-only, not hard-coded third-party endpoints")

