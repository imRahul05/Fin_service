import { useState } from "react";
import { Link, NavLink } from "react-router";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ThemeToggle from "./ThemeToggle";

const LINKS = [
  { label: "Features", to: { pathname: "/", hash: "#track" } },
  { label: "How AI helps", to: { pathname: "/", hash: "#ask" } },
  { label: "Privacy", to: { pathname: "/", hash: "#privacy" } },
  { label: "Questions", to: { pathname: "/", hash: "#faq" } },
  { label: "Contact", to: "/contact" },
];

/** Site header for the public pages (landing, contact, 404). */
export default function Navbar() {
  const { currentUser, isGuestMode } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const actions = currentUser
    ? [
        isGuestMode && { label: "Create account", to: "/register", variant: "ghost" },
        { label: isGuestMode ? "Open the app" : "Open dashboard", to: "/dashboard", variant: "primary" },
      ].filter(Boolean)
    : [
        { label: "Sign in", to: "/login", variant: "ghost" },
        { label: "Get started", to: "/register", variant: "primary" },
      ];
  const primary = actions[actions.length - 1];

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-line bg-canvas">
      <div className="mx-auto flex h-full max-w-6xl items-center gap-6 px-5 sm:px-8">
        <Logo />

        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <SiteLink key={link.label} link={link} className="rounded-md px-3 py-2 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink" />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <ThemeToggle className="size-9" />
          <div className="hidden items-center gap-1.5 lg:flex">
            {actions.map((a) => (
              <Button key={a.label} asChild variant={a.variant}>
                <Link to={a.to}>{a.label}</Link>
              </Button>
            ))}
          </div>
          {!open && (
            <Button asChild variant="primary" size="sm" className="h-9 lg:hidden">
              <Link to={primary.to}>{primary.label}</Link>
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {open && (
        <div id="site-menu" className="absolute inset-x-0 top-full border-b border-line bg-canvas px-5 pb-5 pt-2 shadow-md lg:hidden">
          <nav aria-label="Main" className="flex flex-col">
            {LINKS.map((link) => (
              <SiteLink
                key={link.label}
                link={link}
                onClick={close}
                className="flex h-11 items-center border-b border-line text-[15px] text-ink last:border-b-0"
              />
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {actions.map((a) => (
              <Button key={a.label} asChild variant={a.variant === "ghost" ? "secondary" : a.variant} size="lg" className={cn(actions.length === 1 && "col-span-2")}>
                <Link to={a.to} onClick={close}>
                  {a.label}
                </Link>
              </Button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

function SiteLink({ link, className, onClick }) {
  if (typeof link.to === "string") {
    return (
      <NavLink to={link.to} onClick={onClick} className={({ isActive }) => cn(className, "transition-colors", isActive && "text-ink font-medium")}>
        {link.label}
      </NavLink>
    );
  }
  return (
    <Link to={link.to} onClick={onClick} className={cn(className, "transition-colors")}>
      {link.label}
    </Link>
  );
}
