import { Button } from "@/components/ui/button";
import { isGoogleOAuthEnabled } from "@/config/neonAuth";

export default function GoogleAuthButton({ onClick, loading = false, disabled = false }) {
  const unavailable = !isGoogleOAuthEnabled;
  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className="w-full"
        onClick={onClick}
        loading={loading}
        disabled={disabled || unavailable}
      >
        Continue with Google
      </Button>
      {unavailable && (
        <p className="text-center text-xs leading-5 text-ink-3">
          Google sign-in will be enabled after your Google OAuth app is configured in Neon Auth.
        </p>
      )}
    </div>
  );
}
