import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
let client;

export function getAuthClient() {
  if (!authUrl) {
    throw new Error("VITE_NEON_AUTH_URL is not configured.");
  }
  client ??= createAuthClient(authUrl, { adapter: BetterAuthReactAdapter() });
  return client;
}

export const isGoogleOAuthEnabled = import.meta.env.VITE_GOOGLE_OAUTH_ENABLED !== "false";
