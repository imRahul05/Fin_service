const RELOAD_KEY = "finsage_chunk_reload_at";
const RELOAD_GAP_MS = 60_000;
const REFRESH_TIMEOUT_MS = 8_000;

/**
 * Handles a page chunk that failed to load, which happens around a deploy: the
 * file is gone, or the browser cached a bad response for it. Refetches this
 * app's assets past the HTTP cache, then reloads. Does this at most once a
 * minute, so a lasting failure surfaces instead of looping.
 */
export async function recoverFromChunkError(event, { origin, now, storage, loadedUrls, fetchImpl, reload }) {
  try {
    const last = storage.getItem(RELOAD_KEY);
    if (last !== null && now - Number(last) < RELOAD_GAP_MS) return;
    storage.setItem(RELOAD_KEY, String(now));
  } catch {
    return; // Without storage a reload loop can't be ruled out.
  }

  const failedUrl = /https?:\/\/\S+/.exec(event.payload?.message || "")?.[0];
  const urls = new Set([failedUrl, ...loadedUrls].filter((url) => url?.startsWith(`${origin}/assets/`)));
  const signal = AbortSignal.timeout(REFRESH_TIMEOUT_MS);
  await Promise.allSettled([...urls].map((url) => fetchImpl(url, { cache: "reload", signal })));
  reload();
}

export function installChunkRecovery() {
  window.addEventListener("vite:preloadError", (event) => {
    recoverFromChunkError(event, {
      origin: window.location.origin,
      now: Date.now(),
      storage: window.sessionStorage,
      loadedUrls: performance.getEntriesByType("resource").map((entry) => entry.name),
      fetchImpl: (url, options) => fetch(url, options),
      reload: () => window.location.reload(),
    });
  });
}
