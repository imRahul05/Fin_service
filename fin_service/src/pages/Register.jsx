import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import AuthLayout, { AuthLink } from "@/components/auth/AuthLayout";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import PasswordInput from "@/components/auth/PasswordInput";
import { authErrorMessage } from "@/components/auth/authErrors";

const MIN_PASSWORD = 8;

export default function Register() {
  const { signup, loginWithGoogle } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD) {
      setPasswordError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setPasswordError("");
    setLoading(true);
    try {
      await signup(email.trim(), password, name.trim());
      window.location.assign("/dashboard");
    } catch (err) {
      setError(authErrorMessage(err, "Couldn't create your account. Please try again."));
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setGoogleLoading(true);
    try {
      await loginWithGoogle(`${window.location.origin}/dashboard`);
    } catch (err) {
      setError(authErrorMessage(err, "Couldn't create your account with Google. Please try again."));
      setGoogleLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Save your finances securely and come back to them on any device."
      footer={
        <>
          Already have an account? <AuthLink to="/login">Sign in</AuthLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && <Notice tone="error">{error}</Notice>}

        <Field label="Name">
          {(a11y) => (
            <Input {...a11y} autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Priya Sharma" />
          )}
        </Field>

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

        <Field label="Password" hint={`At least ${MIN_PASSWORD} characters. A short phrase is easy to remember.`} error={passwordError}>
          {(a11y) => (
            <PasswordInput
              {...a11y}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError && e.target.value.length >= MIN_PASSWORD) setPasswordError("");
              }}
            />
          )}
        </Field>

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
        <p className="text-center text-xs leading-5 text-ink-3">
          Tried FinSage as a guest? The figures you entered move into your new account.
        </p>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleAuthButton onClick={handleGoogle} loading={googleLoading} disabled={loading} />
    </AuthLayout>
  );
}
