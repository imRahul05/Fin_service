import { createContext, useCallback, useContext, useMemo, useState } from "react";

const CopilotContext = createContext({ open: false, openCopilot: () => {}, closeCopilot: () => {}, draft: "" });

/** Lets any button open the AI copilot drawer, optionally with a question filled in. */
export function CopilotProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const openCopilot = useCallback((question = "") => {
    setDraft(typeof question === "string" ? question : "");
    setOpen(true);
  }, []);
  const closeCopilot = useCallback(() => setOpen(false), []);

  const value = useMemo(() => ({ open, setOpen, openCopilot, closeCopilot, draft, setDraft }), [open, openCopilot, closeCopilot, draft]);
  return <CopilotContext.Provider value={value}>{children}</CopilotContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCopilot() {
  return useContext(CopilotContext);
}
