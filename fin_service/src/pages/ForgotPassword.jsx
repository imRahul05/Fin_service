import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import AuthLayout, { AuthLink } from "@/components/auth/AuthLayout";
import { authErrorMessage } from "@/components/auth/authErrors";

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const address = email.trim();
    try {
      await requestPasswordReset(address);
      setSentTo(address);
    } catch (err) {
      // Don't reveal whether an account exists for this address.
      if (["auth/user-not-found", "user_not_found", "email_not_found"].includes(err?.code)) setSentTo(address);
      else setError(authErrorMessage(err, "Couldn't send the email. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Enter the email you signed up with and we'll send you a link to choose a new password."
      footer={
        <>
          Remembered it? <AuthLink to="/login">Back to sign in</AuthLink>
        </>
      }
    >
      {sentTo ? (
        <div className="space-y-5">
          <Notice tone="success" title="Check your inbox">
            If an account exists for {sentTo}, a reset link is on its way. It can take a minute or two, and may land in spam.
          </Notice>
          <Button variant="secondary" size="lg" className="w-full" onClick={() => setSentTo("")}>
            Use a different email
          </Button>
        </div>
      ) : (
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
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
