(() => {
  const LITE_CLASS = "wlo-tiktok-lite";
  const CLEAN_CLASS = "wlo-tiktok-clean";
  const guard = window.WloMediaGuard.create({ preloadNone: true });

  chrome.storage.local.get(["tiktokLiteMode", "tiktokCleanUi", "tiktokPauseVideo"], (data) => {
    const lite = typeof data.tiktokLiteMode === "boolean" ? data.tiktokLiteMode : true;
    const clean = typeof data.tiktokCleanUi === "boolean" ? data.tiktokCleanUi : true;
    const pauseVideo = typeof data.tiktokPauseVideo === "boolean" ? data.tiktokPauseVideo : true;

    document.documentElement.classList.toggle(LITE_CLASS, lite);
    document.documentElement.classList.toggle(CLEAN_CLASS, clean);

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
    if (Object.prototype.hasOwnProperty.call(changes, "tiktokLiteMode")) {
      const lite = Boolean(changes.tiktokLiteMode.newValue);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "tiktokCleanUi")) {
      document.documentElement.classList.toggle(CLEAN_CLASS, Boolean(changes.tiktokCleanUi.newValue));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "tiktokPauseVideo")) {
      guard.setPauseVideo(Boolean(changes.tiktokPauseVideo.newValue));
    }
  });
})();
