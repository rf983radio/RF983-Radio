#!/usr/bin/env python3
"""Dependency-free contract checks for the RF983 public website."""
from pathlib import Path
import json
import re
ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
app = (ROOT / "app.js").read_text(encoding="utf-8")
config = (ROOT / "config.js").read_text(encoding="utf-8")
i18n = (ROOT / "i18n.js").read_text(encoding="utf-8")
station_time = (ROOT / "station-time.js").read_text(encoding="utf-8")
css = (ROOT / "styles.css").read_text(encoding="utf-8")
readme = (ROOT / "README.md").read_text(encoding="utf-8")
deployment_doc = (ROOT / "docs" / "self-hosted-deployment.md").read_text(encoding="utf-8")

def require(condition, message):
    if not condition:
        raise SystemExit("FAIL: " + message)
    print("PASS: " + message)

require(html.count("<audio ") == 1, "exactly one public audio element")
require('id="radio-audio"' in html and 'id="play-button"' in html, "player controls are present")
require(html.count('<button id="play-button"') == 1, "exactly one custom Play/Pause control exists")
require(html.count('<input id="radio-volume"') == 1, "exactly one volume slider exists")
require(html.count('<audio id="radio-audio"') == 1, "the one player is the station's single audio element")
require(not re.search(r'<audio\b[^>]*\b(?:autoplay|loop)(?:\s|=|>)', html, re.IGNORECASE), "the station audio element neither autoplays nor loops")
require(app.count('play.addEventListener("click"') == 1 and app.count('volume.addEventListener("input"') == 1, "one Play/Pause handler and one volume handler control the shared audio element")
require("audio.volume = level / 100" in app and "playerController.play()" in app and "playerController.pause()" in app, "the visible controls operate the shared station audio element")

# The restored multi-section listener experience must remain present around
# the single player; navigation targets must resolve to real page sections.
required_sections = {"home", "listen", "about", "sound", "schedule", "news", "updates"}
section_ids = set(re.findall(r'<(?:main|section)\b[^>]*\bid="([^"]+)"', html, re.IGNORECASE))
require(required_sections.issubset(section_ids), "the complete multi-section RF983 listener layout remains available")
nav_markup = re.search(r'<nav\b[^>]*>.*?</nav>', html, re.IGNORECASE | re.DOTALL)
nav_targets = set(re.findall(r'href="#([^"]+)"', nav_markup.group(0))) if nav_markup else set()
require({"listen", "schedule", "news", "about", "sound"}.issubset(nav_targets), "primary navigation links to the restored listener sections")
require(nav_targets.issubset(section_ids), "every in-page navigation link resolves to an existing section")
require('id="station-state"' in html and 'id="track-detail"' in html, "live metadata targets are present")
require('src="config.js"' in html and html.index('src="config.js"') < html.index('src="player-controller.js"') < html.index('src="app.js"'), "public config and player controller load before app code")
require(r"\n" not in html, "HTML contains no escaped newline artifacts")
require('"/api/live"' in app, "website reads only the public live endpoint")
require('credentials: "omit"' in app and 'cache: "no-store"' in app, "status fetch omits credentials and cache")
require("AbortController" in app and "controller.abort()" in app, "status fetch has a bounded timeout")
require("playerController.play()" in app and not re.search(r"<audio\b[^>]*\bautoplay(?:\s|=|>)", html, re.IGNORECASE), "live stream playback has no autoplay attribute")
require('streamUrl: ""' in config and 'apiBaseUrl: ""' in config, "real public endpoints remain unconfigured by default")
endpoint_validation = (ROOT / "public-endpoint-validation.js").read_text(encoding="utf-8")
worker = (ROOT / "sw.js").read_text(encoding="utf-8")
require('public-endpoint-validation.js' in html and html.index('src="public-endpoint-validation.js"') < html.index('src="app.js"'), "strict public endpoint validator loads before application code")
require('"./public-endpoint-validation.js"' in worker and 'rf983-shell-v13' in worker, "service worker v13 caches the endpoint validator")
require("isPublicStreamUrl" in endpoint_validation and 'url.pathname !== "/stream"' in endpoint_validation, "runtime stream config requires the canonical HTTPS listener mount")
require("isPublicApiBaseUrl" in endpoint_validation and 'url.pathname !== "/"' in endpoint_validation, "runtime API config is origin-only")
require("validStreamUrl(streamUrl)" in app and "validApiBaseUrl(apiBaseUrl)" in app and "validHttpUrl" not in app, "player and public API reject invalid endpoint configuration")

