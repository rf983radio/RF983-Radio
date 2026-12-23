(() => {
  "use strict";

  const RESERVED = new Set(["example", "invalid", "localhost", "test", "local", "internal", "your-domain", "your-host", "changeme"]);
  const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

  function parsePublicHttps(value, kind) {
    if (typeof value !== "string" || !value || value !== value.trim()) return null;
    let url;
    try {
      url = new URL(value);
    } catch {
      return null;
    }
    if (url.protocol !== "https:" || url.username || url.password ||
        url.search || url.hash || url.port) return null;

    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    const labels = host.split(".");
    if (labels.length < 2 || labels.some(label => !LABEL.test(label) || RESERVED.has(label)) ||
        /\.(?:local|internal|invalid|example|test|localhost)$/.test(host) ||
        /^\d+(?:\.\d+){3}$/.test(host)) return null;

    if (kind === "stream" && url.pathname !== "/stream") return null;
    if (kind === "api" && url.pathname !== "/") return null;
    return url;
  }

  function isPublicStreamUrl(value) {
    return Boolean(parsePublicHttps(value, "stream"));
  }

  function isPublicApiBaseUrl(value) {
    return Boolean(parsePublicHttps(value, "api"));
  }

  // The supported production topology is same-origin: Nginx serves the
  // website, /stream and /api routes from one RF983-controlled HTTPS origin.
  // Reject split origins rather than silently depending on an unapproved host.
  function endpointsShareOrigin(streamValue, apiValue) {
    const stream = parsePublicHttps(streamValue, "stream");
    const api = parsePublicHttps(apiValue, "api");
    return Boolean(stream && api && stream.origin === api.origin);
  }

  window.RF983EndpointValidation = Object.freeze({
    isPublicStreamUrl,
    isPublicApiBaseUrl,
    endpointsShareOrigin
  });
})();
