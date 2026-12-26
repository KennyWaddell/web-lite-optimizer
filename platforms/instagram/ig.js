(() => {
  const LITE_CLASS = "wlo-ig-lite";
  const CLEAN_CLASS = "wlo-ig-clean";
  const { create, readBool } = window.WloMediaGuard;
  const guard = create();

  chrome.storage.local.get(["igLiteMode", "igCleanUi", "igPauseVideo"], (data) => {
    const lite = readBool(data.igLiteMode, true);
    const clean = readBool(data.igCleanUi, true);
    const pauseVideo = readBool(data.igPauseVideo, true);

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
      const lite = readBool(changes.igLiteMode.newValue, true);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "igCleanUi")) {
      document.documentElement.classList.toggle(CLEAN_CLASS, readBool(changes.igCleanUi.newValue, true));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "igPauseVideo")) {
      guard.setPauseVideo(readBool(changes.igPauseVideo.newValue, true));
    }
  });
})();
