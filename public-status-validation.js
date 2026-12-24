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
    if (typeof value !== "string") return false;
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
    if (!match) return false;
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    const hour = Number(match[4]), minute = Number(match[5]), second = Number(match[6]);
    if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59) return false;
    const calendar = new Date(0);
    calendar.setUTCFullYear(year, month - 1, day);
    calendar.setUTCHours(hour, minute, second, 0);
    if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day || !Number.isFinite(Date.parse(value))) return false;
    if (match[8] && (Number(match[9]) > 23 || Number(match[10]) > 59)) return false;
    return true;
  }

  function validate(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return { ok: false, data: null };
    }
    const keys = Object.keys(payload);
    if (keys.some(key => !ALLOWED.has(key))) return { ok: false, data: null };

    for (const key of ["status", "updated_at", "stale", "listener_status", "listener_verified", "listener_checked_at"]) {
      if (!Object.prototype.hasOwnProperty.call(payload, key)) {
        return { ok: false, data: null };
      }
    }
    if (typeof payload.status !== "string" || !payload.status.trim() ||
        typeof payload.stale !== "boolean" ||
        typeof payload.listener_status !== "string" ||
        !LISTENER_STATES.has(payload.listener_status) ||
        typeof payload.listener_verified !== "boolean") {
      return { ok: false, data: null };
    }
    for (const key of ["title", "kind"]) {
      if (Object.prototype.hasOwnProperty.call(payload, key) && !nullableString(payload[key])) {
        return { ok: false, data: null };
      }
    }
    if (Object.prototype.hasOwnProperty.call(payload, "item_id") &&
        payload.item_id !== null && typeof payload.item_id !== "string" &&
        !(typeof payload.item_id === "number" && Number.isSafeInteger(payload.item_id))) {
      return { ok: false, data: null };
    }
    for (const key of ["updated_at", "listener_checked_at"]) {
      if (!validTimestamp(payload[key])) {
        return { ok: false, data: null };
      }
    }
    if (payload.listener_verified !== (payload.listener_status === "healthy")) {
      return { ok: false, data: null };
    }
    return { ok: true, data: payload };
  }

  function isFresh(payload, options = {}) {
    if (!payload || typeof payload !== "object") return false;
    const now = Number.isFinite(options.nowMs) ? options.nowMs : Date.now();
    const statusMaxAgeMs = Number.isFinite(options.statusMaxAgeMs)
      ? Math.max(0, options.statusMaxAgeMs) : 45000;
    const listenerMaxAgeMs = Number.isFinite(options.listenerMaxAgeMs)
      ? Math.max(0, options.listenerMaxAgeMs) : 60000;
    const futureSkewMs = Number.isFinite(options.futureSkewMs)
      ? Math.max(0, options.futureSkewMs) : 30000;
    const statusAt = typeof payload.updated_at === "string" ? Date.parse(payload.updated_at) : NaN;
    const listenerAt = typeof payload.listener_checked_at === "string"
      ? Date.parse(payload.listener_checked_at) : NaN;
    if (!Number.isFinite(statusAt) || !Number.isFinite(listenerAt)) return false;
    return statusAt <= now + futureSkewMs &&
      listenerAt <= now + futureSkewMs &&
      now - statusAt <= statusMaxAgeMs &&
      now - listenerAt <= listenerMaxAgeMs;
  }

  window.RF983PublicStatusValidation = Object.freeze({ validate, isFresh });
})();
