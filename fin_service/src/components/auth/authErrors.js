const MESSAGES = {
  "auth/invalid-credential": "That email and password don't match. Check them and try again.",
  "auth/wrong-password": "That email and password don't match. Check them and try again.",
  "auth/user-not-found": "That email and password don't match. Check them and try again.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/missing-email": "Enter your email address.",
  "auth/missing-password": "Enter your password.",
  "auth/email-already-in-use": "An account with this email already exists. Sign in instead.",
  "auth/weak-password": "Choose a stronger password: at least 8 characters.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "Can't reach the server. Check your connection and try again.",
  "auth/user-disabled": "This account has been turned off. Contact us if you think that's a mistake.",
  "auth/operation-not-allowed": "This sign-in method isn't available right now.",
  invalid_credentials: "That email and password don't match. Check them and try again.",
  email_not_found: "That email and password don't match. Check them and try again.",
  user_already_exists: "An account with this email already exists. Sign in instead.",
  password_too_short: "Choose a stronger password: at least 8 characters.",
  invalid_email: "Enter a valid email address.",
  social_provider_not_enabled: "Google sign-in isn't configured yet. Use email and password for now.",
  provider_not_found: "Google sign-in isn't configured yet. Use email and password for now.",
  invalid_token: "That password reset link is invalid or has expired. Request a new one.",
};

/** Turns an auth error into a sentence that is safe to show. */
export function authErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return MESSAGES[error?.code] || MESSAGES[error?.message] || fallback;
}
