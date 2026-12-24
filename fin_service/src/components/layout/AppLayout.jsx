import AppSidebar from "./AppSidebar";
import AppHeader from "./AppHeader";
import MobileTabBar from "./MobileTabBar";

/** Signed-in shell: dark sidebar on desktop, top bar and tab bar on phones. */
export default function AppLayout({ children }) {
  return (
    <div className="min-h-dvh bg-canvas md:pl-60">
      <AppSidebar />
      <div className="flex min-h-dvh min-w-0 flex-col">
        <AppHeader />
        <main id="main" className="mx-auto w-full max-w-[1240px] flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 lg:px-8 lg:pt-7">
          {children}
        </main>
      </div>
      <MobileTabBar />
    </div>
  );
}
