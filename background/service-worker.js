const DEFAULT_SETTINGS = {
  redditRedirect: true,
  redditDarkMode: true,
  redditCleanCopy: true,
  xLiteMode: true,
  xCleanUi: true,
  xPauseVideo: true,
  pinterestLiteMode: true,
  pinterestDarkMode: true,
  pinterestPauseVideo: true,
  discordLiteMode: true,
  discordCleanUi: true,
  discordPauseVideo: true,
  fbLiteMode: true,
  fbCleanUi: true,
  fbPauseVideo: true,
  igLiteMode: true,
  igCleanUi: true,
  igPauseVideo: true,
  tiktokLiteMode: true,
  tiktokCleanUi: true,
  tiktokPauseVideo: true
};

const EXCLUDED_REDDIT_RE = /^\/(?:login|register|account|oauth|media|gallery|poll|chat|appeals|settings|submit|r\/[^/]+\/s)(?:\/|$)/i;
const ALLOWED_PIN_DOWNLOAD_HOST_RE = /(?:^|\.)pinimg\.com$/i;

/**
 * Sincroniza el estado del ruleset de redirección de Reddit con storage.
 * @param {boolean} enabled
 */
async function syncRedditRuleset(enabled) {
  const isEnabled = Boolean(enabled);
  try {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: isEnabled ? ["reddit_redirect"] : [],
      disableRulesetIds: isEnabled ? [] : ["reddit_redirect"]
    });
  } catch (err) {
    console.error("[WLO] Error al actualizar ruleset:", err);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  try {
    const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
    const merged = { ...DEFAULT_SETTINGS, ...stored };
    await chrome.storage.local.set(merged);
    await syncRedditRuleset(merged.redditRedirect);
  } catch (err) {
    console.error("[WLO] Error en inicialización:", err);
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;
  if (Object.prototype.hasOwnProperty.call(changes, "redditRedirect")) {
    syncRedditRuleset(changes.redditRedirect.newValue);
  }
});

const REDDIT_NAV_FILTER = {
  url: [
    { hostEquals: "www.reddit.com" },
    { hostEquals: "reddit.com" }
  ]
};

async function handleRedditNavigation(details) {
  if (details.frameId !== 0) return;

  let url;
  try {
    url = new URL(details.url);
  } catch {
    return;
  }

  if (url.hostname !== "www.reddit.com" && url.hostname !== "reddit.com") return;
  if (EXCLUDED_REDDIT_RE.test(url.pathname)) return;

  try {
    const stored = await chrome.storage.local.get(["redditRedirect"]);
    const enabled = typeof stored.redditRedirect === "boolean" ? stored.redditRedirect : true;
    if (!enabled) return;

    url.hostname = "old.reddit.com";
    await chrome.tabs.update(details.tabId, { url: url.toString() });
  } catch (err) {
    console.error("[WLO] Error en redirección webNavigation:", err);
  }
}

chrome.webNavigation.onBeforeNavigate.addListener(handleRedditNavigation, REDDIT_NAV_FILTER);
chrome.webNavigation.onHistoryStateUpdated.addListener(handleRedditNavigation, REDDIT_NAV_FILTER);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== "wloDownloadImage" || typeof message.url !== "string") {
    return false;
  }

  try {
    const parsed = new URL(message.url);
    if (parsed.protocol !== "https:" || !ALLOWED_PIN_DOWNLOAD_HOST_RE.test(parsed.hostname)) {
      sendResponse({ ok: false, error: "URL no permitida" });
      return false;
    }

    chrome.downloads.download({ url: parsed.toString() }, (downloadId) => {
      if (chrome.runtime.lastError) {
        sendResponse({ ok: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ ok: true, downloadId });
      }
    });
    return true;
  } catch {
    sendResponse({ ok: false, error: "URL inválida" });
    return false;
  }
});
