(() => {
  const LITE_CLASS = "wlo-x-lite";
  const CLEAN_CLASS = "wlo-x-clean";
  const HOME_CLASS = "wlo-x-home";

  const { create, readBool } = window.WloMediaGuard;
  const guard = create();

  function syncHomeClass() {
    document.documentElement.classList.toggle(HOME_CLASS, window.location.pathname === "/home");
  }

  if (window.navigation && typeof window.navigation.addEventListener === "function") {
    window.navigation.addEventListener("navigatesuccess", syncHomeClass);
  }
  window.addEventListener("popstate", syncHomeClass);

  chrome.storage.local.get(["xLiteMode", "xCleanUi", "xPauseVideo"], (data) => {
    const lite = readBool(data.xLiteMode, true);
    const clean = readBool(data.xCleanUi, true);
    const pauseVideo = readBool(data.xPauseVideo, true);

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
      const lite = readBool(changes.xLiteMode.newValue, true);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "xCleanUi")) {
      document.documentElement.classList.toggle(CLEAN_CLASS, readBool(changes.xCleanUi.newValue, true));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "xPauseVideo")) {
      guard.setPauseVideo(readBool(changes.xPauseVideo.newValue, true));
    }
  });
})();
