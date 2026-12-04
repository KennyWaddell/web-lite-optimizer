(() => {
  const LITE_CLASS = "wlo-pinterest-lite";
  const DARK_CLASS = "wlo-pinterest-dark";
  const CLOSEUP_BTN_ID = "wlo-closeup-dl-btn";
  const HOVER_BTN_ID = "wlo-hover-dl-btn";

  function pickBestImageUrl(container) {
    if (!container) return null;
    const imgs = [...container.querySelectorAll('img[src*="pinimg.com"]')].filter(
      (img) => !img.src.includes("75x75") && !img.src.includes("30x30")
    );
    if (imgs.length === 0) return null;

    imgs.sort((a, b) => (b.naturalWidth || b.width || 0) - (a.naturalWidth || a.width || 0));
    const best = imgs[0];
    if (best.srcset) {
      const parts = best.srcset
        .split(",")
        .map((p) => p.trim().split(/\s+/))
        .filter((pair) => pair[0] && pair[0].startsWith("https://"));
      if (parts.length > 0) {
        return parts[parts.length - 1][0];
      }
    }
    return best.currentSrc || best.src || null;
  }

  function triggerDownload(url, btn) {
    if (!url) return;
    const orig = btn.textContent;
    btn.textContent = "Descargando...";
    chrome.runtime.sendMessage({ type: "wloDownloadImage", url }, (resp) => {
      if (chrome.runtime.lastError || !resp || !resp.ok) {
        btn.textContent = "Error";
      } else {
        btn.textContent = "Listo";
      }
      setTimeout(() => {
        btn.textContent = orig;
      }, 1400);
    });
  }

  function ensureCloseupDownloadButton() {
    const sticky = document.querySelector('[data-test-id="closeup-body-sticky-content"]');
    if (!sticky || document.getElementById(CLOSEUP_BTN_ID)) return;

    const btn = document.createElement("button");
    btn.id = CLOSEUP_BTN_ID;
    btn.type = "button";
    btn.className = "wlo-pin-dl-btn";
    btn.textContent = "↓ Descargar";
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const closeup = document.querySelector('[data-test-id="closeup-body-style"]');
      triggerDownload(pickBestImageUrl(closeup), btn);
    });

    sticky.appendChild(btn);
  }

  let hoverBtn = null;
  let activePin = null;

  function mountHoverDownloadButton(pin) {
    if (!pin || pin === activePin) return;
    if (!pickBestImageUrl(pin)) return;

    activePin = pin;
    if (!hoverBtn) {
      hoverBtn = document.createElement("button");
      hoverBtn.id = HOVER_BTN_ID;
      hoverBtn.type = "button";
      hoverBtn.className = "wlo-pin-dl-btn wlo-pin-dl-floating";
      hoverBtn.textContent = "↓";
      hoverBtn.title = "Descargar imagen";
      hoverBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        triggerDownload(pickBestImageUrl(activePin), hoverBtn);
      });
    }

    if (getComputedStyle(pin).position === "static") {
      pin.style.position = "relative";
    }
    pin.appendChild(hoverBtn);
  }

  document.addEventListener(
    "mouseover",
    (event) => {
      const target = event.target;
      if (!target || !target.closest) return;
      const pin = target.closest('[data-test-id="pin"]');
      if (pin) {
        mountHoverDownloadButton(pin);
      } else if (hoverBtn && hoverBtn.parentNode && !target.closest(`#${HOVER_BTN_ID}`)) {
        hoverBtn.remove();
        activePin = null;
      }
    },
    true
  );

  const guard = window.WloMediaGuard.create({
    onAddedNodes(nodes) {
      for (const node of nodes) {
        if (
          (node.matches && node.matches('[data-test-id="closeup-body-sticky-content"]')) ||
          (node.querySelector && node.querySelector('[data-test-id="closeup-body-sticky-content"]'))
        ) {
          ensureCloseupDownloadButton();
          break;
        }
      }
    }
  });

  chrome.storage.local.get(["pinterestLiteMode", "pinterestDarkMode", "pinterestPauseVideo"], (data) => {
    const lite = typeof data.pinterestLiteMode === "boolean" ? data.pinterestLiteMode : true;
    const dark = typeof data.pinterestDarkMode === "boolean" ? data.pinterestDarkMode : true;
    const pauseVideo = typeof data.pinterestPauseVideo === "boolean" ? data.pinterestPauseVideo : true;

    document.documentElement.classList.toggle(LITE_CLASS, lite);
    document.documentElement.classList.toggle(DARK_CLASS, dark);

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
    if (Object.prototype.hasOwnProperty.call(changes, "pinterestLiteMode")) {
      const lite = Boolean(changes.pinterestLiteMode.newValue);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "pinterestDarkMode")) {
      document.documentElement.classList.toggle(DARK_CLASS, Boolean(changes.pinterestDarkMode.newValue));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "pinterestPauseVideo")) {
      guard.setPauseVideo(Boolean(changes.pinterestPauseVideo.newValue));
    }
  });
})();
