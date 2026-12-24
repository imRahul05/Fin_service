import { LayoutGrid, Wallet, ChartColumn, GitBranch, Sparkles, UserRound } from "lucide-react";

/** One list drives the sidebar, the phone tab bar and the page titles. */
export const APP_NAV = [
  { name: "Overview", path: "/dashboard", icon: LayoutGrid },
  { name: "Finances", path: "/finance-input", icon: Wallet },
  { name: "Insights", path: "/analytics", icon: ChartColumn },
  { name: "Scenarios", path: "/scenarios", icon: GitBranch },
  { name: "Advisor", path: "/advisor", icon: Sparkles },
  { name: "Profile", path: "/profile", icon: UserRound, hideOnPhone: true },
];

export const APP_ROUTES = APP_NAV.map((item) => item.path);
