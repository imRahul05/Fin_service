import { useState } from "react";
import { useNavigate } from "react-router";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/tabs";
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

export default function Profile() {
  const { currentUser, isGuestMode, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [leaving, setLeaving] = useState(false);
  const isAccount = Boolean(currentUser && !isGuestMode && currentUser.uid !== "guest");

  const signOut = async () => {
    setLeaving(true);
    try {
      await logout();
      navigate("/", { replace: true });
    } catch {
      toast({ title: "Couldn't sign you out", description: "Please try again.", tone: "error" });
      setLeaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Profile" description="Your account, preferences and how FinSage looks." />

      {isAccount ? <AccountSection /> : <GuestSection />}
      {isAccount && <PreferencesSection uid={currentUser.uid} />}

      <SettingsSection title="Appearance" description="Saved on this device.">
        <SettingsRow label="Theme" hint="System follows your device's light or dark setting.">
          <Segmented aria-label="Theme" value={theme} onChange={setTheme} options={THEMES} className="flex w-fit sm:ml-auto" />
        </SettingsRow>
      </SettingsSection>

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
    </div>
  );
}
