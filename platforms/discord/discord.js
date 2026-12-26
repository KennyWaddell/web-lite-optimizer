(() => {
  const LITE_CLASS = "wlo-discord-lite";
  const CLEAN_CLASS = "wlo-discord-clean";

  let liteEnabled = true;
  let cleanEnabled = true;

  const { create, readBool } = window.WloMediaGuard;
  const STATIC_ASSET_PATH_RE = /^\/(?:emojis|avatars|icons|banners|splashes|guilds\/\d+\/(?:avatars|banners|users))/i;

  function stripAnimatedParam(rawSrc) {
    if (!rawSrc || (!rawSrc.includes("animated=true") && !rawSrc.includes(".gif"))) return null;
    try {
      const url = new URL(rawSrc);
      if (url.hostname === "cdn.discordapp.com" || url.hostname === "media.discordapp.net") {
        let changed = false;
        if (url.searchParams.get("animated") === "true") {
          url.searchParams.delete("animated");
          changed = true;
        }
        if (STATIC_ASSET_PATH_RE.test(url.pathname) && /\.(?:webp|gif)$/i.test(url.pathname)) {
          url.pathname = url.pathname.replace(/\.(?:webp|gif)$/i, ".png");
          changed = true;
        }
        return changed ? url.toString() : null;
      }
    } catch {
      return null;
    }
    return null;
  }

  const guard = create({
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
    liteEnabled = readBool(data.discordLiteMode, true);
    cleanEnabled = readBool(data.discordCleanUi, true);
    const pauseVideo = readBool(data.discordPauseVideo, true);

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
      liteEnabled = readBool(changes.discordLiteMode.newValue, true);
      document.documentElement.classList.toggle(LITE_CLASS, liteEnabled);
      guard.setLite(liteEnabled);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "discordCleanUi")) {
      cleanEnabled = readBool(changes.discordCleanUi.newValue, true);
      document.documentElement.classList.toggle(CLEAN_CLASS, cleanEnabled);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "discordPauseVideo")) {
      guard.setPauseVideo(readBool(changes.discordPauseVideo.newValue, true));
    }
  });
})();
