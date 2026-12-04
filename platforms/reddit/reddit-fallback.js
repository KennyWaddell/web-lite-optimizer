(() => {
  const EXCLUDED_RE = /^\/(?:login|register|account|oauth|media|gallery|poll|chat|appeals|settings|submit|r\/[^/]+\/s)(?:\/|$)/i;

  if (EXCLUDED_RE.test(window.location.pathname)) return;

  chrome.storage.local.get(["redditRedirect"], (data) => {
    const enabled = typeof data.redditRedirect === "boolean" ? data.redditRedirect : true;
    if (!enabled) return;

    const target = `https://old.reddit.com${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.location.replace(target);
  });
})();
