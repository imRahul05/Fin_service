import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Plus, Search, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCopilot } from "@/context/CopilotContext";
import { LogoMark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { APP_NAV } from "./nav";

const SHORTCUTS = [
  { words: ["insight", "analytic", "chart", "spend", "subscription"], path: "/analytics" },
  { words: ["scenario", "tax", "fire", "simulat", "what if"], path: "/scenarios" },
  { words: ["income", "expense", "salary", "loan", "invest", "add", "receipt"], path: "/finance-input" },
  { words: ["advisor", "ask", "ai", "plan"], path: "/advisor" },
  { words: ["profile", "setting", "account"], path: "/profile" },
];

export default function AppHeader() {
  const { currentUser } = useAuth();
  const { openCopilot } = useCopilot();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  const current = APP_NAV.find((item) => pathname.startsWith(item.path));
  const initial = (currentUser?.displayName || currentUser?.email || "G").slice(0, 1).toUpperCase();

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (event) => {
    event.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit = SHORTCUTS.find((s) => s.words.some((w) => q.includes(w)));
    if (hit) navigate(hit.path);
    else openCopilot(query.trim());
    setQuery("");
    inputRef.current?.blur();
  };

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1240px] items-center gap-3 px-4 sm:px-6 md:h-16 lg:px-8">
        <Link to="/dashboard" className="text-ink md:hidden" aria-label="FinSage overview">
          <LogoMark className="[--logo-stroke:var(--ink-inverse)]" />
        </Link>
        <p className="text-[15px] font-semibold md:hidden">{current?.name}</p>

        <form onSubmit={submit} className="relative hidden max-w-md flex-1 md:block" role="search">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Go to a page or ask a question"
            aria-label="Go to a page or ask a question"
            className="h-9 w-full rounded-md border border-line bg-surface pl-9 pr-14 text-sm text-ink shadow-xs outline-none placeholder:text-ink-3 focus:border-accent focus:ring-3 focus:ring-ring"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line bg-surface-2 px-1.5 font-mono text-[11px] text-ink-3">
            ⌘K
          </kbd>
        </form>

        <div className="ml-auto flex items-center gap-2">
          <Button variant="ai" size="sm" onClick={() => openCopilot()} aria-label="Ask FinSage">
            <Sparkles aria-hidden="true" />
            <span className="hidden sm:inline">Ask FinSage</span>
          </Button>
          <Button asChild variant="primary" size="sm" className="hidden sm:inline-flex">
            <Link to="/finance-input">
              <Plus aria-hidden="true" />
              Add entry
            </Link>
          </Button>
          <Link
            to="/profile"
            className="flex size-8 items-center justify-center rounded-full bg-surface-3 text-xs font-semibold text-ink md:hidden"
            aria-label="Profile"
          >
            {initial}
          </Link>
        </div>
      </div>
    </header>
  );
}
