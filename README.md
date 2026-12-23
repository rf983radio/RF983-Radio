# RF983 Radio

**Your World. Your Sound.**

Responsive public-facing website for RF983 Radio, built with plain HTML, CSS and JavaScript.

## Self-hosted deployment

RF983 RADIO is intended to run directly from RF983-controlled infrastructure. The public site uses local HTML, CSS, JavaScript and system font stacks; it does not require a third-party font, analytics, CDN or hosted website service. Use the Nginx example in the Broadcast-Engine repository to serve this directory from `/var/www/rf983` and proxy only the public API and listener mount.

For a same-origin deployment, set `streamUrl` to `https://YOUR-OWN-HOST/stream` and `apiBaseUrl` to `https://YOUR-OWN-HOST` in `config.js`. Do not add an external CDN, tunnel, hosted website platform or remote analytics script. See `ops/SELF-HOSTED-DEPLOYMENT.md` in Broadcast-Engine for the deployment checklist.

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

The public site includes a progressive web app manifest and an optional browser install prompt. On supported browsers, use the Install app control when it appears; on iOS, use the browser Share menu and choose Add to Home Screen. A service worker keeps the static website shell available after a successful first visit. It never caches `/api/` responses or audio requests. Offline mode is only the website shell: live audio, live status, schedule and news still require a working internet connection and deployed endpoints. The service worker requires HTTPS (or localhost) and does not activate when opening the HTML directly as a file.

## Public player behavior

- One audio element and one configured stream URL.
- User-initiated playback; no autoplay.
- ON AIR is shown only when local playout is active and the independent listener watchdog confirms fresh decoded audio; otherwise the site explicitly shows STREAM UNVERIFIED.
- Status polling uses no-store requests, a five-second request timeout and bounded polling interval.
- Audio buffering, pause, playback and stream errors are announced through an accessible live region.
- If a listener connection drops after Play, the player retries with capped exponential backoff, waits while the device is offline, and retries promptly when it comes back online.
- Manual pause cancels pending retries; repeated failures stop automatic retries until the listener presses Play again.
- The player never creates a second audio element, changes the configured mount, or starts playback without a user action.
- Where supported, browser lock-screen and headset controls can play, pause and stop RF983 through the same single player.
- The station introduction remains a separate, visitor-controlled preview. It does not autoplay or loop and never controls the live stream.

## Public schedule and Malayalam news

When `apiBaseUrl` is configured, the site reads only the read-only public
`GET /api/public/schedule` and `GET /api/public/news` endpoints. It requests
a rolling seven-day window, displays times in Asia/Kolkata, and refreshes the
content at a bounded interval. Empty and unavailable states are shown without
inventing programmes. News is restricted to enabled Malayalam (`ml`) schedule
entries by the feed validator. The site displays schedule metadata only; it
does not publish articles or verify editorial content.

## Accessible public feed states

The programme and Malayalam news panels announce initial loading, expose
`aria-busy` during refresh, and distinguish empty, unconfigured and unavailable
responses. Previously validated in-memory content remains visible during a
refresh and is visibly labelled if the refresh fails. Malayalam headlines are
marked with `lang="ml"` for assistive technology. The keyboard skip link,
translated mobile-menu labels and Escape-to-close behavior improve keyboard
navigation. These changes do not create a second stream or cache live audio.

## Current boundaries

No public stream URL or API base URL is configured in this repository. The
player and live status therefore remain in a safe not-configured state until
deployment. Public programme and news panels remain unpopulated until the
engine has enabled entries and the public API is deployed. An approved editorial
source and human review are still required before any news bulletin is
scheduled.

## External dependency policy

The website must not load fonts, scripts, stylesheets, images, analytics or
player code from third-party origins. Package installation and source
collaboration are separate from public runtime; the deployed site must be served
entirely from RF983-controlled infrastructure.
