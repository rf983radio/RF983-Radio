# RF983 RADIO — listener browser acceptance

## Purpose

This is the manual real-browser acceptance record for the single public listener experience. It complements the dependency-free Node contract tests; it does **not** claim that a browser engine has been run by CI.

The production website must retain one station, one configured continuous stream, one native audio element, one Play/Pause control and one volume slider. There is no autoplay, preview player, second mount, or separate programme/news player.

## Automated contract checks

Run from the repository root:

\`\`\`sh
node --check tests/listener-browser-compatibility.test.cjs
node --test tests/listener-browser-compatibility.test.cjs
node --test tests/player-controller.test.cjs tests/media-session.test.cjs
python tests/check_site.py
\`\`\`

These checks protect the browser-facing DOM and runtime contracts, responsive/reduced-motion/focus CSS hooks, optional Media Session behavior, and the single-audio-element architecture. They are not a substitute for testing Chromium, Firefox or WebKit.

## Real-browser launch matrix

Run this matrix only after the exact public HTTPS stream endpoint and website deployment have been provisioned and independently verified. Do not substitute a placeholder endpoint or a third-party test stream.

| Browser family | Target device | Required checks |
|---|---|---|
| Chrome / Chromium | Desktop, Windows or Linux | Play, Pause, volume, buffering, error recovery, keyboard, live status |
| Microsoft Edge | Desktop, Windows | Same as Chrome; verify Media Session absence/presence does not affect playback |
| Firefox | Desktop, Windows or Linux | Play/Pause, volume, stream MIME handling, reconnect, keyboard |
| Chrome | Android phone | Touch target, portrait/landscape layout, lock-screen controls when supported, background/resume |
| Safari | iPhone / iPad | User-gesture playback, volume behavior allowed by OS, background/resume, VoiceOver |
| Safari | macOS | Playback, keyboard, VoiceOver, resize and buffering/error states |

Record exact browser and OS versions. A browser that does not support Media Session must still play through the on-page controls. Mobile operating systems may own or restrict hardware volume; the website slider must still control the HTML audio element where the browser exposes the media element volume property.

## Viewport and accessibility checks

At minimum, test 360×800, 390×844, 768×1024, 1024×768 and 1440×900:

- No horizontal scrolling or clipped player controls.
- RF983 identity and player remain visible and legible.
- Tab reaches the Play/Pause button and volume slider in a sensible order.
- Space/Enter activates the native button; arrow keys adjust the native range control.
- Focus indicator remains visible.
- Screen reader announces player connection, pause, buffering, offline and retry-exhausted messages.
- Reduced-motion preference suppresses nonessential animation.
- High-contrast / forced-colors mode retains visible controls and focus.
- At 200% zoom, controls remain operable without overlap.

## Playback scenarios

For every browser/device combination where playback is supported:

1. Load the page and confirm audio does not start before a user gesture.
2. Confirm exactly one Play/Pause control and one volume slider are present.
3. Press Play once; verify one continuous stream begins.
4. Change volume and confirm it changes the same stream; set volume to zero and restore it.
5. Press Pause during playback; confirm audio stops and pending retries are cancelled.
6. With operator-approved test conditions, interrupt network access and confirm the offline/reconnecting state is understandable.
7. Restore connectivity and confirm recovery follows the bounded retry policy.
8. Test an unavailable or rejected stream response and confirm a clear failure/retry state rather than a false ON AIR claim.
9. Confirm public ON AIR is shown only when the API reports fresh playout and independent healthy listener verification.

Do not interrupt or alter production broadcast infrastructure merely to run a browser test. Use a separately approved test window and the same verified public route.

## Result record

For each run record:

- Date/time and tester.
- Browser name/version and OS/device.
- Viewport and zoom.
- Stream/configuration release SHA (never include credentials).
- Play/Pause, volume, keyboard, screen reader and reconnect results.
- Screenshot of layout and any failure, with personal data excluded.
- Pass/fail, issue link and retest result.

## Release boundary

A passing Node test or static website workflow proves only the tested code contracts. It does not prove DNS, TLS, public stream reachability, decoded audio continuity, listener capacity, API availability or production deployment. Those need live evidence from the RF983-controlled host and final operator acceptance.
