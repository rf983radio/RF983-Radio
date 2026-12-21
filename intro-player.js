"use strict";
(() => {
  const button = document.getElementById("intro-play-button");
  const label = document.getElementById("intro-play-label");
  const message = document.getElementById("intro-player-message");
  const audio = document.getElementById("intro-audio");
  if (!button || !label || !message || !audio) return;

  let objectUrl = null;
  let loading = false;

  async function loadIntro() {
    const response = await fetch("./media/rf983-intro.mp3.b64", {
      method: "GET", cache: "no-store", credentials: "same-origin"
    });
    if (!response.ok) throw new Error("The intro audio could not be loaded.");
    const encoded = (await response.text()).replace(/\s/g, "");
    if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
      throw new Error("The intro audio file is invalid.");
    }
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let offset = 0; offset < binary.length; offset += 1) {
      bytes[offset] = binary.charCodeAt(offset);
    }
    objectUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
    audio.src = objectUrl;
  }

  button.addEventListener("click", async () => {
    if (loading) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    loading = true;
    button.disabled = true;
    try {
      if (!audio.src) {
        message.textContent = "Loading the RF983 intro…";
        await loadIntro();
      }
      await audio.play();
    } catch {
      message.textContent = "The intro could not be played. Check your connection and try again.";
      label.textContent = "PLAY INTRO";
      button.setAttribute("aria-pressed", "false");
    } finally {
      loading = false;
      button.disabled = false;
    }
  });

  audio.addEventListener("playing", () => {
    label.textContent = "PAUSE INTRO";
    button.querySelector("span").textContent = "Ⅱ";
    button.setAttribute("aria-pressed", "true");
    message.textContent = "Playing the RF983 station introduction. The live radio service is not started.";
  });
  audio.addEventListener("pause", () => {
    label.textContent = "PLAY INTRO";
    button.querySelector("span").textContent = "▶";
    button.setAttribute("aria-pressed", "false");
    message.textContent = "Intro paused. Press play to continue.";
  });
  audio.addEventListener("ended", () => {
    label.textContent = "PLAY INTRO";
    button.querySelector("span").textContent = "▶";
    button.setAttribute("aria-pressed", "false");
    message.textContent = "Intro finished. Press play to listen again.";
  });
  window.addEventListener("pagehide", () => {
    audio.pause();
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
      audio.removeAttribute("src");
      audio.load();
    }
  });
})();
