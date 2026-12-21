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

  function setPaused(messageText) {
    label.textContent = "PLAY INTRO";
    button.querySelector("span").textContent = "▶";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Play RF983 intro");
    if (messageText) message.textContent = messageText;
  }

  button.addEventListener("click", async () => {
    if (loading) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }

    loading = true;
    button.disabled = true;
    message.textContent = "Loading the RF983 introduction…";
    try {
      await audio.play();
    } catch {
      setPaused("The intro could not be played. Check your connection and try again.");
    } finally {
      loading = false;
      button.disabled = false;
    }
  });

  audio.addEventListener("playing", () => {
    label.textContent = "PAUSE INTRO";
    button.querySelector("span").textContent = "Ⅱ";
    button.setAttribute("aria-pressed", "true");
    button.setAttribute("aria-label", "Pause RF983 intro");
    message.textContent = "Playing the RF983 station introduction. The live radio service is not started.";
  });
  audio.addEventListener("pause", () => setPaused("Intro paused. Press play to continue."));
  audio.addEventListener("ended", () => setPaused("Intro finished. Press play to listen again."));
  audio.addEventListener("error", () => setPaused("The intro could not be loaded. Please try again."));
  window.addEventListener("pagehide", () => audio.pause());
})();
