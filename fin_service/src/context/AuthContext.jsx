import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { auth } from "../firebase/config";

const GUEST_FLAG_KEY = "finsage_is_guest_mode";
const GUEST_MOCK_USER = {
  uid: "guest",
  email: null,
  displayName: "Guest",
  isAnonymous: true,
};

const AuthContext = createContext(null);

/**
 * Accounts use Firebase email sign-in. Guests keep their data in this browser
 * (see useFinances) and get an anonymous Firebase session so the AI endpoint
 * can verify and rate-limit them like everyone else.
 */
export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem(GUEST_FLAG_KEY) === "true");
  const [loading, setLoading] = useState(true);

  const clearGuest = () => {
    setIsGuest(false);
    localStorage.removeItem(GUEST_FLAG_KEY);
  };

  function signup(email, password) {
    clearGuest();
    return createUserWithEmailAndPassword(auth, email, password);
  }

  function login(email, password) {
    clearGuest();
    return signInWithEmailAndPassword(auth, email, password);
  }

  async function enterGuestMode() {
    setIsGuest(true);
    localStorage.setItem(GUEST_FLAG_KEY, "true");
    if (!auth.currentUser) {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        // Guest mode still works for local data; AI features will ask the
        // user to sign in. Enable Anonymous sign-in in Firebase to fix this.
        console.warn("Anonymous sign-in is unavailable:", error?.code || error);
      }
    }
  }

  async function logout() {
    clearGuest();
    if (auth.currentUser) await signOut(auth);
  }

  function resetPassword(email) {
    return sendPasswordResetEmail(auth, email);
  }

  function updateUserProfile(displayName, photoURL) {
    // Read auth.currentUser, not state: right after signup() the state has not caught up yet.
    const user = auth.currentUser;
    if (!user || user.isAnonymous) return Promise.resolve();
    return updateProfile(user, { displayName, ...(photoURL !== undefined ? { photoURL } : {}) });
  }

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user && !user.isAnonymous) {
        setIsGuest(false);
        localStorage.removeItem(GUEST_FLAG_KEY);
      }
      setLoading(false);
    });
  }, []);

  // A guest who reloads the page gets their anonymous session back.
  useEffect(() => {
    if (!loading && isGuest && !firebaseUser) {
      signInAnonymously(auth).catch(() => {});
    }
  }, [loading, isGuest, firebaseUser]);

  const account = firebaseUser && !firebaseUser.isAnonymous ? firebaseUser : null;
  const guestActive = !account && (isGuest || Boolean(firebaseUser?.isAnonymous));
  const currentUser = account || (guestActive ? GUEST_MOCK_USER : null);

  const value = {
    currentUser,
    isGuestMode: guestActive,
    signup,
    login,
    logout,
    enterGuestMode,
    resetPassword,
    updateUserProfile,
  };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