require("RF983_OPERATOR_TOKEN" not in config and "icecast://" not in config, "public config contains no source credentials or operator token")
require("prefers-reduced-motion" in css, "reduced-motion support remains available")
print("RF983 public website contract checks passed.")

require('id="programme-list"' in html and 'id="news-list"' in html, "programme and Malayalam news display regions exist")
require('data-i18n="skip_to_player"' in html and 'data-i18n-aria="menu_open_aria"' in html, "skip navigation and translated mobile menu labels are present")
require('public-feed-view.js' in html and html.index('src="public-feed-view.js"') < html.index('src="app.js"'), "feed view loads before application startup")
require('"./public-feed-view.js"' in worker and "rf983-shell-v13" in worker, "service worker v13 precaches the feed view")
require('"/api/public/schedule"' in app and '"/api/public/news"' in app, "website uses the public schedule and news APIs")
require('credentials: "omit"' in app and 'cache: "no-store"' in app, "public content requests omit credentials and cache")
require('timeZone: TIME_ZONE' in station_time and '"Asia/Kolkata"' in station_time, "programme and news times use the fixed India Standard Time zone")
feed_view = (ROOT / "public-feed-view.js").read_text(encoding="utf-8")
require("createElement" in feed_view and "textContent" in feed_view and "replaceChildren" in feed_view, "feed rendering uses safe DOM text insertion")
require("aria-busy" in feed_view and "role" in feed_view, "feed loading states expose busy state and polite announcements")
require('heading.lang = "ml"' in feed_view, "Malayalam headlines declare their language")

require('replace("Z", "+00:00")' in app, "API timestamps use a Python 3.10-compatible UTC offset")

require('playerController.onError()' in app and 'playerController.onStalled()' in app, "player routes stream failures into the recovery controller")
require("state_playback_error_message" in app and "playerController.wantsPlayback" in app, "playback errors remain visible instead of being overwritten by the media pause event")
require('if (!playerController.wantsPlayback || playerController.retryExhausted)' in app and
        'await playerController.play()' not in app,
        "single Play/Pause control remains usable while the browser is still connecting to the live stream")
require('addEventListener("offline"' in app and 'addEventListener("online"' in app, "player responds to network connectivity changes")
require('player-controller.js' in html, "tested reconnection controller is loaded by the public page")

require('data.listener_verified === true' in app and 'data.listener_status === "healthy"' in app, "ON AIR requires fresh independent listener verification")
require('STREAM UNVERIFIED' in app, "local playout without listener proof is not presented as ON AIR")

require(not re.search(r'<(?:script|link)\b[^>]+(?:src|href)\s*=\s*["\']https?://', html, re.IGNORECASE), "HTML has no remotely hosted script, stylesheet or font dependency")
require(not re.search(r'@import\s+url\(\s*["\']?https?://|url\(\s*["\']?https?://', css, re.IGNORECASE), "CSS has no remotely hosted imports, fonts or images")
require("https://" not in app and "http://" not in app and "https://" not in config and "http://" not in config, "API and stream destinations are configuration-only, not hard-coded third-party endpoints")

# Progressive web app contract: the cached shell must never imply live service.
manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
worker = (ROOT / "sw.js").read_text(encoding="utf-8")
offline = (ROOT / "offline.html").read_text(encoding="utf-8")
icon = (ROOT / "app-icon.svg").read_text(encoding="utf-8")

require('rel="manifest" href="manifest.webmanifest"' in html, "installable web app manifest is linked")
require('id="install-app"' in html and "beforeinstallprompt" in app, "browser install prompt is wired progressively")
require(manifest["name"] == "RF983 Radio" and manifest["display"] == "standalone", "PWA manifest identifies the standalone radio app")
require(any(item.get("src") == "app-icon.svg" for item in manifest["icons"]), "PWA manifest includes the RF983 app icon")
require("offline.html" in worker and "caches.open" in worker, "service worker pre-caches the offline shell")
require(re.search(r'CACHE_NAME\s*=\s*"rf983-shell-v\d+"', worker) is not None, "service worker uses a versioned shell cache")
require('"./player-controller.js"' in worker and '"./listener-diagnostics.js"' in worker, "service worker pre-caches the player and local diagnostics modules")
require("fetch(request)" in worker and "caches.match(request)" in worker, "static assets refresh online and fall back to cache offline")
require("/api/" in worker and "audio" in worker and "destination" in worker, "service worker explicitly excludes API and audio traffic")
require('request.headers.has("Range")' in worker, "service worker excludes partial/range requests")
require("url.origin !== self.location.origin" in worker, "service worker never intercepts cross-origin requests")
require("BROADCAST-STATUS INDICATOR" in offline.upper() and "audio" in offline.lower(), "offline page clearly distinguishes cached shell from live broadcast")
require("<svg" in icon and "viewBox" in icon, "install icon is a scalable RF983 SVG")


