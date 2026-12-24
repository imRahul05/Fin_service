import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import AuthLayout, { AuthLink } from "@/components/auth/AuthLayout";
import PasswordInput from "@/components/auth/PasswordInput";
import { authErrorMessage } from "@/components/auth/authErrors";

const MIN_PASSWORD = 8;

export default function ResetPassword() {
  const { completePasswordReset } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is missing its token. Request a new password reset email.");
      return;
    }
    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters for your new password.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords don't match.");
      return;
    }

    setLoading(true);
    try {
      await completePasswordReset(token, password);
      setComplete(true);
    } catch (err) {
      setError(authErrorMessage(err, "Couldn't reset your password. Request a new link and try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      description="Use a new password with at least 8 characters."
      footer={
        <>
          <AuthLink to="/login">Back to sign in</AuthLink>
        </>
      }
    >
      {complete ? (
        <div className="space-y-4">
          <Notice tone="success" title="Password updated">
            Your password has been changed. Sign in with your new password.
          </Notice>
          <Button asChild variant="primary" size="lg" className="w-full">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <Notice tone="error">{error}</Notice>}
          <Field label="New password">
            {(a11y) => (
              <PasswordInput
                {...a11y}
                autoComplete="new-password"
                required
                minLength={MIN_PASSWORD}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            )}
          </Field>
          <Field label="Confirm new password">
            {(a11y) => (
              <PasswordInput
                {...a11y}
                autoComplete="new-password"
                required
                minLength={MIN_PASSWORD}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            )}
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading} disabled={!token}>
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
