import { createContext, useContext, useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback";
import Loading from "@/components/common/Loading";
import { getAuthClient } from "@/config/neonAuth";

const GUEST_FLAG_KEY = "finsage_is_guest_mode";
const GUEST_MOCK_USER = {
  uid: "guest",
  email: null,
  displayName: "Guest",
  isAnonymous: true,
};

const AuthContext = createContext(null);

function unwrapAuthResult(result) {
  if (result?.error) throw result.error;
  return result?.data;
}

function AuthConfigurationError() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-6 text-ink">
      <div className="w-full max-w-md space-y-3">
        <h1 className="text-lg font-semibold">Neon Auth isn't configured</h1>
        <Notice tone="error">Set VITE_NEON_AUTH_URL for this deployment, then rebuild the app.</Notice>
      </div>
    </main>
  );
}

function AuthSessionProvider({ children }) {
  const authClient = getAuthClient();
  const { data: session, isPending, error, refetch } = authClient.useSession();
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem(GUEST_FLAG_KEY) === "true");

  const clearGuest = () => {
    setIsGuest(false);
    localStorage.removeItem(GUEST_FLAG_KEY);
  };

  async function signup(email, password, name) {
    clearGuest();
    return unwrapAuthResult(await authClient.signUp.email({ email, password, name }));
  }

  async function login(email, password) {
    clearGuest();
    return unwrapAuthResult(await authClient.signIn.email({ email, password }));
  }

  async function loginWithGoogle(callbackURL) {
    clearGuest();
    return unwrapAuthResult(
      await authClient.signIn.social({
        provider: "google",
        callbackURL,
      }),
    );
  }

  async function enterGuestMode() {
    if (session?.user) unwrapAuthResult(await authClient.signOut());
    setIsGuest(true);
    localStorage.setItem(GUEST_FLAG_KEY, "true");
  }

  async function logout() {
    clearGuest();
    if (session?.user) unwrapAuthResult(await authClient.signOut());
  }

  async function requestPasswordReset(email) {
    return unwrapAuthResult(
      await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      }),
    );
  }

  async function completePasswordReset(token, newPassword) {
    return unwrapAuthResult(await authClient.resetPassword({ token, newPassword }));
  }

  async function updateUserProfile(displayName) {
    return unwrapAuthResult(await authClient.updateUser({ name: displayName }));
  }

  const account = session?.user
    ? {
        uid: session.user.id,
        email: session.user.email,
        displayName: session.user.name,
        photoURL: session.user.image,
        metadata: { creationTime: session.user.createdAt },
      }
    : null;
  const guestActive = !account && isGuest;
  const currentUser = account || (guestActive ? GUEST_MOCK_USER : null);
  const value = {
    currentUser,
    isGuestMode: guestActive,
    signup,
    login,
    loginWithGoogle,
    logout,
    enterGuestMode,
    requestPasswordReset,
    completePasswordReset,
    updateUserProfile,
  };

  if (isPending) return <Loading />;
  if (error) {
    return (
      <main className="grid min-h-dvh place-items-center bg-canvas p-6 text-ink">
        <div className="w-full max-w-md space-y-4">
          <Notice tone="error">Couldn't restore your sign-in session. Check your connection and try again.</Notice>
          <Button variant="secondary" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      </main>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }) {
  if (!import.meta.env.VITE_NEON_AUTH_URL) return <AuthConfigurationError />;
  return <AuthSessionProvider>{children}</AuthSessionProvider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
