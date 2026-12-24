import { useEffect, useState } from "react";
import { apiRequest } from "@/config/api.config";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Notice, Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/utils/financialUtils";
import { SettingsRow, SettingsSection } from "./SettingsSection";

const RISK = [
  { value: "conservative", label: "Conservative: protect what I have" },
  { value: "moderate", label: "Moderate: balance growth and safety" },
  { value: "aggressive", label: "Aggressive: grow faster, accept swings" },
];
const GOALS = [
  { value: "retirement", label: "Retirement" },
  { value: "education", label: "Education" },
  { value: "home", label: "Buying a home" },
  { value: "wealth", label: "Building wealth" },
];
const MAX_TARGET = 100_000_000;
const DEFAULTS = {
  emailNotifications: true,
  financialPreferences: { riskTolerance: "moderate", investmentGoals: "retirement", savingsTarget: 10000 },
};

const pick = (value, options, fallback) => (options.some((o) => o.value === value) ? value : fallback);

/** Keep only the preference fields the app supports, with safe values. */
function clean(data = {}) {
  const fp = data.financialPreferences || {};
  const target = Math.round(Number(fp.savingsTarget));
  return {
    emailNotifications: typeof data.emailNotifications === "boolean" ? data.emailNotifications : DEFAULTS.emailNotifications,
    financialPreferences: {
      riskTolerance: pick(fp.riskTolerance, RISK, DEFAULTS.financialPreferences.riskTolerance),
      investmentGoals: pick(fp.investmentGoals, GOALS, DEFAULTS.financialPreferences.investmentGoals),
      savingsTarget: Number.isFinite(target) ? Math.min(MAX_TARGET, Math.max(0, target)) : DEFAULTS.financialPreferences.savingsTarget,
    },
  };
}

const LOAD_TIMEOUT_MS = 10000;
const withTimeout = (promise) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), LOAD_TIMEOUT_MS))]);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Investing preferences and email updates, stored in Neon for signed-in accounts. */
export function PreferencesSection({ uid }) {
  const { toast } = useToast();
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(DEFAULTS);
  const [status, setStatus] = useState("loading");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    withTimeout(apiRequest("/api/v1/preferences"))
      .then((response) => {
        if (!live) return;
        const prefs = clean(response.preferences || {});
        setSaved(prefs);
        setForm(prefs);
        setStatus("ready");
      })
      .catch(() => {
        if (!live) return;
        setSaved(DEFAULTS);
        setStatus("error");
      });
    return () => {
      live = false;
    };
  }, [uid]);

  const setPref = (key, value) => setForm((f) => ({ ...f, financialPreferences: { ...f.financialPreferences, [key]: value } }));
  const dirty = saved && !same(form, saved);
  const fp = form.financialPreferences;
  const disabled = status === "loading" || saving;

  const save = async () => {
    const next = clean(form);
    setSaving(true);
    try {
      const response = await apiRequest("/api/v1/preferences", {
        method: "PUT",
        body: { preferences: next },
      });
      const savedPreferences = clean(response.preferences);
      setSaved(savedPreferences);
      setForm(savedPreferences);
      setStatus("ready");
      toast({ title: "Preferences saved", tone: "success" });
    } catch (error) {
      toast({
        title: "Couldn't save your preferences",
        description: error.message || "Check your connection and try again.",
        tone: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection
      title="Preferences"
      description="These shape the advice FinSage gives you."
      footer={
        <>
          {dirty && (
            <Button variant="ghost" onClick={() => setForm(saved)} disabled={saving}>
              Discard
            </Button>
          )}
          <Button variant="primary" onClick={save} disabled={!dirty || disabled} loading={saving}>
            Save preferences
          </Button>
        </>
      }
    >
      {status === "error" && (
        <div className="py-4">
          <Notice tone="warn">We couldn't load your saved preferences. You can still choose them and save again.</Notice>
        </div>
      )}
      {status === "loading" ? (
        <div className="space-y-4 py-4" aria-label="Loading preferences">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : (
        <>
          <SettingsRow label="Risk tolerance" hint="How much ups and downs you're comfortable with." htmlFor="pref-risk">
            <Select id="pref-risk" value={fp.riskTolerance} disabled={disabled} onChange={(e) => setPref("riskTolerance", e.target.value)}>
              {RISK.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </SettingsRow>
          <SettingsRow label="Main goal" hint="What you're saving towards first." htmlFor="pref-goal">
            <Select id="pref-goal" value={fp.investmentGoals} disabled={disabled} onChange={(e) => setPref("investmentGoals", e.target.value)}>
              {GOALS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </Select>
          </SettingsRow>
          <SettingsRow
            label="Monthly savings target"
            hint={`That's ${formatCurrency((Number(fp.savingsTarget) || 0) * 12)} a year.`}
            htmlFor="pref-target"
          >
            <Input
              id="pref-target"
              type="number"
              inputMode="numeric"
              prefix="₹"
              min={0}
              max={MAX_TARGET}
              step={500}
              disabled={disabled}
              value={fp.savingsTarget}
              onChange={(e) => setPref("savingsTarget", Math.max(0, Math.round(Number(e.target.value) || 0)))}
            />
          </SettingsRow>
          <SettingsRow inline label="Email updates" hint="Occasional emails about your account and tax deadlines." htmlFor="pref-email">
            <Switch
              id="pref-email"
              checked={form.emailNotifications}
              disabled={disabled}
              onCheckedChange={(checked) => setForm((f) => ({ ...f, emailNotifications: checked }))}
            />
          </SettingsRow>
        </>
      )}
    </SettingsSection>
  );
}
