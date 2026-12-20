(() => {
  const audio = document.getElementById("radio-audio");
  const play = document.getElementById("play-button");
  const label = document.getElementById("play-label");
  const message = document.getElementById("player-message");
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  document.getElementById("year").textContent = new Date().getFullYear();

  // Add the confirmed public stream URL here when the station is ready.
  const STREAM_URL = "";

  if (STREAM_URL) {
    audio.src = STREAM_URL;
    play.disabled = false;
    label.textContent = "LISTEN LIVE";
    message.textContent = "The RF983 stream is ready. Press play and tune in.";
  }

  play.addEventListener("click", async () => {
    if (!STREAM_URL) return;
    if (audio.paused) {
      try {
        await audio.play();
        play.querySelector("span").textContent = "Ⅱ";
        label.textContent = "NOW PLAYING";
        message.textContent = "You're listening to RF983 Radio.";
      } catch {
        message.textContent = "Playback could not start. Please try again.";
      }
    } else {
      audio.pause();
      play.querySelector("span").textContent = "▶";
      label.textContent = "STREAM PAUSED";
      message.textContent = "Press play whenever you're ready.";
    }
  });

  audio.addEventListener("ended", () => {
    play.querySelector("span").textContent = "▶";
    label.textContent = "STREAM ENDED";
  });
  audio.addEventListener("error", () => {
    play.querySelector("span").textContent = "▶";
    label.textContent = "STREAM UNAVAILABLE";
    message.textContent = "The stream is temporarily unavailable. Please try again later.";
  });

  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }));
})();