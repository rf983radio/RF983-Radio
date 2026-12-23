(() => {
  "use strict";

  const ALLOWED = new Set([
    "status", "title", "kind", "item_id", "updated_at", "stale",
    "listener_status", "listener_verified", "listener_checked_at"
  ]);
  const LISTENER_STATES = new Set([
    "healthy", "starting", "degraded", "offline", "recovering",
    "stopped", "stale", "unknown"
  ]);

  function nullableString(value) {
    return value === null || typeof value === "string";
  }

  function validTimestamp(value) {
    if (value === null) return true;
    if (typeof value !== "string" ||
        !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:Z|[+-]\\d{2}:\\d{2})$/.test(value)) {
      return false;
    }
    return Number.isFinite(Date.parse(value));
  }

  function validate(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return { ok: false, data: null };
    }
    const keys = Object.keys(payload);
    if (keys.some(key => !ALLOWED.has(key))) return { ok: false, data: null };

    for (const key of ["status", "stale", "listener_status", "listener_verified"]) {
      if (!Object.prototype.hasOwnProperty.call(payload, key)) {
        return { ok: false, data: null };
      }
    }
    if (typeof payload.status !== "string" ||
        typeof payload.stale !== "boolean" ||
        typeof payload.listener_status !== "string" ||
        !LISTENER_STATES.has(payload.listener_status) ||
        typeof payload.listener_verified !== "boolean") {
      return { ok: false, data: null };
    }
    for (const key of ["title", "kind", "item_id"]) {
      if (Object.prototype.hasOwnProperty.call(payload, key) && !nullableString(payload[key])) {
        return { ok: false, data: null };
      }
    }
    for (const key of ["updated_at", "listener_checked_at"]) {
      if (Object.prototype.hasOwnProperty.call(payload, key) && !validTimestamp(payload[key])) {
        return { ok: false, data: null };
      }
    }
    if (payload.listener_verified !== (payload.listener_status === "healthy")) {
      return { ok: false, data: null };
    }
    return { ok: true, data: payload };
  }

  window.RF983PublicStatusValidation = Object.freeze({ validate });
})();
