import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import AuthLayout, { AuthLink } from "@/components/auth/AuthLayout";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import PasswordInput from "@/components/auth/PasswordInput";
import { authErrorMessage } from "@/components/auth/authErrors";

export default function Login() {
  const { login, loginWithGoogle, enterGuestMode } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null); // "login" | "google" | "guest" | null

  const from = typeof location.state?.from === "string" ? location.state.from : location.state?.from?.pathname;
  const destination = from && from.startsWith("/") && !from.startsWith("//") ? from : "/dashboard";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy("login");
    try {
      await login(email.trim(), password);
      window.location.assign(destination);
    } catch (err) {
      setError(authErrorMessage(err, "Couldn't sign you in. Please try again."));
      setBusy(null);
    }
  }

  async function handleGoogle() {
    setError("");
    setBusy("google");
    try {
      await loginWithGoogle(`${window.location.origin}${destination}`);
    } catch (err) {
      setError(authErrorMessage(err, "Couldn't sign you in with Google. Please try again."));
      setBusy(null);
    }
  }

  async function handleGuest() {
    setError("");
    setBusy("guest");
    try {
      await enterGuestMode();
      window.location.assign("/dashboard");
    } catch {
      setError("Couldn't start guest mode. Please try again.");
      setBusy(null);
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Welcome back. Sign in to see your saved finances."
      footer={
        <>
          New to FinSage? <AuthLink to="/register">Create an account</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Notice tone="error">{error}</Notice>}

        <Field label="Email">
          {(a11y) => (
            <Input
              {...a11y}
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          )}
        </Field>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-[13px] font-medium text-ink-2">
              Password
            </label>
            <Link to="/forgot-password" className="text-[13px] text-accent underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy === "login"} disabled={Boolean(busy)}>
          Sign in
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <GoogleAuthButton onClick={handleGoogle} loading={busy === "google"} disabled={Boolean(busy)} />
      <div className="my-6 flex items-center gap-3 text-xs text-ink-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <Button type="button" variant="secondary" size="lg" className="w-full" onClick={handleGuest} loading={busy === "guest"} disabled={Boolean(busy)}>
        Explore demo without signing up
      </Button>
      <p className="mt-2.5 text-center text-xs text-ink-3">Try the app with sample profiles. Your changes stay in this browser.</p>
    </AuthLayout>
  );
}
