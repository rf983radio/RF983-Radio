# RF983 RADIO — self-hosted public website

## Deployment target

Serve the static website directly from an RF983-controlled Linux host. The
site is plain HTML, CSS and JavaScript and does not require a hosted website
builder, static hosting platform, CDN, tunnel, analytics provider or external
font/script service.

The website should share one public origin with the Broadcast Engine API and
listener mount. This keeps browser requests same-origin and avoids a separate
CORS service.

## Build and copy

There is no build step or third-party package installation. From a verified
checkout of the reviewed release commit, copy the tracked website files to the
host's static document root:

```sh
sudo install -d -o root -g www-data -m 0755 /var/www/rf983
sudo cp -a index.html app.js config.js i18n.js public-endpoint-validation.js public-status-validation.js player-controller.js media-session.js listener-diagnostics.js offline-readiness.js public-poller.js public-feed-cache.js public-feed-validation.js public-feed-view.js station-time.js styles.css favicon.svg app-icon.svg manifest.webmanifest sw.js offline.html /var/www/rf983/
sudo chown -R root:www-data /var/www/rf983
sudo find /var/www/rf983 -type d -exec chmod 0755 {} \;
sudo find /var/www/rf983 -type f -exec chmod 0644 {} \;
```


Use a controlled source checkout or source archive on the host. Do not install
a hosted deployment agent or connect a third-party account. Verify the release
commit SHA before copying; do not deploy from an unreviewed working tree.

## Public endpoint configuration

Edit config.js on the host after the actual RF983 listener and API are ready:

```js
window.RF983_CONFIG = Object.freeze({
  streamUrl: "https://YOUR-OWN-HOST/stream",
  apiBaseUrl: "https://YOUR-OWN-HOST",
  statusPollMs: 15000,
  contentPollMs: 300000
});
```

Replace the placeholder with the exact RF983-controlled public origin.
The stream route must proxy to the private Icecast listener mount, and the
API routes must proxy to the local Broadcast Engine. Never place Icecast
source credentials, operator tokens or admin credentials in config.js.

Keep the default committed config.js empty. Put real public endpoints only
in the deployment copy on the host, or commit a reviewed non-secret public
configuration only after the endpoints are final.

## Reverse proxy and security

Use the Nginx example in the Broadcast-Engine repository:
ops/nginx-rf983.conf.example. It serves local website files, proxies only
the public read-only API and listener mount, and blocks the Operator Studio,
operator API and Icecast admin paths. Replace the example hostname and TLS
certificate paths. Validate with nginx -t and review firewall/TLS settings
on the actual host before enabling.

## Independence checks

- Browser developer tools show no request to Google Fonts, a CDN, analytics,
  a hosted player, a third-party API or a tunnel.
- The HTML, CSS, JavaScript, favicon and all images/assets are served locally.
- The stream and API URLs point directly to the RF983-controlled public host.
- The public site works with non-essential outbound service-provider traffic
  blocked, while the host can still reach the listener/API locally.
- The player still requires a user gesture and does not expose source secrets.
- Public ON AIR remains dependent on fresh independent decoded-listener proof.

Run the contract tests before deployment:

```sh
python tests/check_site.py
node --test tests/player-controller.test.cjs
node --check app.js
node --check config.js
node --check public-endpoint-validation.js
node --check public-status-validation.js
node --check sw.js
node --check tests/public-status-validation.test.cjs
node --check player-controller.js
node --check listener-diagnostics.js
node --check public-poller.js
node --check public-feed-cache.js
node --test tests/public-status-validation.test.cjs
node --test tests/public-poller.test.cjs tests/public-feed-cache.test.cjs tests/public-endpoint-validation.test.cjs tests/public-feed-view.test.cjs tests/station-time.test.cjs
```

## Runtime public endpoint validation

The browser independently validates public endpoint configuration before enabling
playback or making API requests. The stream must be an absolute HTTPS URL on
standard port 443 with a valid public DNS hostname and the exact `/stream`
path. The API base must be the HTTPS origin only. Credentials, query strings,
fragments, private IP literals, placeholders, malformed hostnames and alternate
ports are rejected. The validation module is local and is included in the
versioned offline shell; it introduces no external runtime dependency.

This is client-side configuration hygiene, not proof of DNS ownership, TLS
validity, endpoint reachability or decoded public audio. Those remain server-side
and production release checks.

## Limits

This guide does not provision a server, domain, public IP, TLS certificate,
firewall or stream. A browser-trusted HTTPS certificate and domain ownership
must be arranged through an already controlled path. Do not sign up for a
hosted website or CDN platform to deploy this site.


## Offline shell diagnostics

Deploy `offline-readiness.js` alongside the existing website assets and include
it in the service-worker shell cache. The browser panel verifies the installed
shell cache through a local service-worker message; it does not fetch or persist
stream audio or API data. Keep the offline boundary visible: only the website
shell and offline fallback are expected to work without a network connection.

The English/Malayalam interface module `i18n.js` is a local static asset. Include
it in the deployed directory and the versioned service-worker shell.


## Service-worker release safety

The versioned offline shell is installed as a candidate. A new worker must finish
precaching every required same-origin shell asset before it requests activation.
If any required asset cannot be cached, the worker deletes only that candidate
cache and fails installation; the currently active worker and its cache remain
available. Keep the service-worker contract tests in the release check. This
protects the last working offline website shell during an incomplete static
asset deployment; it does not provide offline audio or live API access.


## Listener browser acceptance

The dependency-free browser-facing contract suite is part of CI. Run
`node --test tests/listener-browser-compatibility.test.cjs` alongside the
player and site contract tests. Before public launch, follow
`docs/listener-browser-acceptance.md` on real desktop and mobile browsers
using only the verified RF983 public stream. Node tests do not certify browser
engine behavior, public reachability, decoded audio or deployment.
