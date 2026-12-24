import AppSidebar from "./AppSidebar";
import AppHeader from "./AppHeader";
import MobileTabBar from "./MobileTabBar";

/**
 * Signed-in shell: dark sidebar on desktop, top bar and tab bar on phones.
 * On desktop ("fit" screens) the shell is exactly one window tall: pages fill
 * <main> and long content scrolls inside its own panel, never the whole page.
 */
export default function AppLayout({ children }) {
  return (
    <div className="min-h-dvh bg-canvas md:pl-60 fit:h-dvh fit:overflow-hidden">
      <AppSidebar />
      <div className="flex min-h-dvh min-w-0 flex-col fit:h-dvh">
        <AppHeader />
        <main
          id="main"
          className="mx-auto w-full max-w-[1480px] flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 lg:px-8 fit:min-h-0 fit:overflow-y-auto fit:pb-6 fit:pt-5"
        >
          {children}
        </main>
      </div>
      <MobileTabBar />
    </div>
  );
}
