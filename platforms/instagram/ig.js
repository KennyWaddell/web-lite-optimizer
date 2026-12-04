(() => {
  const LITE_CLASS = "wlo-ig-lite";
  const CLEAN_CLASS = "wlo-ig-clean";
  const guard = window.WloMediaGuard.create();

  chrome.storage.local.get(["igLiteMode", "igCleanUi", "igPauseVideo"], (data) => {
    const lite = typeof data.igLiteMode === "boolean" ? data.igLiteMode : true;
    const clean = typeof data.igCleanUi === "boolean" ? data.igCleanUi : true;
    const pauseVideo = typeof data.igPauseVideo === "boolean" ? data.igPauseVideo : true;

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
    if (Object.prototype.hasOwnProperty.call(changes, "igLiteMode")) {
      const lite = Boolean(changes.igLiteMode.newValue);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "igCleanUi")) {
      document.documentElement.classList.toggle(CLEAN_CLASS, Boolean(changes.igCleanUi.newValue));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "igPauseVideo")) {
      guard.setPauseVideo(Boolean(changes.igPauseVideo.newValue));
    }
  });
})();
