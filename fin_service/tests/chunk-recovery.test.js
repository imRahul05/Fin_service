import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { recoverFromChunkError } from "../src/lib/chunkRecovery.js";

const origin = "https://app.example";

function setup({ lastReload } = {}) {
  const store = new Map(lastReload === undefined ? [] : [["finsage_chunk_reload_at", String(lastReload)]]);
  return {
    origin,
    now: 100_000,
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    loadedUrls: [`${origin}/assets/index-a.js`, `${origin}/api/ai/generate`, "https://other.example/assets/x.js"],
    fetchImpl: vi.fn(async () => new Response("")),
    reload: vi.fn(),
  };
}
const failure = () => ({
  payload: new TypeError(`Failed to fetch dynamically imported module: ${origin}/assets/Dashboard-b.js`),
});

describe("chunk load recovery", () => {
  it("refreshes this app's cached assets, including the failed one, then reloads", async () => {
    const deps = setup();
    await recoverFromChunkError(failure(), deps);

    expect(deps.fetchImpl.mock.calls.map(([url]) => url).sort()).toEqual([
      `${origin}/assets/Dashboard-b.js`,
      `${origin}/assets/index-a.js`,
    ]);
    expect(deps.fetchImpl.mock.calls[0][1]).toMatchObject({ cache: "reload" });
    expect(deps.reload).toHaveBeenCalledOnce();
  });

  it("still reloads when refreshing an asset fails", async () => {
    const deps = setup();
    deps.fetchImpl.mockRejectedValue(new Error("offline"));
    await recoverFromChunkError(failure(), deps);
    expect(deps.reload).toHaveBeenCalledOnce();
  });

  it("does not reload again straight after a reload", async () => {
    const deps = setup({ lastReload: 95_000 });
    await recoverFromChunkError(failure(), deps);
    expect(deps.reload).not.toHaveBeenCalled();
  });
});

describe("Vercel page rewrite", () => {
  const { rewrites } = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const page = new RegExp(`^${rewrites[0].source}$`);

  it("serves the app for pages but not for missing assets or API routes", () => {
    expect(page.test("/dashboard")).toBe(true);
    expect(page.test("/")).toBe(true);
    expect(page.test("/assets/Dashboard-old.js")).toBe(false);
    expect(page.test("/api/ai/generate")).toBe(false);
  });
});
