(() => {
  "use strict";

  const config = window.RF983_CONFIG || {};
  const i18n = window.RF983I18n.create(document);
  window.RF983I18nController = i18n;
  i18n.apply();
  const languageToggle = document.getElementById("language-toggle");
  function setLocalizedText(node, key) {
    node.setAttribute("data-i18n", key);
    node.textContent = i18n.t(key);
  }
  const audio = document.getElementById("radio-audio");
  const play = document.getElementById("play-button");
  const playLabel = document.getElementById("play-label");
  const message = document.getElementById("player-message");
  const title = document.getElementById("track-title");
  const detail = document.getElementById("track-detail");
  const stationState = document.getElementById("station-state");
  const onAir = document.getElementById("on-air-indicator");
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  const volume = document.getElementById("radio-volume");
  const volumeValue = document.getElementById("radio-volume-value");
  audio.volume = 0.8;
  volume.addEventListener("input", () => {
    const level = Math.max(0, Math.min(100, Number(volume.value) || 0));
    audio.volume = level / 100;
    volumeValue.value = level + "%";
    volumeValue.textContent = level + "%";
  });
  languageToggle.addEventListener("click", () => {
    i18n.toggle();
    // Reformat retained feed timestamps immediately when the interface language changes.
    const schedule = publicFeedCache.read("/api/public/schedule");
    const news = publicFeedCache.read("/api/public/news");
    if (schedule) renderPublicItems(document.getElementById("programme-list"), schedule.items,
      "feed_empty_schedule", "schedule", publicFeedStale.schedule);
    if (news) renderPublicItems(document.getElementById("news-list"), news.items,
      "feed_empty_news", "news", publicFeedStale.news);
  });

  document.getElementById("year").textContent = new Date().getFullYear();

  const streamUrl = typeof config.streamUrl === "string" ? config.streamUrl.trim() : "";
  const apiBaseUrl = typeof config.apiBaseUrl === "string" ? config.apiBaseUrl.trim().replace(/\/$/, "") : "";
  const pollMs = Number.isFinite(Number(config.statusPollMs))
    ? Math.min(60000, Math.max(5000, Number(config.statusPollMs))) : 15000;
  const publicFeedCache = window.RF983PublicFeedCache.create();
  const publicFeedStale = { schedule: false, news: false };
  const publicFeedFresh = { schedule: false, news: false };
  const stationTimeFormatter = window.RF983StationTime;
  const publicFeedValidation = window.RF983PublicFeedValidation;
  const publicFeedView = window.RF983PublicFeedView.create(document);

  const stationStateKeys = { "LIVE STATUS NOT CONNECTED":"status_not_connected", "STATUS CONFIGURATION INVALID":"status_invalid", "ON AIR":"status_on_air", "STREAM UNVERIFIED":"status_unverified", "CURRENTLY OFF AIR":"status_off_air", "LIVE STATUS UNAVAILABLE":"status_unavailable" };
  function setStationState(value, online = false) {
    setLocalizedText(stationState, stationStateKeys[value] || "station_unknown");
    onAir.classList.toggle("is-live", online);
    onAir.classList.toggle("is-offline", !online);
  }

  const playerMessageKeys = {"Your device is offline. RF983 will try again when the connection returns.":"state_offline_message","Automatic reconnection paused after repeated attempts. Press play to try again.":"state_retry_exhausted_message","Your browser needs another play-button press before audio can resume.":"state_blocked_message","Playback failed. RF983 is trying to reconnect…":"state_playback_error_message","Connecting to the RF983 public audio stream…":"state_connecting_message","Playback paused. Press play whenever you're ready.":"state_paused_message","Connected to the RF983 public audio stream.":"state_connected_message","The stream is buffering. We'll reconnect if data does not return.":"state_buffering_message","The stream has stalled. Preparing to reconnect…":"state_stalled_message","Network restored. Reconnecting to RF983…":"state_restored_message"};
  let mediaSession = null;
  const playerController = window.RF983Player.create({
    audio,
    onState(state) {
      if (state === "connecting") setLocalizedText(playLabel, "player_connecting");
      if (state === "reconnecting") setLocalizedText(playLabel, "player_reconnecting");
      if (state === "buffering") setLocalizedText(playLabel, "player_buffering");
      if (state === "offline") setLocalizedText(playLabel, "player_waiting_network");
      if (state === "unavailable") setLocalizedText(playLabel, "player_retry_paused");
      if (state === "paused") setLocalizedText(playLabel, "player_paused");
      if (state === "blocked") setLocalizedText(playLabel, "player_resume");
      if (mediaSession) mediaSession.update(title.textContent, state === "connected" ? "playing" : state === "paused" ? "paused" : "none");
    },
    onMessage(text) {
      const key = playerMessageKeys[text];
      if (key) setLocalizedText(message, key);
      else { message.removeAttribute("data-i18n"); message.textContent = text; }
    }
  });

  if (window.RF983MediaSession) {
    mediaSession = window.RF983MediaSession.create({
      onPlay() { if (audio.paused) void playerController.play(); },
      onPause() { playerController.pause(); }
    });
  }

  const endpointValidation = window.RF983EndpointValidation;
  const endpointsShareOrigin = (streamValue, apiValue) => {
    // Allow either endpoint to be configured independently during preparation,
    // but once both are present they must use the same HTTPS origin.
    if (!streamValue || !apiValue) return true;
    return Boolean(endpointValidation &&
      endpointValidation.endpointsShareOrigin(streamValue, apiValue));
  };
  const validStreamUrl = value => Boolean(endpointValidation &&
    endpointValidation.isPublicStreamUrl(value) && endpointsShareOrigin(value, apiBaseUrl));
  const validApiBaseUrl = value => Boolean(endpointValidation &&
    endpointValidation.isPublicApiBaseUrl(value) && endpointsShareOrigin(streamUrl, value));

  if (streamUrl && validStreamUrl(streamUrl)) {
    audio.src = streamUrl;
    play.disabled = false;
    setLocalizedText(playLabel, "player_listen_live");
    setLocalizedText(message, "message_stream_ready");
  } else {
    play.disabled = true;
    setLocalizedText(playLabel, "player_not_configured");
    setLocalizedText(message, "message_stream_missing");
  }

  function requestController(externalSignal) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) controller.abort();
      else externalSignal.addEventListener("abort", abort, { once: true });
    }
    return {
      controller,
      cleanup() {
        if (externalSignal) externalSignal.removeEventListener("abort", abort);
      }
    };
  }


  async function refreshPublicStatus(signal) {
    if (!apiBaseUrl) {
      setStationState("LIVE STATUS NOT CONNECTED");
      return;
    }
    if (!validApiBaseUrl(apiBaseUrl)) {
      setStationState("STATUS CONFIGURATION INVALID");
      return;
    }

    const request = requestController(signal);
    const controller = request.controller;
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(apiBaseUrl + "/api/live", {
        method: "GET",
        headers: { "Accept": "application/json" },
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal
      });
      if (!response.ok) throw new Error("status request failed");
      const contentType = response.headers.get("Content-Type") || "";
      if (contentType.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        throw new Error("status response is not JSON");
      }
      const payload = await response.json();
      const statusValidation = window.RF983PublicStatusValidation;
      if (!statusValidation || typeof statusValidation.validate !== "function") {
        throw new Error("public status validator is unavailable");
      }
      const checked = statusValidation.validate(payload);
      if (!checked.ok) throw new Error("public status response does not match its contract");
      const data = checked.data;
      if (typeof statusValidation.isFresh !== "function" || !statusValidation.isFresh(data)) {
        throw new Error("public status or independent listener evidence is stale");
      }

      const playoutActive = data.status === "playing" && data.stale !== true;
      const listenerVerified = data.listener_verified === true && data.listener_status === "healthy";
      if (playoutActive && listenerVerified) {
        setStationState("ON AIR", true);
        if (typeof data.title === "string" && data.title.trim()) {
          title.textContent = data.title.trim().slice(0, 200);
          setLocalizedText(detail, data.kind === "news" ? "detail_news" :
            data.kind === "music" ? "detail_music" : "detail_now_playing");
          if (data.kind === "news") title.lang = "ml"; else title.removeAttribute("lang");
        } else {
          title.textContent = "RF983 Radio is on air.";
          setLocalizedText(detail, "detail_listener_verified");
        }
      } else if (playoutActive) {
        setStationState("STREAM UNVERIFIED");
        title.textContent = typeof data.title === "string" && data.title.trim()
          ? data.title.trim().slice(0, 200) : "Local playout is active.";
        if (data.kind === "news") title.lang = "ml"; else title.removeAttribute("lang");
        setLocalizedText(detail, "detail_playout_active");
      } else {
        setStationState("CURRENTLY OFF AIR");
        title.textContent = "RF983 Radio is preparing its next sound.";
        title.removeAttribute("lang");
        setLocalizedText(detail, "detail_off_air_sub");
      }
      if (mediaSession) mediaSession.update(title.textContent, audio.paused ? "none" : "playing");
      const updated = stationTimeFormatter.formatStatusTime(data.updated_at, i18n.language);
      if (updated) detail.textContent += " " + i18n.t("detail_status_updated") + " " + updated + ".";
    } catch {
      setStationState("LIVE STATUS UNAVAILABLE");
      setLocalizedText(detail, "detail_status_error");
    } finally {
      window.clearTimeout(timeout);
      request.cleanup();
    }
  }

  play.addEventListener("click", () => {
    if (!streamUrl || !validStreamUrl(streamUrl)) return;
    // The browser's audio.play() promise may remain pending while a live
    // stream connects. Keep the sole control enabled so the listener can
    // cancel that pending intent immediately, even before "playing" fires.
    if (!playerController.wantsPlayback || playerController.retryExhausted) {
      void playerController.play();
    } else {
      playerController.pause();
    }
  });

  audio.addEventListener("playing", () => {
    playerController.onPlaying();
    play.disabled = false;
    play.querySelector("span").textContent = "Ⅱ";
    play.setAttribute("data-i18n-aria", "player_pause_aria");
    play.setAttribute("aria-label", i18n.t("player_pause_aria"));
    setLocalizedText(playLabel, "player_connected_label");
    setLocalizedText(message, "message_connected");
  });
  audio.addEventListener("pause", () => {
    play.disabled = false;
    play.querySelector("span").textContent = "▶";
    play.setAttribute("data-i18n-aria", "player_play_aria");
    play.setAttribute("aria-label", i18n.t("player_play_aria"));
    if (streamUrl && !playerController.wantsPlayback) {
      setLocalizedText(playLabel, "player_paused");
      setLocalizedText(message, "message_pause");
    }
  });
  audio.addEventListener("waiting", () => playerController.onWaiting());
  audio.addEventListener("stalled", () => playerController.onStalled());
  audio.addEventListener("error", () => {
    playerController.onError();
    play.disabled = false;
    play.querySelector("span").textContent = "▶";
    play.setAttribute("data-i18n-aria", "player_play_aria");
    play.setAttribute("aria-label", i18n.t("player_play_aria"));
  });
  window.addEventListener("offline", () => playerController.onOffline());
  window.addEventListener("online", () => playerController.onOnline());


  function stationWindow() {
    const start = new Date();
    const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
    return "from=" + encodeURIComponent(start.toISOString().replace("Z", "+00:00")) +
      "&to=" + encodeURIComponent(end.toISOString().replace("Z", "+00:00"));
  }

  function stationTime(value) {
    return stationTimeFormatter.formatScheduleTime(value, i18n.language) || "Time to be confirmed";
  }

  // Feed DOM uses safe createElement/textContent in public-feed-view.js.
  function renderPublicItems(target, items, emptyKey, kind, stale = false) {
    if (kind === "schedule" || kind === "news") publicFeedStale[kind] = Boolean(stale);
    publicFeedView.render(target, items, {
      kind, emptyKey, stale, staleKey: "feed_stale",
      translate: key => i18n.t(key),
      formatTime: stationTime
    });
  }

  async function loadPublicCollection(endpoint, targetId, emptyMessage, kind, signal) {
    const target = document.getElementById(targetId);
    if (!apiBaseUrl || !validApiBaseUrl(apiBaseUrl)) {
      publicFeedFresh[kind === "news" ? "news" : "schedule"] = false;
      renderPublicItems(target, [], kind === "news" ? "feed_not_configured_news" : "feed_not_configured_schedule", kind);
      return;
    }
    const previous = publicFeedCache.read(endpoint);
    if (previous) target.setAttribute("aria-busy", "true");
    else publicFeedView.loading(target, kind === "news" ? "feed_loading_news" : "feed_loading_schedule", key => i18n.t(key));
    const request = requestController(signal);
    const controller = request.controller;
    const timeout = window.setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(apiBaseUrl + endpoint + "?" + stationWindow(), {
        method: "GET",
        headers: { "Accept": "application/json" },
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal
      });
      if (!response.ok) throw new Error("public feed request failed");
      const contentType = response.headers.get("Content-Type") || "";
      if (contentType.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
        throw new Error("public feed response is not JSON");
      }
      const payload = await response.json();
      if (!publicFeedValidation || typeof publicFeedValidation.validate !== "function") {
        throw new Error("public feed validator is unavailable");
      }
      const checked = publicFeedValidation.validate(payload, kind === "news" ? "news" : "programme");
      if (!checked.ok) throw new Error("public feed does not match its contract");
      publicFeedCache.remember(endpoint, checked.items);
      publicFeedFresh[kind === "news" ? "news" : "schedule"] = true;
      renderPublicItems(target, checked.items, emptyMessage, kind);
    } catch {
      publicFeedFresh[kind === "news" ? "news" : "schedule"] = false;
      const cached = publicFeedCache.read(endpoint);
      renderPublicItems(target, cached ? cached.items : [], cached ? emptyMessage :
        (kind === "news" ? "feed_unavailable_news" : "feed_unavailable_schedule"), kind, Boolean(cached));
    } finally {
      window.clearTimeout(timeout);
      request.cleanup();
    }
  }

  async function refreshPublicCollections(signal) {
    await Promise.all([
      loadPublicCollection("/api/public/schedule", "programme-list",
        "feed_empty_schedule", "schedule", signal),
      loadPublicCollection("/api/public/news", "news-list",
        "feed_empty_news", "news", signal)
    ]);
    if (!publicFeedFresh.schedule || !publicFeedFresh.news ||
        !publicFeedValidation || typeof publicFeedValidation.validatePair !== "function") return;
    const schedule = publicFeedCache.read("/api/public/schedule");
    const news = publicFeedCache.read("/api/public/news");
    if (!schedule || !news) return;
    const consistency = publicFeedValidation.validatePair(schedule.items, news.items);
    if (consistency.ok) return;
    publicFeedFresh.schedule = false;
    publicFeedFresh.news = false;
    publicFeedCache.clear("/api/public/schedule");
    publicFeedCache.clear("/api/public/news");
    renderPublicItems(document.getElementById("programme-list"), [],
      "feed_unavailable_schedule", "schedule");
    renderPublicItems(document.getElementById("news-list"), [],
      "feed_unavailable_news", "news");
  }

  function closeNavigation(returnFocus = false) {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-label", i18n.t("menu_open_aria"));
    menu.setAttribute("data-i18n-aria", "menu_open_aria");
    if (returnFocus) menu.focus();
  }
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", i18n.t(open ? "menu_close_aria" : "menu_open_aria"));
    menu.setAttribute("data-i18n-aria", open ? "menu_close_aria" : "menu_open_aria");
    if (open && window.matchMedia("(max-width: 680px)").matches) {
      const firstLink = nav.querySelector("a");
      if (firstLink) firstLink.focus();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("open")) closeNavigation(true);
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    closeNavigation();
  }));

  if (apiBaseUrl) {
    const statusPoller = window.RF983PublicPoller.create({
      intervalMs: pollMs,
      task: refreshPublicStatus
    });
    const contentPoller = window.RF983PublicPoller.create({
      intervalMs: Number.isFinite(Number(config.contentPollMs))
        ? Math.min(900000, Math.max(60000, Number(config.contentPollMs))) : 300000,
      task: refreshPublicCollections
    });
    statusPoller.start();
    contentPoller.start();
    window.addEventListener("pagehide", () => {
      statusPoller.stop();
      contentPoller.stop();
    });
    window.addEventListener("pageshow", () => {
      statusPoller.start();
      contentPoller.start();
    });
  } else {
    setStationState("LIVE STATUS NOT CONNECTED");
  }
  // Install support is progressive: browsers without an install prompt keep
  // the control hidden. iOS users can use the browser's Share > Add to Home
  // Screen action.
  const installButton = document.getElementById("install-app");
  let installPrompt = null;
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  installButton.addEventListener("click", async () => {
    if (!installPrompt) return;
    installButton.disabled = true;
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice && choice.outcome === "accepted") {
        message.textContent = "RF983 Radio is being installed on this device.";
      }
    } catch {
      message.textContent = "The browser could not start installation. Use the browser menu to install RF983 Radio.";
    } finally {
      installPrompt = null;
      installButton.hidden = true;
      installButton.disabled = false;
    }
  });
  window.addEventListener("appinstalled", () => {
    installButton.hidden = true;
    message.textContent = "RF983 Radio has been installed on this device.";
  });

  // Cache only the static website shell. Never cache API responses or audio.
  if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {
        // Progressive enhancement: the website and player still work without it.
      });
    });
  }
})();
