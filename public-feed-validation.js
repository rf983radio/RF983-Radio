"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983PublicFeedValidation = api;
})(typeof globalThis === "object" ? globalThis : this, function buildPublicFeedValidation() {
  const ITEM_FIELDS = new Set(["id", "kind", "title", "start_at", "end_at", "timezone", "language"]);
  const RANGE_FIELDS = new Set(["from", "to"]);
  const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;

  function timestamp(value) {
    if (typeof value !== "string" || !ISO_WITH_ZONE.test(value)) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function declaredOffset(value) {
    if (value.endsWith("Z")) return 0;
    const match = /([+-])(\d{2}):(\d{2})$/.exec(value);
    if (!match) return null;
    const minutes = Number(match[2]) * 60 + Number(match[3]);
    if (Number(match[2]) > 23 || Number(match[3]) > 59) return null;
    return match[1] === "-" ? -minutes : minutes;
  }

  function zoneOffset(dateMs, zone) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date(dateMs));
    const values = Object.create(null);
    for (const part of parts) {
      if (part.type !== "literal") values[part.type] = Number(part.value);
    }
    const localAsUtc = Date.UTC(
      values.year, values.month - 1, values.day,
      values.hour, values.minute, values.second
    );
    return (localAsUtc - Math.floor(dateMs / 1000) * 1000) / 60000;
  }

  function validZone(value) {
    if (typeof value !== "string" || !value.trim() || value.length > 64) return false;
    try {
      new Intl.DateTimeFormat("en", { timeZone: value }).format(0);
      return true;
    } catch {
      return false;
    }
  }

  const NEWS_ZONE = "Asia/Kolkata";
  const NEWS_OFFSET_MS = 330 * 60 * 1000;
  const NEWS_DURATION_MS = 10 * 60 * 1000;
  const HALF_HOUR_MS = 30 * 60 * 1000;

  function expectedNewsSlots(rangeStart, rangeEnd) {
    const localStart = rangeStart + NEWS_OFFSET_MS;
    const floorMinute = Math.floor(localStart / 60000) * 60000;
    const localDate = new Date(floorMinute);
    let cursor = floorMinute;
    const minute = localDate.getUTCMinutes();
    if (floorMinute < localStart || (minute !== 0 && minute !== 30)) {
      const hourStart = Math.floor(floorMinute / 3600000) * 3600000;
      cursor = hourStart + (minute < 30 ? 30 : 60) * 60000;
    }
    cursor -= NEWS_OFFSET_MS;
    const slots = new Set();
    while (cursor < rangeEnd) {
      slots.add(cursor);
      cursor += HALF_HOUR_MS;
    }
    return slots;
  }

  function stationClockParts(dateMs) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: NEWS_ZONE,
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).formatToParts(new Date(dateMs));
    const values = Object.create(null);
    for (const part of parts) {
      if (part.type !== "literal") values[part.type] = Number(part.value);
    }
    return values;
  }

  function validate(payload, expectedKind) {
    if (expectedKind !== "programme" && expectedKind !== "news") {
      return { ok: false, items: [], reason: "unsupported feed kind" };
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
        Object.keys(payload).sort().join(",") !== "items,range") {
      return { ok: false, items: [], reason: "invalid feed envelope" };
    }
    if (!Array.isArray(payload.items) || payload.items.length > 500 ||
        !payload.range || typeof payload.range !== "object" || Array.isArray(payload.range) ||
        Object.keys(payload.range).some(key => !RANGE_FIELDS.has(key)) ||
        Object.keys(payload.range).length !== 2) {
      return { ok: false, items: [], reason: "invalid feed range or item collection" };
    }
    const rangeStart = timestamp(payload.range.from);
    const rangeEnd = timestamp(payload.range.to);
    if (rangeStart === null || rangeEnd === null || rangeEnd <= rangeStart) {
      return { ok: false, items: [], reason: "feed range timestamps are invalid" };
    }

    const seen = new Set();
    const observedNewsSlots = new Set();
    for (const item of payload.items) {
      if (!item || typeof item !== "object" || Array.isArray(item) ||
          Object.keys(item).some(key => !ITEM_FIELDS.has(key))) {
        return { ok: false, items: [], reason: "feed item contains an invalid field" };
      }
      const required = ["id", "kind", "title", "start_at", "end_at", "timezone"];
      if (!required.every(key => Object.prototype.hasOwnProperty.call(item, key)) ||
          typeof item.id !== "string" || !item.id.trim() || item.id.length > 128 ||
          item.kind !== expectedKind || typeof item.title !== "string" ||
          !item.title.trim() || item.title.length > 200) {
        return { ok: false, items: [], reason: "feed item metadata is invalid" };
      }
      if (expectedKind === "news") {
        if (item.language !== "ml") {
          return { ok: false, items: [], reason: "news feed contains a non-Malayalam item" };
        }
        if (item.timezone !== NEWS_ZONE) {
          return { ok: false, items: [], reason: "news feed must use the station timezone Asia/Kolkata" };
        }
      }
      if (expectedKind === "programme" && Object.prototype.hasOwnProperty.call(item, "language")) {
        return { ok: false, items: [], reason: "programme feed contains an unexpected language field" };
      }
      const start = timestamp(item.start_at);
      const end = timestamp(item.end_at);
      if (start === null || end === null || end <= start) {
        return { ok: false, items: [], reason: "feed item timestamps are invalid" };
      }
      if (end <= rangeStart || start >= rangeEnd) {
        return { ok: false, items: [], reason: "feed item does not overlap the requested window" };
      }
      if (!validZone(item.timezone)) {
        return { ok: false, items: [], reason: "feed item timezone is not a valid IANA zone" };
      }
      try {
        if (zoneOffset(start, item.timezone) !== declaredOffset(item.start_at) ||
            zoneOffset(end, item.timezone) !== declaredOffset(item.end_at)) {
          return { ok: false, items: [], reason: "feed timestamp offsets conflict with the IANA timezone" };
        }
      } catch {
        return { ok: false, items: [], reason: "feed item timezone could not be evaluated" };
      }
      const occurrence = item.id + "|" + start;
      if (seen.has(occurrence)) {
        return { ok: false, items: [], reason: "feed contains a duplicate scheduled occurrence" };
      }
      seen.add(occurrence);
      if (expectedKind === "news") {
        const clock = stationClockParts(start);
        if ((clock.minute !== 0 && clock.minute !== 30) ||
            clock.second !== 0 || start % 1000 !== 0) {
          return { ok: false, items: [], reason: "Malayalam news must start on a station-local half-hour boundary" };
        }
        if (end - start !== NEWS_DURATION_MS) {
          return { ok: false, items: [], reason: "Malayalam news bulletins must last exactly 600 seconds" };
        }
        if (observedNewsSlots.has(start)) {
          return { ok: false, items: [], reason: "news feed contains more than one bulletin for a half-hour slot" };
        }
        observedNewsSlots.add(start);
      }
    }
    if (expectedKind === "news") {
      const expected = expectedNewsSlots(rangeStart, rangeEnd);
      for (const slot of expected) {
        if (!observedNewsSlots.has(slot)) {
          return { ok: false, items: [], reason: "news feed is missing one or more expected half-hour bulletin slots" };
        }
      }
    }
    return { ok: true, items: payload.items.slice(), reason: "feed matches the public contract" };
  }

  function validatePair(programmes, news) {
    if (!Array.isArray(programmes) || !Array.isArray(news)) {
      return { ok: false, reason: "programme and news collections must both be arrays" };
    }
    const programmeIntervals = [];
    for (const item of programmes) {
      if (!item || typeof item !== "object") {
        return { ok: false, reason: "programme collection contains an invalid item" };
      }
      const start = timestamp(item.start_at), end = timestamp(item.end_at);
      if (start === null || end === null || end <= start) {
        return { ok: false, reason: "programme collection contains an invalid interval" };
      }
      programmeIntervals.push({ start, end });
    }
    for (const item of news) {
      if (!item || typeof item !== "object") {
        return { ok: false, reason: "news collection contains an invalid item" };
      }
      const start = timestamp(item.start_at), end = timestamp(item.end_at);
      if (start === null || end === null || end <= start) {
        return { ok: false, reason: "news collection contains an invalid interval" };
      }
      for (const programme of programmeIntervals) {
        if (programme.start < end && start < programme.end) {
          return { ok: false, reason: "a public programme overlaps a Malayalam news bulletin" };
        }
      }
    }
    return { ok: true, reason: "public programme and news intervals do not overlap" };
  }

  return { validate, validatePair };
});
