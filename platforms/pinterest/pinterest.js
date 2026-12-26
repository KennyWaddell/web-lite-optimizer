(() => {
  const LITE_CLASS = "wlo-pinterest-lite";
  const DARK_CLASS = "wlo-pinterest-dark";
  const CLOSEUP_BTN_ID = "wlo-closeup-dl-btn";
  const HOVER_BTN_ID = "wlo-hover-dl-btn";
  const PIN_HOST_CLASS = "wlo-pin-host";
  const PIN_IMG_HOST_RE = /(?:^|\.)pinimg\.com$/i;
  const { create, readBool } = window.WloMediaGuard;
  const resetTimers = new WeakMap();

  function isValidPinImgUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return false;
    try {
      const parsed = new URL(rawUrl);
      return (
        parsed.protocol === "https:" &&
        parsed.username === "" &&
        parsed.password === "" &&
        PIN_IMG_HOST_RE.test(parsed.hostname)
      );
    } catch {
      return false;
    }
  }

  function pickBestFromSrcset(srcset) {
    if (!srcset || typeof srcset !== "string") return null;
    let bestUrl = null;
    let bestScore = -1;

    for (const candidate of srcset.split(",")) {
      const parts = candidate.trim().split(/\s+/);
      const url = parts[0];
      if (!isValidPinImgUrl(url)) continue;

      const descriptor = (parts[1] || "1x").toLowerCase();
      let weight = 1;
      if (/^[\d.]+[wx]$/.test(descriptor)) {
        const num = parseFloat(descriptor);
        if (Number.isFinite(num)) {
          weight = descriptor.endsWith("w") ? num : num * 1000;
        }
      }
      if (weight > bestScore) {
        bestScore = weight;
        bestUrl = url;
      }
    }
    return bestUrl;
  }

  function pickBestImageUrl(container) {
    if (!container) return null;
    const imgs = [...container.querySelectorAll("img")].filter((img) => {
      const src = img.currentSrc || img.src || "";
      return isValidPinImgUrl(src) && !src.includes("75x75") && !src.includes("30x30");
    });
    if (imgs.length === 0) return null;

    imgs.sort((a, b) => (b.naturalWidth || b.width || 0) - (a.naturalWidth || a.width || 0));
    const best = imgs[0];
    return pickBestFromSrcset(best.srcset) || best.currentSrc || best.src || null;
  }

  function triggerDownload(url, btn) {
    if (!url || btn.dataset.wloBusy === "1") return;
    if (!btn.dataset.wloLabel) {
      btn.dataset.wloLabel = btn.textContent;
    }
    const prevTimer = resetTimers.get(btn);
    if (prevTimer) clearTimeout(prevTimer);

    btn.dataset.wloBusy = "1";
    btn.textContent = "Descargando...";

    const finish = (label) => {
      delete btn.dataset.wloBusy;
      btn.textContent = label;
      const timer = setTimeout(() => {
        resetTimers.delete(btn);
        btn.textContent = btn.dataset.wloLabel;
      }, 1400);
      resetTimers.set(btn, timer);
    };

    try {
      chrome.runtime.sendMessage({ type: "wloDownloadImage", url }, (resp) => {
        if (chrome.runtime.lastError || !resp || !resp.ok) {
          finish("Error");
        } else {
          finish("Listo");
        }
      });
    } catch {
      finish("Error");
    }
  }

  function ensureCloseupDownloadButton() {
    const sticky = document.querySelector('[data-test-id="closeup-body-sticky-content"]');
    if (!sticky || document.getElementById(CLOSEUP_BTN_ID)) return;

    const btn = document.createElement("button");
    btn.id = CLOSEUP_BTN_ID;
    btn.type = "button";
    btn.className = "wlo-pin-dl-btn";
    btn.textContent = "↓ Descargar";
    btn.dataset.wloLabel = "↓ Descargar";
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

  function clearHoverButton() {
    if (hoverBtn && hoverBtn.parentNode) {
      hoverBtn.remove();
    }
    if (activePin) {
      activePin.classList.remove(PIN_HOST_CLASS);
      activePin = null;
    }
  }

  function mountHoverDownloadButton(pin) {
    if (!pin || pin === activePin) return;
    if (!pickBestImageUrl(pin)) return;

    clearHoverButton();
    activePin = pin;
    if (!hoverBtn) {
      hoverBtn = document.createElement("button");
      hoverBtn.id = HOVER_BTN_ID;
      hoverBtn.type = "button";
      hoverBtn.className = "wlo-pin-dl-btn wlo-pin-dl-floating";
      hoverBtn.textContent = "↓";
      hoverBtn.dataset.wloLabel = "↓";
      hoverBtn.title = "Descargar imagen";
      hoverBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        triggerDownload(pickBestImageUrl(activePin), hoverBtn);
      });
    }

    if (getComputedStyle(pin).position === "static") {
      pin.classList.add(PIN_HOST_CLASS);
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
        clearHoverButton();
      }
    },
    true
  );

  const guard = create({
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
    const lite = readBool(data.pinterestLiteMode, true);
    const dark = readBool(data.pinterestDarkMode, true);
    const pauseVideo = readBool(data.pinterestPauseVideo, true);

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
      const lite = readBool(changes.pinterestLiteMode.newValue, true);
      document.documentElement.classList.toggle(LITE_CLASS, lite);
      guard.setLite(lite);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "pinterestDarkMode")) {
      document.documentElement.classList.toggle(DARK_CLASS, readBool(changes.pinterestDarkMode.newValue, true));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "pinterestPauseVideo")) {
      guard.setPauseVideo(readBool(changes.pinterestPauseVideo.newValue, true));
    }
  });
})();
