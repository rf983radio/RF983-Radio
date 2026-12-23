"use strict";
(function attach(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.RF983PublicFeedView = api;
})(typeof globalThis === "object" ? globalThis : this, function buildPublicFeedView() {
  function create(doc) {
    if (!doc || typeof doc.createElement !== "function") throw new TypeError("a document is required");
    function translatedMessage(target, className, key, translate, role) {
      const node = doc.createElement("p");
      node.className = className;
      node.setAttribute("data-i18n", key);
      if (role) node.setAttribute("role", role);
      node.textContent = translate(key);
      target.replaceChildren(node);
    }
    function loading(target, key, translate) {
      target.setAttribute("aria-busy", "true");
      target.classList.add("is-loading");
      translatedMessage(target, "feed-loading", key, translate, "status");
    }
    function render(target, items, options) {
      const kind = options.kind === "news" ? "news" : "schedule";
      const translate = options.translate;
      target.setAttribute("aria-busy", "false");
      target.classList.remove("is-loading");
      target.replaceChildren();
      if (!Array.isArray(items) || items.length === 0) {
        translatedMessage(target, "feed-empty", options.emptyKey, translate);
      } else {
        items.slice(0, 40).forEach(item => {
          const card = doc.createElement("article");
          card.className = "public-item";
          const time = doc.createElement("time");
          time.className = "public-time";
          time.dateTime = item.start_at;
          time.textContent = options.formatTime(item.start_at);
          const label = doc.createElement("span");
          label.className = "public-kind";
          const labelKey = kind === "news" ? "feed_label_news" : "feed_label_schedule";
          label.setAttribute("data-i18n", labelKey);
          label.textContent = translate(labelKey);
          const heading = doc.createElement("h3");
          if (kind === "news") heading.lang = "ml";
          heading.textContent = typeof item.title === "string" ? item.title.slice(0, 200) : "Untitled item";
          card.append(time, label, heading);
          target.appendChild(card);
        });
      }
      if (options.stale) {
        const note = doc.createElement("p");
        note.className = "feed-stale";
        note.setAttribute("role", "status");
        note.setAttribute("data-i18n", options.staleKey || "feed_stale");
        note.textContent = translate(options.staleKey || "feed_stale");
        target.appendChild(note);
      }
    }
    return Object.freeze({ loading, render });
  }
  return Object.freeze({ create });
});
