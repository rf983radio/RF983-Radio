/* Local-only listener diagnostics. No stream URL, identifier or playback data is transmitted. */
(() => {
  "use strict";
  const audio = document.getElementById("radio-audio");
  const note = document.getElementById("player-note");
  if (!audio || !note || !note.parentNode) return;

  const panel = document.createElement("details");
  panel.className = "listener-diagnostics";
  panel.id = "listener-diagnostics";
  const summary = document.createElement("summary");
  summary.textContent = "Listener connection details";
  const description = document.createElement("p");
  description.className = "diagnostics-privacy";
  description.textContent = "These checks run only in this browser. No listener activity or device information is sent to RF983.";
  const list = document.createElement("dl");
  list.className = "diagnostics-list";
  const fields = {};
  [["connection", "Audio connection"], ["network", "Device network"], ["buffer", "Audio buffer"], ["last-event", "Last player event"]].forEach(([key, label]) => {
    const term = document.createElement("dt");
    term.textContent = label;
    const value = document.createElement("dd");
    value.textContent = "Not started";
    fields[key] = value;
    list.append(term, value);
  });
  panel.append(summary, description, list);
  note.insertAdjacentElement("afterend", panel);

  const readyStates = ["Nothing buffered", "Metadata available", "Current data available", "Future data available", "Enough data buffered"];
  const networkStates = ["Empty", "Idle", "Loading", "No source"];
  let connection = "Not started";
  let lastEvent = "Page opened";

  function update() {
    fields.connection.textContent = connection;
    fields.network.textContent = navigator.onLine ? "Browser reports online" : "Browser reports offline";
    fields.buffer.textContent = readyStates[audio.readyState] || "Unknown";
    fields["last-event"].textContent = lastEvent;
    panel.dataset.connection = connection.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }
  function record(eventName, nextState) {
    lastEvent = eventName;
    if (nextState) connection = nextState;
    update();
  }

  audio.addEventListener("loadstart", () => record("Stream request started", "Connecting"));
  audio.addEventListener("loadedmetadata", () => record("Stream metadata received", "Connected"));
  audio.addEventListener("canplay", () => record("Audio data is available", "Ready to play"));
  audio.addEventListener("playing", () => record("Audio playback started", "Playing"));
  audio.addEventListener("waiting", () => record("Waiting for audio data", "Buffering"));
  audio.addEventListener("stalled", () => record("Browser reports stalled data", "Connection stalled"));
  audio.addEventListener("pause", () => record("Playback paused", "Paused"));
  audio.addEventListener("ended", () => record("Stream ended", "Stream ended"));
  audio.addEventListener("emptied", () => record("Audio source cleared", "Not connected"));
  audio.addEventListener("error", () => {
    const code = audio.error && audio.error.code;
    const messages = {
      1: "Playback was aborted",
      2: "A network error interrupted playback",
      3: "The browser could not decode the audio",
      4: "The audio source is unsupported or unavailable"
    };
    record(messages[code] || "The browser reported an audio error", "Playback error");
  });
  window.addEventListener("online", () => record("Browser network changed to online"));
  window.addEventListener("offline", () => record("Browser network changed to offline"));
  update();
})();
