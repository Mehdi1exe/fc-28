(() => {
  "use strict";
  const installButton = document.getElementById("install-app");
  const help = document.getElementById("install-help");
  let installPrompt = null;
  let helpTimer = 0;

  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function showInstallHelp(message) {
    if (!help) return;
    help.textContent = message;
    help.classList.add("show");
    window.clearTimeout(helpTimer);
    helpTimer = window.setTimeout(() => help.classList.remove("show"), 6500);
  }

  function updateInstallButton() {
    if (!installButton) return;
    if (isStandalone()) {
      installButton.textContent = "✓ APP INSTALLIERT";
      installButton.disabled = true;
      installButton.classList.add("installed");
    } else {
      installButton.textContent = isIOS ? "＋ ZUM HOME-BILDSCHIRM" : "＋ APP INSTALLIEREN";
    }
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    updateInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    updateInstallButton();
    showInstallHelp("FC 28 wurde installiert. Viel Spaß beim Spielen!");
  });

  installButton?.addEventListener("click", async () => {
    if (isStandalone()) return;
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      installPrompt = null;
      if (choice?.outcome === "accepted") showInstallHelp("FC 28 wird installiert.");
      else showInstallHelp("Installation abgebrochen. Du kannst sie später erneut starten.");
      updateInstallButton();
      return;
    }
    if (isIOS) {
      showInstallHelp("Auf iPhone/iPad: In Safari auf „Teilen“ tippen und anschließend „Zum Home-Bildschirm“ wählen.");
    } else {
      showInstallHelp("Öffne das Browser-Menü (⋮) und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.");
    }
  });

  updateInstallButton();
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" }).then(registration => registration.update()).catch(error => {
        console.warn("FC 28: Offline-Speicherung konnte nicht aktiviert werden.", error);
      });
    });
  }
})();
