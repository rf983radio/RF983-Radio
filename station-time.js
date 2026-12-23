"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983StationTime = api;
})(typeof globalThis === "object" ? globalThis : this, function buildStationTime() {
  "use strict";
  const TIME_ZONE = "Asia/Kolkata";
  function localeFor(language) {
    return language === "ml" ? "ml-IN" : "en-IN";
  }
  function parse(value) {
    if (typeof value !== "string" || !value.trim()) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  function formatScheduleTime(value, language) {
    const date = parse(value);
    if (!date) return "";
    return new Intl.DateTimeFormat(localeFor(language), {
      timeZone: TIME_ZONE,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(date) + " IST";
  }
  function formatStatusTime(value, language) {
    const date = parse(value);
    if (!date) return "";
    return new Intl.DateTimeFormat(localeFor(language), {
      timeZone: TIME_ZONE,
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(date) + " IST";
  }
  return Object.freeze({ formatScheduleTime, formatStatusTime, TIME_ZONE });
});
