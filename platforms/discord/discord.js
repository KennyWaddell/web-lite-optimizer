(() => {
  const LITE_CLASS = "wlo-discord-lite";
  const CLEAN_CLASS = "wlo-discord-clean";

  let liteEnabled = true;
  let cleanEnabled = true;

  function stripAnimatedParam(rawSrc) {
    if (!rawSrc || (!rawSrc.includes("animated=true") && !rawSrc.includes(".gif"))) return null;
    try {
      const url = new URL(rawSrc);
      if (url.hostname === "cdn.discordapp.com" || url.hostname === "media.discordapp.net") {
        url.searchParams.delete("animated");
        if (/\.(?:webp|gif)$/i.test(url.pathname)) {
          url.pathname = url.pathname.replace(/\.(?:webp|gif)$/i, ".png");
        }
        return url.toString();
      }
    } catch {
      return null;
    }
    return null;
  }

  const guard = window.WloMediaGuard.create({
    onImage(img) {
      const staticUrl = stripAnimatedParam(img.src);
      if (staticUrl) {
        img.src = staticUrl;
      }
    }
  });

  const classGuard = new MutationObserver(() => {
    if (liteEnabled && !document.documentElement.classList.contains(LITE_CLASS)) {
      document.documentElement.classList.add(LITE_CLASS);
    }
    if (cleanEnabled && !document.documentElement.classList.contains(CLEAN_CLASS)) {
      document.documentElement.classList.add(CLEAN_CLASS);
    }
  });
  classGuard.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  chrome.storage.local.get(["discordLiteMode", "discordCleanUi", "discordPauseVideo"], (data) => {
    liteEnabled = typeof data.discordLiteMode === "boolean" ? data.discordLiteMode : true;
    cleanEnabled = typeof data.discordCleanUi === "boolean" ? data.discordCleanUi : true;
    const pauseVideo = typeof data.discordPauseVideo === "boolean" ? data.discordPauseVideo : true;

    document.documentElement.classList.toggle(LITE_CLASS, liteEnabled);
    document.documentElement.classList.toggle(CLEAN_CLASS, cleanEnabled);

    guard.setLite(liteEnabled);
    guard.setPauseVideo(pauseVideo);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", guard.start, { once: true });
    } else {
      guard.start();
    }
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (Object.prototype.hasOwnProperty.call(changes, "discordLiteMode")) {
      liteEnabled = Boolean(changes.discordLiteMode.newValue);
      document.documentElement.classList.toggle(LITE_CLASS, liteEnabled);
      guard.setLite(liteEnabled);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "discordCleanUi")) {
      cleanEnabled = Boolean(changes.discordCleanUi.newValue);
      document.documentElement.classList.toggle(CLEAN_CLASS, cleanEnabled);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "discordPauseVideo")) {
      guard.setPauseVideo(Boolean(changes.discordPauseVideo.newValue));
    }
  });
})();
