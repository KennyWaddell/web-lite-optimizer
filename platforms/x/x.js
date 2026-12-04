(() => {
  const LITE_CLASS = "wlo-x-lite";
  const CLEAN_CLASS = "wlo-x-clean";
  const HOME_CLASS = "wlo-x-home";

  const guard = window.WloMediaGuard.create();

  function syncHomeClass() {
    document.documentElement.classList.toggle(HOME_CLASS, window.location.pathname === "/home");
  }

  if (window.navigation && typeof window.navigation.addEventListener === "function") {
    window.navigation.addEventListener("navigatesuccess", syncHomeClass);
  }
  window.addEventListener("popstate", syncHomeClass);

  chrome.storage.local.get(["xLiteMode", "xCleanUi", "xPauseVideo"], (data) => {
    const lite = typeof data.xLiteMode === "boolean" ? data.xLiteMode : true;
    const clean = typeof data.xCleanUi === "boolean" ? data.xCleanUi : true;
    const pauseVideo = typeof data.xPauseVideo === "boolean" ? data.xPauseVideo : true;

    document.documentElement.classList.toggle(LITE_CLASS, lite);
    document.documentElement.classList.toggle(CLEAN_CLASS, clean);
    syncHomeClass();

    guard.setLite(lite);
    guard.setPauseVideo(pauseVideo);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", guard.start, { once: true });
    } else {
      guard.start();
    }
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (Object.prototype.hasOwnProperty.call(changes, "xLiteMode")) {
      const lite = Boolean(changes.xLiteMode.newValue);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "xCleanUi")) {
      document.documentElement.classList.toggle(CLEAN_CLASS, Boolean(changes.xCleanUi.newValue));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "xPauseVideo")) {
      guard.setPauseVideo(Boolean(changes.xPauseVideo.newValue));
    }
  });
})();
