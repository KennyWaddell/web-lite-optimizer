(() => {
  const LITE_CLASS = "wlo-fb-lite";
  const CLEAN_CLASS = "wlo-fb-clean";
  const HIDDEN_CARD_CLASS = "wlo-fb-hidden-card";
  const BLOAT_TITLES = new Set(["Reels", "Personas que quizá conozcas", "People you may know"]);

  let cleanEnabled = true;

  function markFeedCardHidden(el, main) {
    let cur = el;
    for (let i = 0; i < 12 && cur && cur !== main; i++) {
      if (cur.parentElement && cur.parentElement.children.length >= 4) {
        const r = cur.getBoundingClientRect();
        if (r.width >= 400 && r.height >= 120) {
          cur.classList.add(HIDDEN_CARD_CLASS);
          return true;
        }
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function hideBloatCarousels(root) {
    if (!cleanEnabled || !root || !root.querySelectorAll) return;
    const main = document.querySelector('[role="main"]');
    if (!main) return;

    const friendBtns = root.querySelectorAll('[aria-label="Agregar a amigos"], [aria-label="Add friend"]');
    for (const btn of friendBtns) {
      if (main.contains(btn)) {
        markFeedCardHidden(btn, main);
      }
    }

    const labels = root.querySelectorAll("span, h3");
    for (const el of labels) {
      if (el.children.length !== 0) continue;
      const text = el.textContent.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
      if (!BLOAT_TITLES.has(text)) continue;
      if (main.contains(el)) {
        markFeedCardHidden(el, main);
      }
    }
  }

  const guard = window.WloMediaGuard.create({
    onAddedNodes(nodes) {
      if (!cleanEnabled) return;
      for (const node of nodes) {
        hideBloatCarousels(node);
      }
    }
  });

  chrome.storage.local.get(["fbLiteMode", "fbCleanUi", "fbPauseVideo"], (data) => {
    const lite = typeof data.fbLiteMode === "boolean" ? data.fbLiteMode : true;
    cleanEnabled = typeof data.fbCleanUi === "boolean" ? data.fbCleanUi : true;
    const pauseVideo = typeof data.fbPauseVideo === "boolean" ? data.fbPauseVideo : true;

    document.documentElement.classList.toggle(LITE_CLASS, lite);
    document.documentElement.classList.toggle(CLEAN_CLASS, cleanEnabled);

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
    if (Object.prototype.hasOwnProperty.call(changes, "fbLiteMode")) {
      const lite = Boolean(changes.fbLiteMode.newValue);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "fbCleanUi")) {
      cleanEnabled = Boolean(changes.fbCleanUi.newValue);
      document.documentElement.classList.toggle(CLEAN_CLASS, cleanEnabled);
      if (cleanEnabled && document.body) hideBloatCarousels(document.body);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "fbPauseVideo")) {
      guard.setPauseVideo(Boolean(changes.fbPauseVideo.newValue));
    }
  });
})();