require('listener-diagnostics.js' in html, "local listener diagnostics module is loaded")
require('panel.id = "listener-diagnostics"' in (ROOT / "listener-diagnostics.js").read_text(encoding="utf-8"), "listener diagnostics panel has a stable accessible target")
diagnostics = (ROOT / "listener-diagnostics.js").read_text(encoding="utf-8")
require('addEventListener("playing"' in diagnostics and 'addEventListener("waiting"' in diagnostics and 'addEventListener("error"' in diagnostics, "listener diagnostics track playback, buffering and errors")
require('addEventListener("online"' in diagnostics and 'addEventListener("offline"' in diagnostics, "listener diagnostics reflect browser network changes")
require("These checks run only in this browser" in diagnostics, "listener diagnostics disclose their local-only privacy boundary")
require("fetch(" not in diagnostics and "XMLHttpRequest" not in diagnostics and "sendBeacon" not in diagnostics, "listener diagnostics never transmit listener activity")
require("audio.error.code" in diagnostics and "could not decode the audio" in diagnostics, "listener diagnostics distinguish browser audio failure classes")
require(".listener-diagnostics" in css and ".diagnostics-list" in css, "listener diagnostics have responsive site styling")

require("https://radio.example.invalid/stream" in readme, "README example uses the canonical public /stream route")
require("https://radio.example.invalid" in readme, "README example uses the same-origin public API base")
require("ops/SELF-HOSTED-DEPLOYMENT.md" in readme, "README links to the actual self-hosted deployment guide")
require("docs/self-hosted-deployment.md" not in readme, "README contains no stale deployment-guide path")

# The documented self-hosted copy command must include every local runtime asset.
copy_line = next((line for line in deployment_doc.splitlines()
                  if line.startswith("sudo cp -a ")), "")
copy_sources = set(copy_line.split()[3:-1]) if copy_line else set()
required_deployment_assets = {
    "index.html", "app.js", "config.js", "public-endpoint-validation.js",
    "player-controller.js", "media-session.js", "listener-diagnostics.js",
    "offline-readiness.js", "public-poller.js", "public-feed-cache.js",
    "public-feed-validation.js", "public-feed-view.js",
    "i18n.js", "styles.css", "favicon.svg", "app-icon.svg",
    "manifest.webmanifest", "sw.js", "offline.html",
}
require(required_deployment_assets.issubset(copy_sources),
        "self-hosted copy command includes every HTML, PWA and runtime asset")


require('public-poller.js' in html, "visibility-aware public poller is loaded before app code")
require("public-poller.js" in (ROOT / "docs/self-hosted-deployment.md").read_text(encoding="utf-8"), "self-hosted deployment copies the public polling controller")
require('"./public-poller.js"' in worker, "service worker caches the public polling controller")
require('window.RF983PublicPoller.create' in app, "public API polling uses the shared lifecycle controller")
require('statusPoller.start()' in app and 'contentPoller.start()' in app, "status and content pollers start independently")
require('pagehide' in app and 'pageshow' in app, "public polling stops and resumes with page lifecycle")
require('window.addEventListener("pagehide", () =>' in app and '}, { once: true });\n    window.addEventListener("pageshow"' not in app, "pagehide cleanup remains registered across repeated BFCache navigations")
require('visibilitychange' in (ROOT / "public-poller.js").read_text(encoding="utf-8"), "polling pauses while the page is hidden and refreshes when visible")
print("RF983 public polling lifecycle contract checks passed.")

require('requestController(signal)' in app and 'externalSignal.addEventListener("abort"' in app, "page lifecycle aborts in-flight public API requests")

