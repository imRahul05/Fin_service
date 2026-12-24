import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/AuthContext";
import { SettingsRow, SettingsSection } from "./SettingsSection";

const MAX_NAME = 60;
const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" });
const formatDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? dateFmt.format(d) : null;
};

function Avatar({ user }) {
  const initial = (user?.displayName || user?.email || "?").trim().slice(0, 1).toUpperCase();
  if (user?.photoURL) {
    return <img src={user.photoURL} alt="" className="size-12 shrink-0 rounded-full border border-line object-cover" referrerPolicy="no-referrer" />;
  }
  return (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-3 text-lg font-semibold text-ink" aria-hidden="true">
      {initial}
    </span>
  );
}

/** Name (editable) and email (read-only) for a signed-in account. */
export function AccountSection() {
  const { currentUser, updateUserProfile } = useAuth();
  const { toast } = useToast();
  const [saved, setSaved] = useState(currentUser?.displayName || "");
  const [name, setName] = useState(saved);
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();
  const dirty = trimmed !== saved;
  const since = formatDate(currentUser?.metadata?.creationTime);

  const save = async (event) => {
    event.preventDefault();
    if (!dirty || !trimmed) return;
    setSaving(true);
    try {
      await updateUserProfile(trimmed, currentUser?.photoURL ?? undefined);
      setSaved(trimmed);
      setName(trimmed);
      toast({ title: "Name updated", tone: "success" });
    } catch {
      toast({ title: "Couldn't update your name", description: "Check your connection and try again.", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection title="Account" description="How you appear in FinSage and how you sign in.">
      <div className="flex items-center gap-4 py-4">
        <Avatar user={{ ...currentUser, displayName: saved }} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-ink">{saved || "No name yet"}</p>
          <p className="truncate text-[13px] text-ink-3">{currentUser?.email}</p>
          {since && <p className="mt-0.5 text-xs text-ink-3">Member since {since}</p>}
        </div>
      </div>
      <SettingsRow label="Display name" hint="Shown in the sidebar and on your summaries." htmlFor="profile-name">
        <form onSubmit={save} className="flex gap-2">
          <Input
            id="profile-name"
            className="min-w-0 flex-1"
            value={name}
            maxLength={MAX_NAME}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!trimmed && dirty ? true : undefined}
          />
          <Button type="submit" variant="secondary" disabled={!dirty || !trimmed} loading={saving}>
            Save
          </Button>
        </form>
      </SettingsRow>
      <SettingsRow label="Email" hint="Used to sign in. It can't be changed here." htmlFor="profile-email">
        <Input id="profile-email" type="email" value={currentUser?.email || ""} readOnly className="bg-surface-2 text-ink-2" />
      </SettingsRow>
    </SettingsSection>
  );
}

/** Shown instead of account details in guest mode. */
export function GuestSection() {
  return (
    <Card>
      <CardBody className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink">Create an account to keep your data</h2>
          <p className="mt-1 max-w-xl text-[13px] leading-5 text-ink-3">
            You're using a guest session, so your numbers live only in this browser. Create an account and they move with
            you: saved to your account and available on any device.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button asChild variant="secondary">
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild variant="primary">
            <Link to="/register">Create account</Link>
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
