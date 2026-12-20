#!/usr/bin/env python3
"""Dependency-free contract checks for the RF983 public website."""
from pathlib import Path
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
require('src="config.js"' in html and html.index('src="config.js"') < html.index('src="app.js"'), "public config loads before player code")
require(r"\\n" not in html, "HTML contains no escaped newline artifacts")
require('"/api/live"' in app, "website reads only the public live endpoint")
require('credentials: "omit"' in app and 'cache: "no-store"' in app, "status fetch omits credentials and cache")
require("AbortController" in app and "controller.abort()" in app, "status fetch has a bounded timeout")
require("audio.play()" in app and "autoplay" not in html.lower(), "playback is user initiated")
require('streamUrl: ""' in config and 'apiBaseUrl: ""' in config, "real public endpoints remain unconfigured by default")
require("RF983_OPERATOR_TOKEN" not in config and "icecast://" not in config, "public config contains no source credentials or operator token")
require("prefers-reduced-motion" in css, "reduced-motion support remains available")
print("RF983 public website contract checks passed.")
