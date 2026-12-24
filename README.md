# RF983 Radio

**Your World. Your Sound.**

Responsive public-facing website for RF983 Radio, built with plain HTML, CSS and JavaScript.

## Self-hosted deployment

RF983 RADIO is intended to run directly from RF983-controlled infrastructure. The public site uses local HTML, CSS, JavaScript and system font stacks; it does not require a third-party font, analytics, CDN or hosted website service. Use the Nginx example in the Broadcast-Engine repository to serve this directory from `/var/www/rf983` and proxy only the public API and listener mount.

For a same-origin deployment, set `streamUrl` to `https://YOUR-OWN-HOST/stream` and `apiBaseUrl` to `https://YOUR-OWN-HOST` in `config.js`. Do not add an external CDN, tunnel, hosted website platform or remote analytics script. See `ops/SELF-HOSTED-DEPLOYMENT.md` in Broadcast-Engine for the deployment checklist.

## 26 December 2026 launch cutover

Use [the launch cutover runbook](docs/launch-cutover-2026-12-26.md) to verify the real self-hosted website, listener and API endpoints, rehearse the public player, and execute the fail-closed release gates. A passing website CI run alone is not launch approval.

## Preview locally

Open `index.html` in a browser or serve this directory with any static web server.

## Public configuration

Edit `config.js` after the real endpoints are deployed and independently tested:

- `streamUrl`: public listener URL for the single Icecast mount.
- `apiBaseUrl`: public base URL of the Broadcast-Engine control API, with no trailing slash. The website reads only the unauthenticated `GET /api/live` endpoint.
- `statusPollMs`: public status refresh interval, clamped between 5 and 60 seconds.
- `contentPollMs`: programme/news refresh interval, clamped between 1 and 15 minutes.

Example shape (replace with real public URLs only):

```js
window.RF983_CONFIG = Object.freeze({
  streamUrl: "https://radio.example.invalid/stream",
  apiBaseUrl: "https://radio.example.invalid",
  statusPollMs: 15000
});
```

The example hostname is a placeholder, not a working RF983 endpoint. Never put Icecast source credentials, operator tokens, or other secrets in `config.js`, `app.js`, or any public website file. The browser must use the public listener route `/stream`, never the private Icecast source URL.

## Installable website and offline shell

The public site includes a progressive web app manifest and an optional browser install prompt. On supported browsers, use the Install app control when it appears; on iOS, use the browser Share menu and choose Add to Home Screen. A service worker keeps the static website shell available after a successful first visit. It never caches `/api/` responses or audio requests. Offline mode is only the website shell: live audio, live status, schedule and news still require a working internet connection and deployed endpoints. The service worker requires HTTPS (or localhost) and does not activate when opening the HTML directly as a file. A new worker requests activation only after every required shell asset has been precached successfully; if any required asset fails, it deletes only its incomplete versioned cache and leaves the currently active worker in place.

## Public player behavior

- One audio element and one configured stream URL.
- User-initiated playback; no autoplay.
- ON AIR is shown only when local playout is active and the independent listener watchdog confirms fresh decoded audio; otherwise the site explicitly shows STREAM UNVERIFIED.
- Status polling uses no-store requests, a five-second request timeout and bounded polling interval.
- Audio buffering, pause, playback and stream errors are announced through an accessible live region.
- If a listener connection drops after Play, the player retries with capped exponential backoff and bounded ±20% jitter to spread reconnect load after shared outages; it waits while the device is offline and retries promptly when it comes back online.
- Manual pause cancels pending retries; repeated failures stop automatic retries until the listener presses Play again.
- The player never creates a second audio element, changes the configured mount, or starts playback without a user action.
- Where supported, browser lock-screen and headset controls can play, pause and stop RF983 through the same single player. Track metadata is bounded and contains no listener identifiers or private stream credentials; unsupported browsers continue with the normal page controls.
- If the API is unavailable, the player distinguishes status-service failure from audio playback state.

The reconnection controller is dependency-free and tested with Node's built-in test runner. See the Listener Reconnection guide in docs/listener-reconnection.md.

## Public schedule and Malayalam news

