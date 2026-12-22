"use strict";
(() => {
  const button = document.getElementById("intro-play-button");
  const label = document.getElementById("intro-play-label");
  const message = document.getElementById("intro-player-message");
  if (!button || !label || !message) return;

  // A separate audio object keeps the station ident independent of the live stream player.
  const audio = new Audio("./media/rf983-intro.mp3");
  audio.preload = "none";
  audio.loop = false;
  let loading = false;
  function setLocalized(node, key) {
    node.setAttribute("data-i18n", key);
    const controller = window.RF983I18nController;
    node.textContent = controller ? controller.t(key) : key;
  }
  function setIntroAria(key) {
    button.setAttribute("data-i18n-aria", key);
    const controller = window.RF983I18nController;
    button.setAttribute("aria-label", controller ? controller.t(key) : key);
  }

  function setPaused(messageKey) {
    setLocalized(label, "intro_play");
    button.querySelector("span").textContent = "▶";
    button.setAttribute("aria-pressed", "false");
    setIntroAria("intro_play_aria");
    if (messageKey) setLocalized(message, messageKey);
  }

  button.addEventListener("click", async () => {
    if (loading) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }

    loading = true;
    button.disabled = true;
    setLocalized(message, "intro_loading");
    try {
      await audio.play();
    } catch {
      setPaused("intro_error");
    } finally {
      loading = false;
      button.disabled = false;
    }
  });

  audio.addEventListener("playing", () => {
    setLocalized(label, "intro_pause");
    button.querySelector("span").textContent = "Ⅱ";
    button.setAttribute("aria-pressed", "true");
    setIntroAria("intro_pause_aria");
    setLocalized(message, "intro_playing");
  });
  audio.addEventListener("pause", () => setPaused("intro_paused"));
  audio.addEventListener("ended", () => setPaused("intro_finished"));
  audio.addEventListener("error", () => setPaused("intro_error"));
  window.addEventListener("pagehide", () => audio.pause());
})();
