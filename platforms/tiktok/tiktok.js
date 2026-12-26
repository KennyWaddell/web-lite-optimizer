(() => {
  const LITE_CLASS = "wlo-tiktok-lite";
  const CLEAN_CLASS = "wlo-tiktok-clean";
  const { create, readBool } = window.WloMediaGuard;
  const guard = create({ preloadNone: true });

  chrome.storage.local.get(["tiktokLiteMode", "tiktokCleanUi", "tiktokPauseVideo"], (data) => {
    const lite = readBool(data.tiktokLiteMode, true);
    const clean = readBool(data.tiktokCleanUi, true);
    const pauseVideo = readBool(data.tiktokPauseVideo, true);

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
      const lite = readBool(changes.tiktokLiteMode.newValue, true);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "tiktokCleanUi")) {
      document.documentElement.classList.toggle(CLEAN_CLASS, readBool(changes.tiktokCleanUi.newValue, true));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "tiktokPauseVideo")) {
      guard.setPauseVideo(readBool(changes.tiktokPauseVideo.newValue, true));
    }
  });
})();
