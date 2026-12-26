(() => {
  const LITE_CLASS = "wlo-fb-lite";
  const CLEAN_CLASS = "wlo-fb-clean";
  const HIDDEN_CARD_CLASS = "wlo-fb-hidden-card";
  const BLOAT_TITLES = new Set(["Reels", "Personas que quizá conozcas", "People you may know"]);

  const { create, readBool } = window.WloMediaGuard;
  let cleanEnabled = true;

  function markFeedCardHidden(el, main) {
    let cur = el;
    for (let i = 0; i < 12 && cur && cur !== main; i++) {
      if (cur.classList && cur.classList.contains(HIDDEN_CARD_CLASS)) {
        return true;
      }
      if (cur.parentElement && cur.parentElement.children && cur.parentElement.children.length >= 4) {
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
    if (!cleanEnabled || !root || root.nodeType !== Node.ELEMENT_NODE) return;
    const main = document.querySelector('[role="main"]');
    if (!main || (!main.contains(root) && root !== main && !root.contains(main))) return;

    const friendSel = '[aria-label="Agregar a amigos"], [aria-label="Add friend"]';
    if (root.matches && root.matches(friendSel) && main.contains(root)) {
      markFeedCardHidden(root, main);
    }
    for (const btn of root.querySelectorAll(friendSel)) {
      if (main.contains(btn)) {
        markFeedCardHidden(btn, main);
      }
    }

    const checkLabel = (el) => {
      if (el.children.length !== 0) return;
      const text = el.textContent.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
      if (!BLOAT_TITLES.has(text)) return;
      if (main.contains(el)) {
        markFeedCardHidden(el, main);
      }
    };

    if (root.matches && root.matches("span, h3")) {
      checkLabel(root);
    }
    for (const el of root.querySelectorAll("span, h3")) {
      checkLabel(el);
    }
  }

  const guard = create({
    onAddedNodes(nodes) {
      if (!cleanEnabled) return;
      for (const node of nodes) {
        hideBloatCarousels(node);
      }
    }
  });

  chrome.storage.local.get(["fbLiteMode", "fbCleanUi", "fbPauseVideo"], (data) => {
    const lite = readBool(data.fbLiteMode, true);
    cleanEnabled = readBool(data.fbCleanUi, true);
    const pauseVideo = readBool(data.fbPauseVideo, true);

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
      const lite = readBool(changes.fbLiteMode.newValue, true);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "fbCleanUi")) {
      cleanEnabled = readBool(changes.fbCleanUi.newValue, true);
      document.documentElement.classList.toggle(CLEAN_CLASS, cleanEnabled);
      if (cleanEnabled && document.body) hideBloatCarousels(document.body);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "fbPauseVideo")) {
      guard.setPauseVideo(readBool(changes.fbPauseVideo.newValue, true));
    }
  });
})();
