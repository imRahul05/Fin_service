import { useState } from "react";
import { NavLink } from "react-router";
import { LogOut, UserPlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { APP_NAV } from "./nav";
import ThemeToggle from "../common/ThemeToggle";
import { useToast } from "@/components/ui/toast";

export default function AppSidebar() {
  const { currentUser, isGuestMode, logout } = useAuth();
  const { toast } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);
  const name = currentUser?.displayName || currentUser?.email?.split("@")[0] || "Guest";

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      window.location.assign("/login");
    } catch (error) {
      toast({ title: "Couldn't sign you out", description: error.message || "Please try again.", tone: "error" });
      setLoggingOut(false);
    }
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-nav text-nav-ink md:flex" aria-label="Main">
      <div className="flex h-16 items-center px-5">
        <Logo to="/dashboard" inverse />
      </div>

      <nav className="flex-1 space-y-0.5 px-3 pt-2">
        {APP_NAV.map(({ name: label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              cn(
                "flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                isActive ? "bg-nav-2 font-medium text-nav-ink" : "text-nav-ink-2 hover:bg-nav-2/60 hover:text-nav-ink",
              )
            }
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 p-3">
        {isGuestMode && (
          <div className="rounded-lg bg-nav-2 p-3.5">
            <p className="text-[13px] font-medium text-nav-ink">You're exploring as a guest</p>
            <p className="mt-1 text-xs leading-5 text-nav-ink-2">Your numbers stay in this browser. Create an account to keep them.</p>
            <NavLink
              to="/register"
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-nav-ink px-3 text-[13px] font-medium text-nav hover:opacity-90"
            >
              <UserPlus className="size-3.5" aria-hidden="true" />
              Create account
            </NavLink>
          </div>
        )}
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-nav-2 text-xs font-semibold uppercase text-nav-ink">
            {name.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-nav-ink">{name}</p>
            <p className="truncate text-xs text-nav-ink-2">{isGuestMode ? "Guest session" : currentUser?.email}</p>
          </div>
          <ThemeToggle className="text-nav-ink-2 hover:bg-nav-2 hover:text-nav-ink" />
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-md p-2 text-nav-ink-2 hover:bg-nav-2 hover:text-nav-ink"
            aria-label={isGuestMode ? "Leave guest mode" : "Sign out"}
            title={isGuestMode ? "Leave guest mode" : "Sign out"}
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