# Progressive Media Session support: lock-screen controls reuse the one public player.
media_session = (ROOT / "media-session.js").read_text(encoding="utf-8")
require('media-session.js' in html, "Media Session adapter loads before app code")
require('"./media-session.js"' in worker, "PWA shell pre-caches the Media Session adapter")
require('window.RF983MediaSession.create' in app, "player wires native Media Session controls")
require('setAction("play", onPlay)' in media_session and 'setAction("pause", onPause)' in media_session, "Media Session exposes play and pause actions")
require('slice(0, 200)' in media_session and 'RF983 Radio' in media_session, "lock-screen metadata is bounded and station-branded")
require('credentials' not in media_session and 'fetch(' not in media_session, "Media Session adapter performs no network or credential operations")

feed_cache = (ROOT / "public-feed-cache.js").read_text(encoding="utf-8")
require('public-feed-cache.js' in html and html.index('src="public-feed-cache.js"') < html.index('src="app.js"'), "bounded public feed cache loads before app code")
require('public-feed-validation.js' in html and html.index('src="public-feed-validation.js"') < html.index('src="app.js"'), "public feed contract validator loads before app code")
require('publicFeedValidation.validate(payload' in app and 'checked.ok' in app, "public feeds are validated before rendering or caching")
require('validatePair' in app and 'publicFeedFresh.schedule' in app and 'publicFeedFresh.news' in app, "fresh programme and news feeds are checked together before consistency acceptance")
require('publicFeedCache.clear("/api/public/schedule")' in app and 'publicFeedCache.clear("/api/public/news")' in app, "inconsistent cross-feed snapshots are discarded rather than displayed")
require('validatePair' in (ROOT / "public-feed-validation.js").read_text(encoding="utf-8"), "public feed validator exposes cross-feed interval validation")
require('programme overlaps a Malayalam news bulletin' in (ROOT / "public-feed-validation.js").read_text(encoding="utf-8"), "public programme/news overlap produces a fail-closed result")
require('rejects programme and Malayalam news intervals that overlap' in (ROOT / "tests/public-feed-validation.test.cjs").read_text(encoding="utf-8"), "cross-feed overlap rejection has a regression test")
require('contentType.split(";", 1)[0]' in app, "public content feeds require an application/json response")
require('"./public-feed-validation.js"' in worker and "rf983-shell-v13" in worker, "service worker v13 precaches the public feed validator")
require('"./public-feed-cache.js"' in worker and 'rf983-shell-v13' in worker, "service worker v13 precaches the feed continuity module")
require("publicFeedCache.remember(endpoint, checked.items)" in app and "publicFeedCache.read(endpoint)" in app, "validated public feeds are retained for transient outage continuity")
require('className = "feed-stale"' in feed_view and "feed_stale" in feed_view, "retained feed data is visibly labelled as stale")
require("new Map()" in feed_cache and "localStorage" not in feed_cache and "indexedDB" not in feed_cache, "feed continuity is bounded to private in-memory browser state")
require("public-feed-cache.js" in readme and "never written to local storage" in readme, "feed continuity privacy and limits are documented")

require("public-feed-cache.js" in (ROOT / "docs/self-hosted-deployment.md").read_text(encoding="utf-8"), "self-hosted deployment copies the public feed cache module")


require(html.count('id="play-button"') == 1 and 'intro-play-button' not in html,
        "listener page exposes exactly one Play/Pause control")
audio_constructors = [
    path.name for path in ROOT.glob("*.js")
    if "new Audio(" in path.read_text(encoding="utf-8")
]
require(not audio_constructors,
        "website runtime does not create a second browser audio player")

offline_readiness = (ROOT / "offline-readiness.js").read_text(encoding="utf-8")
require('offline-readiness.js' in html and html.index('src="offline-readiness.js"') < html.index('src="app.js"'), "offline shell readiness module loads before application initialization")
require('"RF983_GET_CACHE_STATUS"' in worker and '"RF983_CACHE_STATUS"' in worker, "service worker exposes a read-only local shell-cache status message")
require('"./offline-readiness.js"' in worker and "rf983-shell-v13" in worker, "service worker v13 precaches the offline readiness module")
require("cachedCount" in worker and "requiredCount" in worker and "offlineFallback" in worker, "service worker reports exact cached shell coverage and offline fallback presence")
require("MessageChannel" in offline_readiness and "postMessage" in offline_readiness, "offline readiness asks the active worker for local cache evidence")
require("navigator.onLine" in offline_readiness and "controllerchange" in offline_readiness, "offline readiness refreshes on network and service-worker control changes")
require("fetch(" not in offline_readiness and "sendBeacon" not in offline_readiness, "offline readiness sends no listener or device telemetry")
require("live radio" in offline_readiness.lower() and "still need the internet" in offline_readiness.lower(), "offline panel explicitly limits readiness to the website shell")
require("Offline website readiness check" in readme and "Live audio is intentionally not precached." in readme, "README documents offline readiness boundaries")
require("offline-readiness.js" in (ROOT / "docs/self-hosted-deployment.md").read_text(encoding="utf-8"), "self-hosted deployment guide includes the offline readiness module")
print("RF983 offline shell readiness contract checks passed.")

