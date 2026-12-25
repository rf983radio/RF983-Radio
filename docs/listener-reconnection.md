# RF983 RADIO listener reconnection

## Behaviour

The public website keeps one HTML audio element and one configured public listener URL. Playback remains user initiated; the website does not autoplay.

After a listener presses Play:
- Buffering reports a waiting state and starts a bounded stalled-data timer.
- Stalled and error events request a reconnect.
- Reconnect attempts use capped exponential backoff with bounded ±20% random jitter by default (nominal 2, 4, 8, 16, 30, 30 seconds). Jitter reduces the chance that many listeners reconnect at the same instant after a shared outage; the final delay remains capped at 30 seconds.
- When the browser reports that the device is offline, retries pause. An online event triggers an immediate reconnect attempt.
- A successful playing event resets the retry counter.
- Manual pause cancels retries. After six unsuccessful attempts, automatic retries pause until the listener presses Play again.
- A browser NotAllowedError stops automatic retries because browsers may require a new user gesture.

The controller calls load() only when reconnecting the existing audio element. It never creates a second player or changes the mount URL. The random source and jitter ratio are injectable for deterministic tests; a failed random source falls back to neutral timing.

## Configuration and deployment

The website still requires a real public listener URL in config.js. Use the public Icecast listener mount, not the private source URL. Keep the API base URL and stream URL HTTPS in production. The Broadcast Engine exact-origin CORS allowlist must contain the deployed website origin for browser status and schedule requests.

The site displays ON AIR only when GET /api/live reports both fresh local playout and listener_verified=true with listener_status=healthy. If the engine is playing but the independent listener watchdog is missing, stale or unhealthy, the site displays STREAM UNVERIFIED rather than claiming listeners can hear the station.

## Validation

Run:

    node --check app.js
    node --check player-controller.js
    node --test tests/player-controller.test.cjs
    python tests/check_site.py

The Node tests exercise retry timing, retry exhaustion, manual pause, offline/online recovery, browser autoplay-policy rejection and successful recovery. They do not replace testing in real browsers against a deployed Icecast listener.

## Limits

The browser can only reconnect to an available public listener. It cannot restart the Broadcast Engine, Icecast, or a cloud VM. A healthy player retry loop does not prove the station is broadcasting, and no live endpoint is configured in this repository yet.


## Public schedule and news continuity

The schedule and Malayalam news panels retain their last successful response in
bounded in-memory browser state for the current page visit. When a later API
request fails, the previous items remain visible with an explicit warning that
they may be out of date. Schedule and news are cached independently. The browser
does not persist these snapshots across reloads and the service worker never
caches API responses. A stale display is informational only and must not be
treated as proof that a programme remains scheduled or a bulletin remains current.
