const SETTINGS_MAP = [
  { id: "toggle-reddit-redirect", key: "redditRedirect", defaultVal: true },
  { id: "toggle-reddit-dark", key: "redditDarkMode", defaultVal: true },
  { id: "toggle-reddit-copy", key: "redditCleanCopy", defaultVal: true },
  { id: "toggle-x-lite", key: "xLiteMode", defaultVal: true },
  { id: "toggle-x-clean", key: "xCleanUi", defaultVal: true },
  { id: "toggle-x-video", key: "xPauseVideo", defaultVal: true },
  { id: "toggle-pinterest-lite", key: "pinterestLiteMode", defaultVal: true },
  { id: "toggle-pinterest-dark", key: "pinterestDarkMode", defaultVal: true },
  { id: "toggle-pinterest-video", key: "pinterestPauseVideo", defaultVal: true },
  { id: "toggle-discord-lite", key: "discordLiteMode", defaultVal: true },
  { id: "toggle-discord-clean", key: "discordCleanUi", defaultVal: true },
  { id: "toggle-discord-video", key: "discordPauseVideo", defaultVal: true },
  { id: "toggle-fb-lite", key: "fbLiteMode", defaultVal: true },
  { id: "toggle-fb-clean", key: "fbCleanUi", defaultVal: true },
  { id: "toggle-fb-video", key: "fbPauseVideo", defaultVal: true },
  { id: "toggle-ig-lite", key: "igLiteMode", defaultVal: true },
  { id: "toggle-ig-clean", key: "igCleanUi", defaultVal: true },
  { id: "toggle-ig-video", key: "igPauseVideo", defaultVal: true },
  { id: "toggle-tiktok-lite", key: "tiktokLiteMode", defaultVal: true },
  { id: "toggle-tiktok-clean", key: "tiktokCleanUi", defaultVal: true },
  { id: "toggle-tiktok-video", key: "tiktokPauseVideo", defaultVal: true }
];

let statusTimer = null;

function showStatus(text) {
  const statusEl = document.getElementById("status-msg");
  if (!statusEl) return;
  statusEl.textContent = text;
  if (statusTimer !== null) {
    clearTimeout(statusTimer);
  }
  statusTimer = setTimeout(() => {
    statusTimer = null;
    statusEl.textContent = "";
  }, 1200);
}

document.addEventListener("DOMContentLoaded", async () => {
  const keys = SETTINGS_MAP.map((item) => item.key);
  let stored = {};
  try {
    stored = await chrome.storage.local.get(keys);
  } catch {
    showStatus("Error al leer config");
    return;
  }

  for (const item of SETTINGS_MAP) {
    const checkbox = document.getElementById(item.id);
    if (!checkbox) continue;

    const currentVal = typeof stored[item.key] === "boolean" ? stored[item.key] : item.defaultVal;
    checkbox.checked = currentVal;

    checkbox.addEventListener("change", async () => {
      const nextVal = checkbox.checked;
      try {
        await chrome.storage.local.set({ [item.key]: nextVal });
        showStatus("Guardado");
      } catch {
        checkbox.checked = !nextVal;
        showStatus("Error al guardar");
      }
    });
  }
});