require('id="radio-volume"' in html and 'id="radio-volume-value"' in html and "audio.volume = level / 100" in app, "accessible visitor-controlled volume slider adjusts the single public audio element")
require('id="language-toggle"' in html and 'src="i18n.js"' in html and "i18n.toggle()" in app, "English and Malayalam interface switch is wired before application startup")
require("language_switch_to_malayalam" in i18n and "language_switch_to_english" in i18n and "volume_aria" in i18n, "language and volume controls have translated accessible labels")
require("station-time.js" in html and html.index('src="station-time.js"') < html.index('src="app.js"'), "station-localized time formatter loads before application code")
require('"./station-time.js"' in worker and "rf983-shell-v13" in worker, "offline shell v13 precaches station-localized time formatter")
require('timeZone: TIME_ZONE' in station_time and '"Asia/Kolkata"' in station_time and '"ml-IN"' in station_time, "schedule and status times use station timezone and Malayalam locale")
require("formatScheduleTime(value, i18n.language)" in app and "formatStatusTime(data.updated_at, i18n.language)" in app, "schedule and live status timestamps follow the selected interface language")
require('publicFeedCache.read("/api/public/schedule")' in app and 'publicFeedCache.read("/api/public/news")' in app, "language switching re-renders retained schedule and news without network refresh")
require("language_switch_to_malayalam" in (ROOT / "tests/i18n.test.cjs").read_text(encoding="utf-8"), "language switch accessibility is covered by i18n tests")
require("ml: {" in i18n and "en: {" in i18n and "doc.documentElement.lang = language" in i18n, "bilingual interface updates page language and provides English/Malayalam copy")
require('data-i18n="news_empty"' in html and '"/api/public/news"' in app, "Malayalam news remains a dedicated public feed while the interface language changes")


# The strict live-status validator is a runtime dependency of app.js.
status_validation = (ROOT / "public-status-validation.js").read_text(encoding="utf-8")
require('public-status-validation.js' in html and
        html.index('src="public-status-validation.js"') < html.index('src="app.js"'),
        "strict live-status validator loads before application code")
require('"./public-status-validation.js"' in worker and
        "rf983-shell-v13" in worker,
        "service worker shell v12 precaches the strict live-status validator")
require("function validate(payload)" in status_validation and
        "listener_verified" in status_validation,
        "offline shell includes the same strict public listener-status contract")
require("public-status-validation.js" in deployment_doc and
        "node --test tests/public-status-validation.test.cjs" in deployment_doc,
        "self-hosted deployment guide copies and tests the live-status validator")


# Deployment shell examples must contain executable commands only.
shell_fences = list(re.finditer(r"```sh\n([\s\S]*?)\n```", deployment_doc))
require(bool(shell_fences), "self-hosted deployment guide contains explicit shell command blocks")
copy_blocks = [match.group(1) for match in shell_fences if "sudo cp -a " in match.group(1)]
require(len(copy_blocks) == 1, "self-hosted deployment copy instructions occupy exactly one shell block")
require("The `media/` directory" not in copy_blocks[0],
        "deployment explanation is outside executable shell commands")
require("sudo chown -R root:www-data /var/www/rf983" in copy_blocks[0] and
        "sudo find /var/www/rf983 -type f" in copy_blocks[0],
        "ownership and permission commands remain in the deployment shell block")

# A failed PWA update must not replace the last working offline shell.
worker_source = (ROOT / "sw.js").read_text(encoding="utf-8")
worker_tests = (ROOT / "tests/service-worker.test.cjs").read_text(encoding="utf-8")
require("await cache.addAll(PRECACHE)" in worker_source and
        "await caches.delete(CACHE_NAME)" in worker_source and
        worker_source.index("await cache.addAll(PRECACHE)") < worker_source.index("self.skipWaiting();"),
        "service worker requests activation only after a complete precache and removes a failed candidate cache")
require("discards an incomplete new cache" in worker_tests and
        "waits for the complete shell" in worker_tests,
        "atomic service-worker installation and activation ordering have regression tests")
