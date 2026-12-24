/**
 * Server-only settings for the AI endpoint. Every value can be overridden with
 * an environment variable in Vercel; nothing here is sent to the browser.
 */
const int = (name, fallback) => {
  const value = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

const list = (name, fallback) => {
  const raw = process.env[name];
  if (!raw) return fallback;
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

export const serverConfig = {
  /** Model choice is fixed on the server. Callers can no longer pick one. */
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  fallbackModels: list("GEMINI_FALLBACK_MODELS", ["gemini-3.5-flash", "gemini-flash-latest"]),
  upstreamTimeoutMs: int("AI_UPSTREAM_TIMEOUT_MS", 25_000),

  /** Requests per minute, per user and per IP address, on one server instance. */
  burstPerUser: int("AI_BURST_PER_MINUTE", 6),
  burstPerIp: int("AI_BURST_PER_IP_PER_MINUTE", 20),

  /** Daily quota units. A receipt scan costs 3 units, everything else 1. */
  dailyQuotaUser: int("AI_DAILY_QUOTA", 60),
  dailyQuotaGuest: int("AI_DAILY_QUOTA_GUEST", 10),

  /** Largest JSON body accepted, in bytes (Vercel's own cap is 4.5 MB). */
  maxBodyBytes: int("AI_MAX_BODY_BYTES", 3_000_000),

  /**
   * Browser origins allowed to call the API. Same-origin calls are always
   * allowed; add preview or custom domains here, comma separated.
   */
  allowedOrigins: list("ALLOWED_ORIGINS", []),

  /** Local development only: answer with canned text instead of calling Gemini. */
  mock: process.env.AI_MOCK === "true" && process.env.VERCEL_ENV !== "production",
};
