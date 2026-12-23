# RF983 RADIO — 26 December 2026 launch cutover

This runbook is the public-website cutover companion for the Broadcast-Engine
launch acceptance procedure. It is a controlled release checklist, not proof
that the station is ready to transmit. Complete every gate against the actual
RF983-controlled deployment. A missing prerequisite means HOLD.

## Non-negotiable deployment boundaries

- Serve the site from infrastructure controlled by RF983. Do not add a hosted
  website platform, third-party CDN, remote fonts, analytics or external player.
- Keep one public station, one listener mount and one public player.
- Playback remains visitor-initiated. Do not enable autoplay or looping.
- Do not start the broadcast service or recurring introduction playback as part
  of website deployment.
- Never put Icecast source credentials, operator tokens, private API routes or
  host secrets in this repository or browser configuration.
- The offline shell is not a live radio service and must never imply that the
  stream, status, schedule or news is available offline.

## Gate A — endpoint and host facts

Before editing `config.js`, obtain and independently verify all of the
following from the actual deployment:

1. The RF983-controlled public HTTPS website origin and DNS/TLS ownership.
2. The public HTTPS listener URL using the canonical `/stream` mount.
3. The public API origin serving the unauthenticated, read-only public routes.
4. The matching protected host environment values:
   `RF983_PUBLIC_WEBSITE_URL`, `RF983_PUBLIC_STREAM_URL` and
   `RF983_PUBLIC_API_BASE_URL`.
5. A continuously available host with monitored power, network, storage and
   recovery. A personal computer that may be switched off is not a 24/7 host.

Do not invent endpoint values or substitute example domains. The checked-in
`config.js` intentionally leaves `streamUrl` and `apiBaseUrl` empty until
real endpoints exist. Keep them empty while Gate A is incomplete.

## Gate B — configure and audit

After Gate A passes, set only the two public values in `config.js`:

- `streamUrl`: exact public listener URL, HTTPS, canonical `/stream` path.
- `apiBaseUrl`: exact public API origin, HTTPS, no path or trailing slash.

The stream URL must exactly match `RF983_PUBLIC_STREAM_URL`; the API origin
must exactly match `RF983_PUBLIC_API_BASE_URL`. Never place a token in either
value. Run the website contract checks and the Broadcast-Engine deployed-site
audit after deployment. Check the browser network panel for same-origin/local
assets and the expected public API calls only.

## Gate C — listener experience rehearsal

On current desktop and mobile browsers, verify:

- Initial page load does not start audio.
- Play creates one listener connection; Pause stops it; a later Play resumes
  through the same player.
- Muting/volume changes do not alter server-side stream configuration.
- Buffering, stalled, offline, blocked-autoplay and unavailable states are
  understandable and keyboard/screen-reader accessible.
- Reconnection is bounded; repeated failures eventually require a deliberate
  visitor retry.
- The station is shown as ON AIR only when the public API reports active
  playout and fresh independent listener verification.
- STREAM UNVERIFIED, off-air and API-unavailable states remain distinct.
- Programme times use Asia/Kolkata; news items are Malayalam-only.
- Offline/PWA tests never claim that live audio or live metadata is cached.

Record browser, OS, test time, result and any defect in the private release
evidence directory. Do not record listener identities or private stream URLs
in public issues.

## Gate D — production acceptance

Run the ordered `ops/launch_acceptance.py` procedure in Broadcast-Engine on
the actual target host after the public website and API are deployed. It must
pass static website integrity, live HTTPS website reachability, public API
schema, public schedule/news contracts, synchronized host clock, rights,
media integrity, backup/recovery, watchdog, decoded audio and continuous
public-listener checks. Then run `ops/launch_day_gate.py` against that fresh
report immediately before the release decision.

CI success is necessary but not sufficient. A point-in-time GO is not a 24/7
uptime guarantee and does not replace human review of rights, editorial
content, host ownership or operational staffing.

## Cutover and rollback

1. Freeze content/configuration changes and record the exact main commit SHA.
2. Confirm the release candidate is reviewed and all required CI checks pass.
3. Deploy the static website to the RF983-controlled document root using the
   documented self-hosted procedure. Do not start or restart the radio service
   as a side effect of website deployment.
4. Verify TLS, canonical routes, cache headers and the actual deployed files.
5. Run Gates B–D and retain their private evidence.
6. If any check fails, stop cutover. Restore the last known-good website
   revision and its matching configuration, purge only the affected static
   asset cache if required, and re-run the website audit. Do not mask a failed
   API/listener/rights gate with cached status or manually edited evidence.
7. Keep the station off air until the separate broadcast host, rights, content
   and human acceptance gates are all approved.

## Current known blockers

The repository currently contains blank public stream and API configuration.
That is deliberate and safe; it is not evidence of a working public listener.
The launch cannot be certified until the real host, domain, TLS, public stream,
API, cleared content and independent listener tests exist and pass. Do not
replace these unknowns with guessed values to meet the date.
