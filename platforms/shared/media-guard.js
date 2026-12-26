(() => {
  function readBool(value, fallback = true) {
    return typeof value === "boolean" ? value : fallback;
  }

  /**
   * Crea un controlador ligero compartido para imágenes lazy y bloqueo de autoplay en vídeos.
   * @param {Object} options
   * @param {boolean} [options.preloadNone=false]
   * @param {(img: HTMLImageElement) => void} [options.onImage]
   * @param {(addedNodes: Node[]) => void} [options.onAddedNodes]
   */
  function createMediaGuard(options = {}) {
    const preloadNone = Boolean(options.preloadNone);
    const onImage = typeof options.onImage === "function" ? options.onImage : null;
    const onAddedNodes = typeof options.onAddedNodes === "function" ? options.onAddedNodes : null;

    let liteEnabled = true;
    let pauseVideoEnabled = true;
    const seenImages = new WeakSet();
    const seenVideos = new WeakSet();

    const videoObserver = new IntersectionObserver(
      (entries) => {
        if (!pauseVideoEnabled) return;
        for (const entry of entries) {
          const video = entry.target;
          if (!entry.isIntersecting && !video.paused) {
            video.pause();
          }
        }
      },
      {
        rootMargin: "150px 0px",
        threshold: 0.05
      }
    );

    function processImage(img) {
      if (!liteEnabled || seenImages.has(img)) return;
      seenImages.add(img);
      if (img.loading !== "lazy") img.loading = "lazy";
      if (img.decoding !== "async") img.decoding = "async";
      if (onImage) onImage(img);
    }

    function processVideo(video) {
      if (!pauseVideoEnabled || seenVideos.has(video)) return;
      seenVideos.add(video);
      video.autoplay = false;
      video.removeAttribute("autoplay");
      if (video.dataset.wloUserAllowed !== "1") {
        if (preloadNone) video.preload = "none";
        if (!video.paused) video.pause();
      }
      videoObserver.observe(video);
    }

    function scan(root) {
      if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
      if (root.tagName === "IMG") {
        processImage(root);
      } else if (root.tagName === "VIDEO") {
        processVideo(root);
      }
      if (liteEnabled) {
        for (const img of root.querySelectorAll("img")) {
          processImage(img);
        }
      }
      if (pauseVideoEnabled) {
        for (const video of root.querySelectorAll("video")) {
          processVideo(video);
        }
      }
    }

    const STOP_BOUNDARY_SELECTOR = 'article, main, section, [role="article"], [role="main"], [role="feed"]';

    function findPlayerContainer(target) {
      if (!target || target.nodeType !== Node.ELEMENT_NODE) return null;
      const anchor = target.closest ? target.closest("a[href]") : null;
      if (anchor && !anchor.querySelector("video")) return null;

      let node = target;
      for (let i = 0; i < 6 && node && node !== document.body; i++) {
        if (node.tagName === "VIDEO") return node;
        if (node.matches && node.matches(STOP_BOUNDARY_SELECTOR)) return null;
        if (node.querySelectorAll) {
          const videos = node.querySelectorAll("video");
          if (videos.length === 1) return node;
          if (videos.length > 1) return null;
        }
        node = node.parentElement;
      }
      return null;
    }

    function allowVideoFromEvent(event) {
      if (!pauseVideoEnabled || event.button !== 0) return;
      const playerBox = findPlayerContainer(event.target);
      if (!playerBox) return;

      const targets = playerBox.tagName === "VIDEO" ? [playerBox] : playerBox.querySelectorAll("video");
      for (const v of targets) {
        v.dataset.wloUserAllowed = "1";
        if (preloadNone) v.preload = "auto";
      }
    }

    document.addEventListener("pointerdown", allowVideoFromEvent, true);
    document.addEventListener("click", allowVideoFromEvent, true);
    document.addEventListener(
      "play",
      (event) => {
        if (!pauseVideoEnabled) return;
        const video = event.target;
        if (video instanceof HTMLVideoElement && video.dataset.wloUserAllowed !== "1") {
          video.pause();
        }
      },
      true
    );

    const domObserver = new MutationObserver((mutations) => {
      if (!liteEnabled && !pauseVideoEnabled && !onAddedNodes) return;
      const added = onAddedNodes ? [] : null;
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            scan(node);
            if (added) added.push(node);
          }
        }
      }
      if (added && added.length > 0) {
        onAddedNodes(added);
      }
    });

    function start() {
      const target = document.body || document.documentElement;
      if (!target) return;
      scan(target);
      if (onAddedNodes) onAddedNodes([target]);
      domObserver.observe(target, { childList: true, subtree: true });
    }

    return {
      setLite(enabled) {
        liteEnabled = Boolean(enabled);
        if (liteEnabled && document.body) scan(document.body);
      },
      setPauseVideo(enabled) {
        pauseVideoEnabled = Boolean(enabled);
        if (pauseVideoEnabled && document.body) scan(document.body);
      },
      start
    };
  }

  window.WloMediaGuard = { create: createMediaGuard, readBool };
})();
