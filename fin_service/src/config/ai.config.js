import { auth } from "../firebase/config";

/** Error with a message that is safe to show to the user. */
export class AiRequestError extends Error {
  constructor(message, { status = 0, code = "unknown" } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const FRIENDLY = {
  auth_required: "Sign in, or continue as a guest, to use the AI features.",
  invalid_token: "Your session has expired. Sign in again.",
  rate_limited: "That's a lot of requests at once. Wait a moment and try again.",
  daily_quota_reached: "You've reached today's AI limit.",
  ai_unavailable: "The AI service isn't available right now.",
  network: "Couldn't reach the server. Check your connection and try again.",
};

async function idToken() {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

/**
 * Runs a named AI task on the server. The browser sends data only: the prompt,
 * model and limits are decided by /api/generate.
 *
 * @param {string} task - advice | scenario | spending | backward | question | tax | receipt
 * @param {object} input - Task input, validated again on the server.
 * @returns {Promise<{text?: string, receipt?: object}>}
 */
export async function runAiTask(task, input) {
  const token = await idToken();
  if (!token) throw new AiRequestError(FRIENDLY.auth_required, { status: 401, code: "auth_required" });

  let response;
  try {
    response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ task, input }),
    });
  } catch {
    throw new AiRequestError(FRIENDLY.network, { code: "network" });
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = data.code || "unknown";
    throw new AiRequestError(data.error || FRIENDLY[code] || "The AI request failed.", {
      status: response.status,
      code,
    });
  }
  return data;
}
