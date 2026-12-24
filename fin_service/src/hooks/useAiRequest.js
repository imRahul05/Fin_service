import { useCallback, useRef, useState } from "react";
import { getAiCacheInfo } from "@/utils/aiCache";

const EMPTY = { text: "", partial: "", loading: false, error: "", generatedAt: null };

/**
 * State for one AI request: the answer, the `partial` answer while it is being
 * written, loading, a safe error message and
 * when the (cached) answer was written. Late answers from an older request
 * are ignored so switching inputs quickly never shows a stale result.
 */
export function useAiRequest(category) {
  const [state, setState] = useState(EMPTY);
  const latest = useRef(0);

  const run = useCallback(
    async ({ request, hash, userId }) => {
      latest.current += 1;
      const id = latest.current;
      setState((s) => ({ ...s, partial: "", loading: true, error: "" }));
      try {
        const text = await request((partial) => {
          if (id === latest.current) setState((s) => ({ ...s, partial }));
        });
        if (id !== latest.current) return;
        const info = hash ? getAiCacheInfo(userId, category, hash) : { cached: false };
        setState({ text, partial: "", loading: false, error: "", generatedAt: info.cached ? info.formattedTime : null });
      } catch (error) {
        if (id !== latest.current) return;
        setState((s) => ({ ...s, partial: "", loading: false, error: error?.message || "Something went wrong. Please try again." }));
      }
    },
    [category],
  );

  const reset = useCallback(() => {
    latest.current += 1;
    setState(EMPTY);
  }, []);

  return { ...state, run, reset };
}

/** True when an answer for these inputs is already saved in this browser. */
export function hasCachedAnswer(userId, category, hash) {
  return getAiCacheInfo(userId, category, hash).cached;
}
