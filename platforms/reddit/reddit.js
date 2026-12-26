(() => {
  const DARK_CLASS = "wlo-reddit-dark";
  const COPY_BTN_ID = "wlo-clean-copy-btn";
  const LIGHTBOX_ID = "wlo-lightbox";
  const EXCLUDED_RE = /^\/(?:login|register|account|oauth|media|gallery|poll|chat|appeals|settings|submit|r\/[^/]+\/s)(?:\/|$)/i;
  const IMAGE_EXT_RE = /\.(?:jpe?g|png|webp|gif)(?:\?.*)?$/i;
  const TRUSTED_IMG_HOSTS = new Set([
    "i.redd.it",
    "preview.redd.it",
    "external-preview.redd.it",
    "i.imgur.com"
  ]);

  let redirectEnabled = true;
  let darkEnabled = true;
  let lastLightboxTrigger = null;

  function readBool(value, fallback = true) {
    return typeof value === "boolean" ? value : fallback;
  }

  function syncSubredditStylesheet(disableCustom) {
    const sheets = document.querySelectorAll(
      'link[title="applied_subreddit_stylesheet"], style[title="applied_subreddit_stylesheet"]'
    );
    for (const el of sheets) {
      el.disabled = Boolean(disableCustom);
    }
  }

  function applyDarkMode(enabled) {
    darkEnabled = Boolean(enabled);
    document.documentElement.classList.toggle(DARK_CLASS, darkEnabled);
    syncSubredditStylesheet(darkEnabled);
  }

  function buildCleanUrl(rawHref) {
    try {
      const url = new URL(rawHref);
      if (url.hostname === "old.reddit.com") {
        url.hostname = "www.reddit.com";
      }
      return url.toString();
    } catch {
      return rawHref;
    }
  }

  function isTrustedImageUrl(rawHref) {
    try {
      const url = new URL(rawHref, window.location.href);
      if (url.protocol !== "https:") return null;
      if (TRUSTED_IMG_HOSTS.has(url.hostname) && IMAGE_EXT_RE.test(url.pathname)) {
        return url.toString();
      }
    } catch {
      return null;
    }
    return null;
  }

  function isGalleryPost(thing) {
    const titleLink = thing.querySelector("a.title[href]");
    if (!titleLink) return false;
    try {
      const url = new URL(titleLink.href, window.location.href);
      return url.hostname.endsWith("reddit.com") && url.pathname.startsWith("/gallery/");
    } catch {
      return false;
    }
  }

  function isVideoPost(thing) {
    if (thing.querySelector(".reddit-video-player-root, .expando video")) return true;
    const titleLink = thing.querySelector("a.title[href]");
    if (!titleLink) return false;
    try {
      const url = new URL(titleLink.href, window.location.href);
      return url.hostname === "v.redd.it";
    } catch {
      return false;
    }
  }

  function collectPostImages(thing) {
    const urls = [];
    const seen = new Set();

    const addIfValid = (rawHref) => {
      const clean = isTrustedImageUrl(rawHref);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        urls.push(clean);
      }
    };

    const galleryLinks = thing.querySelectorAll("a.gallery-item-thumbnail-link[href]");
    for (const link of galleryLinks) {
      addIfValid(link.href);
    }

    const titleLink = thing.querySelector("a.title[href]");
    if (titleLink) addIfValid(titleLink.href);

    return urls;
  }

  function mountCleanCopyButton() {
    if (document.getElementById(COPY_BTN_ID)) return;

    const btn = document.createElement("button");
    btn.id = COPY_BTN_ID;
    btn.type = "button";
    btn.textContent = "Copiar www";
    btn.title = "Copiar enlace como www.reddit.com";

    let copyResetTimer = null;

    btn.addEventListener("click", async () => {
      const cleanUrl = buildCleanUrl(window.location.href);
      try {
        await navigator.clipboard.writeText(cleanUrl);
        btn.textContent = "Copiado";
      } catch {
        btn.textContent = "Error";
      }
      if (copyResetTimer !== null) clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => {
        copyResetTimer = null;
        btn.textContent = "Copiar www";
      }, 1500);
    });

    const headerRight = document.getElementById("header-bottom-right");
    if (headerRight) {
      headerRight.appendChild(btn);
      return;
    }

    if (document.body) {
      btn.style.position = "fixed";
      btn.style.bottom = "12px";
      btn.style.right = "12px";
      btn.style.zIndex = "9999";
      document.body.appendChild(btn);
    }
  }

  function removeCleanCopyButton() {
    const existing = document.getElementById(COPY_BTN_ID);
    if (existing) existing.remove();
  }

  function syncCleanCopy(enabled) {
    if (!enabled) {
      removeCleanCopyButton();
      return;
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountCleanCopyButton, { once: true });
    } else {
      mountCleanCopyButton();
    }
  }

  function closeLightbox(restoreFocus = true) {
    document.documentElement.classList.remove("wlo-lightbox-open");
    const box = document.getElementById(LIGHTBOX_ID);
    if (box) {
      const placeholder = document.querySelector(".wlo-video-placeholder");
      const movedPlayer = box.querySelector(".wlo-video-wrap > *");
      if (placeholder && movedPlayer && placeholder.parentNode) {
        placeholder.parentNode.replaceChild(movedPlayer, placeholder);
      }
      box.remove();
    }

    if (restoreFocus && lastLightboxTrigger && lastLightboxTrigger.isConnected) {
      lastLightboxTrigger.focus();
    }
    if (restoreFocus) {
      lastLightboxTrigger = null;
    }
  }

  function createToolBtn(label, title, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.title = title;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick();
    });
    return btn;
  }

  function createLightboxShell({ ariaLabel, onWheelDelta, shouldCloseStage }) {
    const overlay = document.createElement("div");
    overlay.id = LIGHTBOX_ID;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", ariaLabel);

    const toolbar = document.createElement("div");
    toolbar.id = "wlo-lightbox-toolbar";
    toolbar.addEventListener("click", (e) => e.stopPropagation());

    const stage = document.createElement("div");
    stage.id = "wlo-lightbox-stage";

    const info = document.createElement("span");
    info.id = "wlo-lightbox-info";

    overlay.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        onWheelDelta(e.deltaY < 0 ? 0.15 : -0.15);
      },
      { passive: false, capture: true }
    );

    const closeBtn = createToolBtn("×", "Cerrar (Esc)", closeLightbox);
    closeBtn.id = "wlo-lightbox-close";

    stage.addEventListener("click", (e) => {
      if (shouldCloseStage && !shouldCloseStage()) return;
      if (e.target === stage) closeLightbox();
    });
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeLightbox();
    });

    const mount = () => {
      overlay.appendChild(toolbar);
      overlay.appendChild(closeBtn);
      overlay.appendChild(stage);
      document.documentElement.classList.add("wlo-lightbox-open");
      document.body.appendChild(overlay);
      closeBtn.focus();
    };

    return { toolbar, stage, info, mount };
  }

  function openLightbox(images) {
    if (!images || images.length === 0) return;
    closeLightbox(false);

    let index = 0;
    let zoomScale = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let didDrag = false;
    let startX = 0;
    let startY = 0;

    const img = document.createElement("img");
    img.alt = "Vista ampliada";
    img.draggable = false;

    const applyTransform = () => {
      const zoomed = zoomScale > 1.01;
      stage.classList.toggle("is-zoomed", zoomed);
      if (!zoomed) {
        zoomScale = 1;
        panX = 0;
        panY = 0;
        img.style.transform = "";
        info.textContent = images.length > 1 ? `${index + 1}/${images.length} · Ajustada` : "Ajustada";
      } else {
        img.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`;
        const pct = Math.round(zoomScale * 100);
        info.textContent = images.length > 1 ? `${index + 1}/${images.length} · ${pct}%` : `${pct}%`;
      }
    };

    const setZoom = (nextScale) => {
      zoomScale = Math.min(4, Math.max(1, Number(nextScale.toFixed(2))));
      applyTransform();
    };

    const showImage = (nextIdx) => {
      index = (nextIdx + images.length) % images.length;
      zoomScale = 1;
      panX = 0;
      panY = 0;
      img.src = images[index];
      applyTransform();
    };

    const { toolbar, stage, info, mount } = createLightboxShell({
      ariaLabel: "Visor de imágenes",
      onWheelDelta: (delta) => setZoom(zoomScale + delta)
    });

    img.addEventListener("load", applyTransform);

    img.addEventListener("pointerdown", (e) => {
      if (zoomScale <= 1.01 || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      didDrag = false;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      stage.classList.add("is-dragging");
      try {
        img.setPointerCapture(e.pointerId);
      } catch {
        // El puntero puede haber terminado antes de capturar
      }
    });

    img.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const nextX = e.clientX - startX;
      const nextY = e.clientY - startY;
      if (Math.abs(nextX - panX) > 3 || Math.abs(nextY - panY) > 3) {
        didDrag = true;
      }
      panX = nextX;
      panY = nextY;
      img.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove("is-dragging");
      try {
        if (img.hasPointerCapture(e.pointerId)) {
          img.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignorar si la captura ya no está activa
      }
    };

    img.addEventListener("pointerup", endDrag);
    img.addEventListener("pointercancel", endDrag);

    img.addEventListener("click", (e) => {
      e.stopPropagation();
      if (didDrag) {
        didDrag = false;
        return;
      }
      setZoom(zoomScale > 1.01 ? 1 : 2);
    });

    if (images.length > 1) {
      toolbar.appendChild(createToolBtn("‹", "Imagen anterior", () => showImage(index - 1)));
      toolbar.appendChild(createToolBtn("›", "Siguiente imagen", () => showImage(index + 1)));
    }

    toolbar.appendChild(createToolBtn("−", "Alejar", () => setZoom(zoomScale - 0.25)));
    toolbar.appendChild(createToolBtn("Ajustar", "Ajustar a pantalla", () => setZoom(1)));
    toolbar.appendChild(createToolBtn("2x", "Zoom 200%", () => setZoom(2)));
    toolbar.appendChild(createToolBtn("+", "Acercar", () => setZoom(zoomScale + 0.25)));
    toolbar.appendChild(info);

    stage.appendChild(img);
    mount();
    showImage(0);
  }

  function openVideoLightbox(playerEl) {
    if (!playerEl || !playerEl.parentNode) return;
    closeLightbox(false);

    let zoomScale = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let didDrag = false;
    let startX = 0;
    let startY = 0;

    const placeholder = document.createElement("div");
    placeholder.className = "wlo-video-placeholder";
    playerEl.parentNode.replaceChild(placeholder, playerEl);

    const wrap = document.createElement("div");
    wrap.className = "wlo-video-wrap";
    wrap.appendChild(playerEl);

    const applyTransform = () => {
      const zoomed = zoomScale > 1.01;
      const moved = zoomed || panX !== 0 || panY !== 0;
      stage.classList.toggle("is-zoomed", zoomed);
      if (!zoomed) {
        zoomScale = 1;
      }
      if (!moved) {
        wrap.style.transform = "";
      } else {
        wrap.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`;
      }
      info.textContent = zoomed ? `Video · ${Math.round(zoomScale * 100)}%` : "Video · Ajustado";
    };

    const setZoom = (nextScale, resetPan = false) => {
      zoomScale = Math.min(3, Math.max(1, Number(nextScale.toFixed(2))));
      if (resetPan) {
        panX = 0;
        panY = 0;
      }
      applyTransform();
    };

    const { toolbar, stage, info, mount } = createLightboxShell({
      ariaLabel: "Visor de vídeo",
      onWheelDelta: (delta) => setZoom(zoomScale + delta),
      shouldCloseStage: () => {
        if (didDrag) {
          didDrag = false;
          return false;
        }
        return true;
      }
    });

    stage.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest("button, input, a, [role='slider']")) return;
      isDragging = true;
      didDrag = false;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
    });

    stage.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const nextX = e.clientX - startX;
      const nextY = e.clientY - startY;
      if (!didDrag && (Math.abs(nextX - panX) > 4 || Math.abs(nextY - panY) > 4)) {
        didDrag = true;
        stage.classList.add("is-dragging");
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          // El puntero puede haber terminado antes de capturar
        }
      }
      if (!didDrag) return;
      panX = nextX;
      panY = nextY;
      wrap.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`;
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove("is-dragging");
      try {
        if (stage.hasPointerCapture(e.pointerId)) {
          stage.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignorar si la captura ya no está activa
      }
    };

    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    toolbar.appendChild(createToolBtn("−", "Alejar", () => setZoom(zoomScale - 0.25)));
    toolbar.appendChild(createToolBtn("Ajustar", "Ajustar y centrar", () => setZoom(1, true)));
    toolbar.appendChild(createToolBtn("2x", "Zoom 200%", () => setZoom(2)));
    toolbar.appendChild(createToolBtn("+", "Acercar", () => setZoom(zoomScale + 0.25)));
    toolbar.appendChild(info);

    stage.appendChild(wrap);
    mount();
    applyTransform();
  }

  function findVideoPlayer(thing) {
    return thing.querySelector(".media-preview-content.video-player, .reddit-video-player-root, .expando video");
  }

  function expandAndOpenVideo(thing, triggerBtn) {
    const existing = findVideoPlayer(thing);
    if (existing) {
      lastLightboxTrigger = triggerBtn || null;
      openVideoLightbox(existing);
      return;
    }

    const expandoBtn = thing.querySelector(".expando-button");
    if (expandoBtn) expandoBtn.click();

    let attempts = 0;
    const pollPlayer = () => {
      if (document.getElementById(LIGHTBOX_ID)) return;
      const player = findVideoPlayer(thing);
      if (player) {
        lastLightboxTrigger = triggerBtn || null;
        openVideoLightbox(player);
        return;
      }
      attempts += 1;
      if (attempts < 10) {
        setTimeout(pollPlayer, 80);
      }
    };
    setTimeout(pollPlayer, 80);
  }

  function enhanceRedditPosts() {
    syncSubredditStylesheet(darkEnabled);

    const things = document.querySelectorAll(".thing.link, .thing.comment");
    for (const thing of things) {
      const buttonsList = thing.querySelector("ul.flat-list.buttons");
      if (!buttonsList || buttonsList.querySelector(".wlo-expand-item")) continue;

      const images = collectPostImages(thing);
      const gallery = isGalleryPost(thing);
      const video = images.length === 0 && isVideoPost(thing);
      if (images.length === 0 && !gallery && !video) continue;

      if (redirectEnabled) {
        const postLink = thing.querySelector("a.comments[href], a.bylink[href]");
        const titleLink = thing.querySelector("a.title[href]");
        const thumbLink = thing.querySelector("a.thumbnail[href]");
        if (postLink) {
          if (titleLink) titleLink.href = postLink.href;
          if (thumbLink) thumbLink.href = postLink.href;
        }
      }

      if (images.length > 0) {
        const li = document.createElement("li");
        li.className = "wlo-expand-item";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wlo-expand-btn";
        btn.textContent = images.length > 1 ? `ampliar (${images.length})` : "ampliar";
        btn.addEventListener("click", () => {
          lastLightboxTrigger = btn;
          openLightbox(images);
        });

        li.appendChild(btn);
        buttonsList.appendChild(li);
      } else if (video) {
        const li = document.createElement("li");
        li.className = "wlo-expand-item";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wlo-expand-btn";
        btn.textContent = "ampliar video";
        btn.addEventListener("click", () => expandAndOpenVideo(thing, btn));

        li.appendChild(btn);
        buttonsList.appendChild(li);
      }
    }
  }

  document.addEventListener("keydown", (e) => {
    const box = document.getElementById(LIGHTBOX_ID);
    if (!box) return;
    if (e.key === "Escape") {
      closeLightbox();
    } else if (e.key === "ArrowLeft") {
      box.querySelector('#wlo-lightbox-toolbar button[title="Imagen anterior"]')?.click();
    } else if (e.key === "ArrowRight") {
      box.querySelector('#wlo-lightbox-toolbar button[title="Siguiente imagen"]')?.click();
    }
  });

  document.addEventListener(
    "click",
    (event) => {
      if (!redirectEnabled) return;
      const anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      if (!anchor) return;

      try {
        const url = new URL(anchor.href, window.location.href);
        if (
          (url.hostname === "www.reddit.com" || url.hostname === "reddit.com") &&
          !EXCLUDED_RE.test(url.pathname)
        ) {
          url.hostname = "old.reddit.com";
          anchor.href = url.toString();
        }
      } catch {
        // Ignorar URLs malformadas
      }
    },
    true
  );

  chrome.storage.local.get(["redditRedirect", "redditDarkMode", "redditCleanCopy"], (data) => {
    redirectEnabled = readBool(data.redditRedirect, true);
    const isDark = readBool(data.redditDarkMode, true);
    const copyEnabled = readBool(data.redditCleanCopy, true);
    applyDarkMode(isDark);
    syncCleanCopy(copyEnabled);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", enhanceRedditPosts, { once: true });
    } else {
      enhanceRedditPosts();
    }
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (Object.prototype.hasOwnProperty.call(changes, "redditRedirect")) {
      redirectEnabled = readBool(changes.redditRedirect.newValue, true);
    }
    if (Object.prototype.hasOwnProperty.call(changes, "redditDarkMode")) {
      applyDarkMode(readBool(changes.redditDarkMode.newValue, true));
    }
    if (Object.prototype.hasOwnProperty.call(changes, "redditCleanCopy")) {
      syncCleanCopy(readBool(changes.redditCleanCopy.newValue, true));
    }
  });
})();
