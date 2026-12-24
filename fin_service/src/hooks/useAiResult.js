import { useCallback, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { getAiCache, getAiCacheInfo } from "@/utils/aiCache";

/** The cache key useFinances clears when the user saves new numbers. */
export function useAiUserId() {
  const { currentUser } = useAuth();
  return currentUser && currentUser.uid !== "guest" ? currentUser.uid : "guest";
}

/**
 * Runs an AI task on demand and remembers the answer.
 * A cached answer for the current inputs (`hash`) shows straight away without
 * a request; an answer written for earlier inputs stays visible, marked stale.
 *
 * `run({ userId, forceRefresh })` must return the Markdown text (AIService functions do).
 */
export function useAiResult({ category, hash, run }) {
  const userId = useAiUserId();
  const [state, setState] = useState({ content: "", hash: null, loading: false, error: "", errorHash: null });

  // Re-read the cache when the inputs change or after a new answer arrives.
  const cached = useMemo(
    () => getAiCache(userId, category, hash),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, category, hash, state.content],
  );
  const savedAt = useMemo(
    () => (cached ? getAiCacheInfo(userId, category, hash).formattedTime : null),
    [cached, userId, category, hash],
  );

  const generate = useCallback(
    async (forceRefresh = false) => {
      setState((s) => ({ ...s, loading: true, error: "" }));
      try {
        const text = await run({ userId, forceRefresh });
        setState({ content: text, hash, loading: false, error: "", errorHash: null });
      } catch (error) {
        setState((s) => ({ ...s, loading: false, errorHash: hash, error: error?.message || "The AI service is not available right now." }));
      }
    },
    [run, userId, hash],
  );

  const content = cached || state.content;
  const stale = !cached && Boolean(state.content) && state.hash !== hash;
  const meta = stale ? "Written for earlier inputs. Regenerate to update." : savedAt ? `Saved ${savedAt}` : undefined;

    // An error belongs to the inputs it was raised for; editing the inputs clears it.
  const error = state.errorHash === hash ? state.error : "";

  return { content, stale, meta, loading: state.loading, error, generate };
}
