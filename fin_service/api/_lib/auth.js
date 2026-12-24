import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { HttpError } from "./http.js";

let adminApp;

/**
 * Firebase Admin is used to check ID tokens. A project id is enough for that;
 * a service account (FIREBASE_SERVICE_ACCOUNT, the JSON key as one line) is
 * only needed for the shared daily quota in Firestore.
 */
export function getAdminApp() {
  if (adminApp) return adminApp;
  if (getApps().length) {
    adminApp = getApps()[0];
    return adminApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;

  const options = { projectId };
  if (serviceAccount) {
    try {
      options.credential = cert(JSON.parse(serviceAccount));
    } catch {
      console.error("FIREBASE_SERVICE_ACCOUNT is not valid JSON; continuing without it.");
    }
  }
  if (!options.projectId && !options.credential) {
    throw new HttpError(500, "server_misconfigured", "The AI service is not configured.");
  }
  adminApp = initializeApp(options);
  return adminApp;
}

export function hasServiceAccount() {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT);
}

/** Overridable in tests. */
let verifier = (token) => getAuth(getAdminApp()).verifyIdToken(token);
export function setTokenVerifierForTests(fn) {
  verifier = fn;
}

/**
 * Returns { uid, isGuest } for a valid "Authorization: Bearer <Firebase ID token>".
 * Guests get a real anonymous Firebase session, so they are counted too.
 */
export async function requireUser(req) {
  const value = req.headers?.authorization || req.headers?.Authorization || "";
  const match = /^Bearer\s+([A-Za-z0-9._-]+)$/.exec(Array.isArray(value) ? value[0] : value);
  if (!match) {
    throw new HttpError(401, "auth_required", "Sign in to use the AI features.");
  }

  let decoded;
  try {
    decoded = await verifier(match[1]);
  } catch {
    throw new HttpError(401, "invalid_token", "Your session has expired. Sign in again.");
  }

  const provider = decoded?.firebase?.sign_in_provider;
  return { uid: decoded.uid, isGuest: provider === "anonymous" };
}
