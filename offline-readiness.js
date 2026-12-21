/* Browser-local PWA shell readiness. This never tests or caches live audio/API data. */
(() => {
  "use strict";

  const note = document.getElementById("player-note");
  if (!note || !note.parentNode) return;

  const panel = document.createElement("section");
  panel.className = "offline-readiness";
  panel.setAttribute("aria-labelledby", "offline-readiness-title");
  const heading = document.createElement("h3");
  heading.id = "offline-readiness-title";
  heading.textContent = "Offline website availability";
  const explanation = document.createElement("p");
  explanation.className = "offline-readiness-copy";
  explanation.textContent = "Checks whether this device has the RF983 website shell saved. Live radio, current status, programme times and news still need the internet.";
  const status = document.createElement("p");
  status.className = "offline-readiness-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = "Checking offline website support…";
  const detail = document.createElement("p");
  detail.className = "offline-readiness-detail";
  detail.textContent = navigator.onLine ? "Device network: browser reports online." : "Device network: browser reports offline.";
  panel.append(heading, explanation, status, detail);
  note.insertAdjacentElement("afterend", panel);

  let checkNumber = 0;
  function updateNetwork() {
    const network = navigator.onLine ? "online" : "offline";
    detail.textContent = "Device network: browser reports " + network +
      ". This is only a device-level hint, not proof that RF983 is reachable.";
  }

  async function inspectShell() {
    const currentCheck = ++checkNumber;
    if (!("serviceWorker" in navigator)) {
      status.textContent = "Offline website support is unavailable in this browser.";
      return;
    }
    if (!window.isSecureContext) {
      status.textContent = "Offline website support needs HTTPS or localhost.";
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const worker = navigator.serviceWorker.controller || registration.active;
      if (!worker) {
        status.textContent = "The offline worker is not active yet. Reopen RF983 after the first online visit.";
        return;
      }
      if (typeof MessageChannel !== "function") {
        status.textContent = "This browser cannot inspect the saved website shell.";
        return;
      }

      const result = await new Promise(resolve => {
        const channel = new MessageChannel();
        let settled = false;
        const finish = value => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeout);
          channel.port1.close();
          resolve(value);
        };
        const timeout = window.setTimeout(() => finish(null), 1800);
        channel.port1.onmessage = event => finish(event.data || null);
        try {
          worker.postMessage({ type: "RF983_GET_CACHE_STATUS" }, [channel.port2]);
        } catch {
          finish(null);
        }
      });
      if (currentCheck !== checkNumber) return;
      if (!result || result.type !== "RF983_CACHE_STATUS" || result.error) {
        status.textContent = "The saved website shell could not be inspected. Reconnect and reload to refresh it.";
        return;
      }
      if (result.complete && result.offlineFallback) {
        status.textContent = "Website shell saved on this device (" + result.cachedCount + "/" + result.requiredCount + " files).";
      } else {
        status.textContent = "Website shell is incomplete (" + result.cachedCount + "/" + result.requiredCount + " files). Stay online and reload RF983 to finish saving it.";
      }
    } catch {
      status.textContent = "Offline website support has not finished installing. Keep this page online and reload later.";
    }
  }

  window.addEventListener("online", updateNetwork);
  window.addEventListener("offline", updateNetwork);
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("controllerchange", inspectShell);
  }
  updateNetwork();
  void inspectShell();
})();
