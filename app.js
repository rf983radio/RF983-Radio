(() => {
  "use strict";

  const config = window.RF983_CONFIG || {};\n  const i18n = window.RF983I18n.create(document);\n  i18n.apply();\n  const languageToggle = document.getElementById("language-toggle");
  const audio = document.getElementById("radio-audio");
  const play = document.getElementById("play-button");
  const playLabel = document.getElementById("play-label");
  const message = document.getElementById("player-message");
  const title = document.getElementById("track-title");
  const detail = document.getElementById("track-detail");
  const stationState = document.getElementById("station-state");
  const onAir = document.getElementById("on-air-indicator");
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");\n  const volume = document.getElementById("radio-volume");\n  const volumeValue = document.getElementById("radio-volume-value");\n  audio.volume = 0.8;\n  volume.addEventListener("input", () => {\n    const level = Math.max(0, Math.min(100, Number(volume.value) || 0));\n    audio.volume = level / 100;\n    volumeValue.value = level + "%";\n    volumeValue.textContent = level + "%";\n  });\n  languageToggle.addEventListener("click", () => i18n.toggle());

  document.getElementById("year").textContent = new Date().getFullYear();

  const streamUrl = typeof config.streamUrl === "string" ? config.streamUrl.trim() : "";
  const apiBaseUrl = typeof config.apiBaseUrl === "string" ? config.apiBaseUrl.trim().replace(/\/$/, "") : "";
  const pollMs = Number.isFinite(Number(config.statusPollMs))
    ? Math.min(60000, Math.max(5000, Number(config.statusPollMs))) : 15000;
  const publicFeedCache = window.RF983PublicFeedCache.create();

  function setStationState(value, online = false) {
    stationState.textContent = value;
    onAir.classList.toggle("is-live", online);
    onAir.classList.toggle("is-offline", !online);
  }

  let mediaSession = null;
  const playerController = window.RF983Player.create({
    audio,
    onState(state) {
      if (state === "connecting") playLabel.textContent = "CONNECTING";
      if (state === "reconnecting") playLabel.textContent = "RECONNECTING";
      if (state === "buffering") playLabel.textContent = "BUFFERING";
      if (state === "offline") playLabel.textContent = "WAITING FOR NETWORK";
      if (state === "unavailable") playLabel.textContent = "RETRY PAUSED";
      if (state === "paused") playLabel.textContent = "STREAM PAUSED";
      if (state === "blocked") playLabel.textContent = "PRESS PLAY TO RESUME";
      if (mediaSession) mediaSession.update(title.textContent, state === "connected" ? "playing" : state === "paused" ? "paused" : "none");
    },
    onMessage(text) {
      message.textContent = text;
    }
  });

  if (window.RF983MediaSession) {
    mediaSession = window.RF983MediaSession.create({
      onPlay() { if (audio.paused) void playerController.play(); },
      onPause() { playerController.pause(); }
    });
  }

  const endpointValidation = window.RF983EndpointValidation;
  const validStreamUrl = value => Boolean(endpointValidation && endpointValidation.isPublicStreamUrl(value));
  const validApiBaseUrl = value => Boolean(endpointValidation && endpointValidation.isPublicApiBaseUrl(value));

  if (streamUrl && validStreamUrl(streamUrl)) {
    audio.src = streamUrl;
    play.disabled = false;
    playLabel.textContent = "LISTEN LIVE";
    message.textContent = "The public stream is configured. Press play to listen.";
  } else {
    play.disabled = true;
    playLabel.textContent = "STREAM NOT CONFIGURED";
    message.textContent = "The public stream address has not been configured yet.";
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

  function formatUpdatedAt(value) {
    if (typeof value !== "string") return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return "Status updated " + new Intl.DateTimeFormat(undefined, {
      hour: "numeric", minute: "2-digit", timeZoneName: "short"
    }).format(date) + ".";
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
      const data = await response.json();
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("invalid status response");
      }

      const playoutActive = data.status === "playing" && data.stale !== true;
      const listenerVerified = data.listener_verified === true && data.listener_status === "healthy";
      if (playoutActive && listenerVerified) {
        setStationState("ON AIR", true);
        if (typeof data.title === "string" && data.title.trim()) {
          title.textContent = data.title.trim().slice(0, 200);
          detail.textContent = data.kind === "news" ? "Malayalam news" :
            data.kind === "music" ? "Music" : "Now playing on RF983 Radio";
        } else {
          title.textContent = "RF983 Radio is on air.";
          detail.textContent = "The public listener watchdog has confirmed decoded audio.";
        }
      } else if (playoutActive) {
        setStationState("STREAM UNVERIFIED");
        title.textContent = typeof data.title === "string" && data.title.trim()
          ? data.title.trim().slice(0, 200) : "Local playout is active.";
        detail.textContent = "The broadcast engine is playing, but independent public-listener audio verification is " +
          (typeof data.listener_status === "string" ? data.listener_status : "unknown") + ".";
      } else {
        setStationState("CURRENTLY OFF AIR");
        title.textContent = "RF983 Radio is preparing its next sound.";
        detail.textContent = "Now-playing details are hidden while the station is offline.";
      }
      if (mediaSession) mediaSession.update(title.textContent, audio.paused ? "none" : "playing");
      const updated = formatUpdatedAt(data.updated_at);
      if (updated) detail.textContent += " " + updated;
    } catch {
      setStationState("LIVE STATUS UNAVAILABLE");
      detail.textContent = "The public status service could not be reached. This does not necessarily mean the audio stream is down.";
    } finally {
      window.clearTimeout(timeout);
      request.cleanup();
    }
  }

  play.addEventListener("click", async () => {
    if (!streamUrl || !validStreamUrl(streamUrl)) return;
    if (audio.paused || playerController.retryExhausted) {
      play.disabled = true;
      await playerController.play();
      play.disabled = false;
    } else {
      playerController.pause();
    }
  });

  audio.addEventListener("playing", () => {
    playerController.onPlaying();
    play.disabled = false;
    play.querySelector("span").textContent = "Ⅱ";
    play.setAttribute("aria-label", "Pause RF983 Radio");
    playLabel.textContent = "YOU'RE LISTENING";
    message.textContent = "Connected to the RF983 public audio stream.";
  });
  audio.addEventListener("pause", () => {
    play.disabled = false;
    play.querySelector("span").textContent = "▶";
    play.setAttribute("aria-label", "Play RF983 Radio");
    if (streamUrl) {
      playLabel.textContent = "STREAM PAUSED";
      message.textContent = "Press play whenever you're ready.";
    }
  });
  audio.addEventListener("waiting", () => playerController.onWaiting());
  audio.addEventListener("stalled", () => playerController.onStalled());
  audio.addEventListener("error", () => {
    playerController.onError();
    play.disabled = false;
    play.querySelector("span").textContent = "▶";
    play.setAttribute("aria-label", "Play RF983 Radio");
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
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Time to be confirmed";
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata", weekday: "short", day: "numeric",
      month: "short", hour: "numeric", minute: "2-digit", hour12: true
    }).format(date) + " IST";
  }

  function renderPublicItems(target, items, emptyMessage, kind, stale = false) {
    target.replaceChildren();
    if (!Array.isArray(items) || items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "feed-empty";
      empty.textContent = emptyMessage;
      target.appendChild(empty);
    } else {
      items.slice(0, 40).forEach(item => {
        const card = document.createElement("article");
        card.className = "public-item";
        const time = document.createElement("time");
        time.className = "public-time";
        time.dateTime = item.start_at;
        time.textContent = stationTime(item.start_at);
        const heading = document.createElement("h3");
        heading.textContent = typeof item.title === "string" ? item.title.slice(0, 200) : "Untitled item";
        const meta = document.createElement("span");
        meta.className = "public-kind";
        meta.textContent = kind === "news" ? "MALAYALAM NEWS" : "ON THE SCHEDULE";
        card.append(time, meta, heading);
        target.appendChild(card);
      });
    }
    if (stale) {
      const note = document.createElement("p");
      note.className = "feed-stale";
      note.setAttribute("role", "status");
      note.textContent = "Updates are temporarily unavailable. Showing the last successfully loaded information from this visit.";
      target.appendChild(note);
    }
  }

  async function loadPublicCollection(endpoint, targetId, emptyMessage, kind, signal) {
    const target = document.getElementById(targetId);
    if (!apiBaseUrl || !validApiBaseUrl(apiBaseUrl)) {
      renderPublicItems(target, [], emptyMessage, kind);
      return;
    }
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
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.items)) throw new Error("invalid public feed");
      publicFeedCache.remember(endpoint, payload.items);
      renderPublicItems(target, payload.items, emptyMessage, kind);
    } catch {
      const previous = publicFeedCache.read(endpoint);
      renderPublicItems(target, previous ? previous.items : [], previous ? emptyMessage : (kind === "news"
        ? "Malayalam news is temporarily unavailable."
        : "The programme schedule is temporarily unavailable."), kind, Boolean(previous));
    } finally {
      window.clearTimeout(timeout);
      request.cleanup();
    }
  }

  function refreshPublicCollections(signal) {
    return Promise.all([
      loadPublicCollection("/api/public/schedule", "programme-list",
        "No programmes have been published for this period.", "schedule", signal),
      loadPublicCollection("/api/public/news", "news-list",
        "No Malayalam news bulletins are scheduled for this period.", "news", signal)
    ]);
  }

  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));\n    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");\n    menu.setAttribute("aria-label", "Open navigation");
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
