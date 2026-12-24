import { NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { APP_NAV } from "./nav";

export default function MobileTabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {APP_NAV.filter((item) => !item.hideOnPhone).map(({ name, path, icon: Icon }) => (
          <li key={path}>
            <NavLink
              to={path}
              className={({ isActive }) =>
                cn("flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium", isActive ? "text-ink" : "text-ink-3")
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn("size-5", isActive && "stroke-[2.25]")} aria-hidden="true" />
                  {name}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
