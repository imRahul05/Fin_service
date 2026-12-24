import { useState } from "react";
import { useSearchParams } from "react-router";
import { LogOut, Monitor, Moon, Palette, SlidersHorizontal, Sun, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { AppPage } from "@/components/ui/app-page";
import { Button } from "@/components/ui/button";
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { AccountSection, GuestSection } from "@/components/profile/AccountSection";
import { PreferencesSection } from "@/components/profile/PreferencesSection";
import { SettingsRow, SettingsSection } from "@/components/profile/SettingsSection";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
].map(({ value, label, icon: Icon }) => ({
  value,
  label: (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  ),
}));

// Underline tabs on phones; a vertical list of sections beside the content on desktop.
const navList = "lg:flex-col lg:items-stretch lg:gap-0.5 lg:overflow-visible lg:border-b-0";
const navItem =
  "lg:mb-0 lg:h-9 lg:justify-start lg:gap-2.5 lg:rounded-md lg:border-b-0 lg:px-3 lg:text-ink-2 lg:hover:bg-surface-2 lg:hover:text-ink lg:data-[state=active]:bg-surface lg:data-[state=active]:text-ink lg:data-[state=active]:shadow-xs lg:data-[state=active]:ring-1 lg:data-[state=active]:ring-line";

export default function Profile() {
  const { currentUser, isGuestMode, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const [leaving, setLeaving] = useState(false);
  const isAccount = Boolean(currentUser && !isGuestMode && currentUser.uid !== "guest");

  const sections = [
    { id: "account", label: "Account", icon: UserRound },
    ...(isAccount ? [{ id: "preferences", label: "Preferences", icon: SlidersHorizontal }] : []),
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "session", label: isAccount ? "Session" : "Guest session", short: "Session", icon: LogOut },
  ];
  const active = sections.some((s) => s.id === params.get("section")) ? params.get("section") : "account";
  const choose = (id) => setParams(id === "account" ? {} : { section: id }, { replace: true });

  const signOut = async () => {
    setLeaving(true);
    try {
      await logout();
      window.location.assign("/");
    } catch (error) {
      toast({ title: "Couldn't sign you out", description: error.message || "Please try again.", tone: "error" });
      setLeaving(false);
    }
  };

  return (
    <AppPage title="Profile" description="Your account, preferences and how FinSage looks.">
      <Tabs value={active} onValueChange={choose} className="grid gap-5 lg:grid-cols-[220px_minmax(0,720px)] lg:items-start lg:gap-8">
        <TabsList aria-label="Profile sections" className={`-mx-4 px-4 sm:mx-0 sm:px-0 ${navList}`}>
          {sections.map(({ id, label, short, icon: Icon }) => (
            <TabsTrigger key={id} value={id} className={navItem}>
              <Icon className="hidden lg:block" aria-hidden="true" />
              {short ? (
                <>
                  <span className="lg:hidden">{short}</span>
                  <span className="hidden lg:inline">{label}</span>
                </>
              ) : (
                label
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Sections stay mounted so unsaved edits survive switching. */}
        <div className="min-w-0">
          <TabsContent value="account" forceMount className="data-[state=inactive]:hidden">
            {isAccount ? <AccountSection /> : <GuestSection />}
          </TabsContent>

          {isAccount && (
            <TabsContent value="preferences" forceMount className="data-[state=inactive]:hidden">
              <PreferencesSection uid={currentUser.uid} />
            </TabsContent>
          )}

          <TabsContent value="appearance" forceMount className="data-[state=inactive]:hidden">
            <SettingsSection title="Appearance" description="Saved on this device.">
              <SettingsRow label="Theme" hint="System follows your device's light or dark setting.">
                <Segmented aria-label="Theme" value={theme} onChange={setTheme} options={THEMES} className="flex w-fit sm:ml-auto" />
              </SettingsRow>
            </SettingsSection>
          </TabsContent>

          <TabsContent value="session" forceMount className="data-[state=inactive]:hidden">
            <SettingsSection title={isAccount ? "Session" : "Guest session"}>
              <SettingsRow
                inline
                label={isAccount ? "Sign out" : "Leave guest mode"}
                hint={
                  isAccount
                    ? "Sign out of FinSage on this device."
                    : "Your guest numbers stay in this browser until you clear its data."
                }
              >
                <Button variant="danger" onClick={signOut} loading={leaving}>
                  <LogOut aria-hidden="true" />
                  {isAccount ? "Sign out" : "Leave"}
                </Button>
              </SettingsRow>
            </SettingsSection>
          </TabsContent>
        </div>
      </Tabs>
    </AppPage>
  );
}
