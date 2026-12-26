export function setupInstall() {
  const button = document.getElementById("installBtn");
  const help = document.getElementById("installDialog");
  for (const close of document.querySelectorAll(".extra-close")) {
    close.addEventListener("click", () => close.closest("dialog").close());
  }

  const standalone = matchMedia("(display-mode: standalone)");
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let promptEvent;
  function update() {
    button.hidden = standalone.matches || navigator.standalone === true ||
      (!promptEvent && !ios && !/Android/.test(navigator.userAgent));
  }
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    promptEvent = event;
    update();
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    button.hidden = true;
  });
  standalone.addEventListener?.("change", update);
  button.addEventListener("click", async () => {
    if (promptEvent) {
      const prompt = promptEvent;
      promptEvent = null;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === "accepted") button.hidden = true;
        else update();
        return;
      } catch { /* offer the browser menu instead */ }
    }
    document.getElementById("installHelp").textContent = ios ?
      "Open the game in Safari. Tap Share, choose Add to Home Screen, then tap Add." :
      "Open your browser menu and choose Install app or Add to Home screen.";
    help.showModal();
  });
  update();
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // The online game remains playable without storage or a worker.
    });
  }
}
