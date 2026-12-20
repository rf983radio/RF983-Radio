(() => {
  "use strict";

  const config = window.RF983_CONFIG || {};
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

  document.getElementById("year").textContent = new Date().getFullYear();

  const streamUrl = typeof config.streamUrl === "string" ? config.streamUrl.trim() : "";
  const apiBaseUrl = typeof config.apiBaseUrl === "string" ? config.apiBaseUrl.trim().replace(/\/$/, "") : "";
  const pollMs = Number.isFinite(Number(config.statusPollMs))
    ? Math.min(60000, Math.max(5000, Number(config.statusPollMs))) : 15000;

  function setStationState(value, online = false) {
    stationState.textContent = value;
    onAir.classList.toggle("is-live", online);
    onAir.classList.toggle("is-offline", !online);
  }

  function validHttpUrl(value) {
    try {
      const parsed = new URL(value, window.location.href);
      return ["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }

  if (streamUrl && validHttpUrl(streamUrl)) {
    audio.src = streamUrl;
    play.disabled = false;
    playLabel.textContent = "LISTEN LIVE";
    message.textContent = "The public stream is configured. Press play to listen.";
  } else {
    play.disabled = true;
    playLabel.textContent = "STREAM NOT CONFIGURED";
    message.textContent = "The public stream address has not been configured yet.";
  }

  function formatUpdatedAt(value) {
    if (typeof value !== "string") return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return "Status updated " + new Intl.DateTimeFormat(undefined, {
      hour: "numeric", minute: "2-digit", timeZoneName: "short"
    }).format(date) + ".";
  }

  async function refreshPublicStatus() {
    if (!apiBaseUrl) {
      setStationState("LIVE STATUS NOT CONNECTED");
      return;
    }
    if (!validHttpUrl(apiBaseUrl)) {
      setStationState("STATUS CONFIGURATION INVALID");
      return;
    }

    const controller = new AbortController();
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

      const live = data.status === "playing" && data.stale !== true;
      if (live) {
        setStationState("ON AIR", true);
        if (typeof data.title === "string" && data.title.trim()) {
          title.textContent = data.title.trim().slice(0, 200);
          detail.textContent = data.kind === "news" ? "Malayalam news" :
            data.kind === "music" ? "Music" : "Now playing on RF983 Radio";
        } else {
          title.textContent = "RF983 Radio is on air.";
          detail.textContent = "The station is reporting active playout.";
        }
      } else {
        setStationState("CURRENTLY OFF AIR");
        title.textContent = "RF983 Radio is preparing its next sound.";
        detail.textContent = "Now-playing details are hidden while the station is offline.";
      }
      const updated = formatUpdatedAt(data.updated_at);
      if (updated) detail.textContent += " " + updated;
    } catch {
      setStationState("LIVE STATUS UNAVAILABLE");
      detail.textContent = "The public status service could not be reached. This does not necessarily mean the audio stream is down.";
    } finally {
      window.clearTimeout(timeout);
    }
  }

  play.addEventListener("click", async () => {
    if (!streamUrl || !validHttpUrl(streamUrl)) return;
    if (audio.paused) {
      play.disabled = true;
      try {
        await audio.play();
      } catch {
        message.textContent = "Playback could not start. Check your connection and try again.";
        play.disabled = false;
      }
    } else {
      audio.pause();
    }
  });

  audio.addEventListener("playing", () => {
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
  audio.addEventListener("waiting", () => {
    message.textContent = "The stream is buffering. Playback will continue when data arrives.";
  });
  audio.addEventListener("stalled", () => {
    message.textContent = "The stream has stalled. Your browser may reconnect automatically.";
  });
  audio.addEventListener("error", () => {
    play.disabled = false;
    play.querySelector("span").textContent = "▶";
    play.setAttribute("aria-label", "Play RF983 Radio");
    playLabel.textContent = "STREAM UNAVAILABLE";
    message.textContent = "The audio stream is unavailable. Please try again later.";
  });

  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }));

  if (apiBaseUrl) {
    refreshPublicStatus();
    window.setInterval(refreshPublicStatus, pollMs);
  } else {
    setStationState("LIVE STATUS NOT CONNECTED");
  }
})();