When `apiBaseUrl` is configured, the site reads only the read-only public
`GET /api/public/schedule` and `GET /api/public/news` endpoints. It requests
a rolling seven-day window, displays times in Asia/Kolkata, and refreshes the
content at a bounded interval. Empty and unavailable states are shown without
inventing programmes or news. News is limited by the engine to enabled
Malayalam (`ml`) schedule entries. The browser independently rejects news
feeds that omit any station-local half-hour slot, use a timezone other than
`Asia/Kolkata`, publish a bulletin off the :00/:30 grid, duplicate a slot, or
declare a duration other than exactly 600 seconds. An empty news feed is not
accepted as a complete seven-day schedule. After both fresh feeds validate, the
browser also rejects any programme interval that overlaps a Malayalam news
bulletin; if the pair is inconsistent, neither feed is retained or displayed
as current. The site displays schedule metadata only;
it does not publish articles or verify editorial content.

## Current boundaries

No public stream URL or API base URL is configured in this repository. The player and live status therefore remain in a safe not-configured state until deployment. This website does not expose the operator API or publish news content. The public programme and news panels remain empty until the engine has enabled schedule entries and the public API is deployed. An approved editorial source and human review are still required before any news bulletin is scheduled.

## Design and accessibility

The site uses a responsive dark-and-lime visual system, mobile navigation, keyboard focus states, reduced-motion support and status announcements for player changes.


## External dependency policy

The website must not load fonts, scripts, stylesheets, images, analytics or player code from third-party origins. Package installation and source collaboration are separate from the public runtime; the deployed site must serve entirely from RF983-controlled infrastructure.


## Private listener diagnostics

The public player includes an optional, expandable connection-details panel.
It reports browser-observed playback state, online/offline status, buffered
audio readiness, the most recent player event and a plain-language audio
error category. It does not expose the configured stream URL, collect device
fingerprints, use analytics, or transmit listener activity. Browser network
status is only a device-level hint; it is not proof that the public internet
or RF983 stream is reachable. The panel is local troubleshooting information,
not a substitute for the independent server-side audio watchdog.


## Public feed continuity during short outages

The `public-feed-cache.js` helper lets programme and Malayalam news panels keep
the most recently successful response in browser memory for the current page visit. If a later refresh fails, the
site keeps showing that snapshot with a visible "last successfully loaded"
notice instead of silently replacing useful information with an empty panel.
The schedule and news snapshots are independent, bounded to 40 entries each,
sanitised before reuse, and cleared when the page is closed or reloaded.
They are never written to local storage, IndexedDB, cookies, a service-worker
cache, or any server. A stale snapshot is not proof that a programme is still
scheduled or that a news bulletin is current; the visible warning is deliberate.



## Offline website readiness check

The listener area includes a browser-local offline readiness check. It asks the active service worker which versioned shell assets are actually present in the RF983 cache and confirms whether the offline fallback page is saved. It reports unsupported browsers, insecure contexts, incomplete caches and successful shell caching separately. The check sends no listener or device data to a server. A complete shell means only that the website interface can reopen offline; it does not make the live stream, station status, programme schedule or Malayalam news available without internet. Live audio is intentionally not precached.


## Listener experience updates

The public player includes a visitor-controlled volume slider (default 80%) that
adjusts the single live audio element. It does not create a second player or
change the configured stream. The main website interface supports English and
Malayalam through a visible language switch; it updates the document language,
page title and description as well as translated interface copy. Programme and
now-playing titles remain in their source language, and the news feed remains
a separate Malayalam-only public feed. The language choice is page-local and
is not stored or transmitted.


## Accessible public feed states

The programme and Malayalam news panels announce initial loading, expose
`aria-busy` during refresh, and distinguish empty, unconfigured and unavailable
responses. Previously validated in-memory content remains visible during a
refresh and is visibly labelled if the refresh fails. Malayalam headlines are
marked with `lang="ml"` for assistive technology. The keyboard skip link,
translated mobile-menu labels and Escape-to-close behavior improve keyboard
navigation. These changes do not create a second stream or cache live audio.


## Station-localized time and language accessibility

Programme and public status timestamps are formatted in the station's fixed
`Asia/Kolkata` timezone regardless of the listener device timezone. The time
format follows the selected interface language (English or Malayalam). The
language switch and volume control expose translated accessible labels as
well as translated visible interface text. When a listener changes language,
already-loaded schedule and news cards are re-rendered from the bounded
in-memory snapshots; no extra API request is made and stale-data warnings are
preserved. The formatter is a local dependency-free asset and does not access
the network or device location.


## Real-browser listener acceptance

Use [the listener browser acceptance matrix](docs/listener-browser-acceptance.md) after the actual public stream and website deployment are verified. The Node browser-contract tests run in CI; real Chromium, Firefox and Safari playback, mobile and assistive-technology checks require explicit testing on those browsers and devices.
