import { AI_STREAM_TYPE, AiRequestError, readAiStream } from "./aiStream";
import { getAuthClient } from "./neonAuth";

export { AiRequestError };

/**
 * Runs a named AI task on the authenticated Vercel Function. Prompts, model
 * selection, and generation limits stay on the server. Text answers are
 * streamed; `onText` receives the text so far.
 */
export async function runAiTask(task, input, { onText } = {}) {
  let tokenResult;
  try {
    tokenResult = await getAuthClient().token();
  } catch {
    throw new AiRequestError("Sign in to use this feature.", { status: 401, code: "auth_required" });
  }
  const token = tokenResult?.data?.token;
  if (tokenResult?.error || !token) {
    throw new AiRequestError("Sign in to use this feature.", { status: 401, code: "auth_required" });
  }

  let response;
  try {
    response = await fetch("/api/ai/generate", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: `${AI_STREAM_TYPE}, application/json`,
      },
      body: JSON.stringify({ task, input }),
    });
  } catch {
    throw new AiRequestError("Couldn't reach the server. Check your connection and try again.", { code: "network" });
  }

  if (response.ok && response.headers.get("Content-Type")?.startsWith(AI_STREAM_TYPE)) {
    return { text: await readAiStream(response, onText) };
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new AiRequestError("The server returned an invalid response.", {
      status: response.status,
      code: "invalid_response",
    });
  }

  if (!response.ok) {
    throw new AiRequestError(data?.error || "The AI request failed. Please try again.", {
      status: response.status,
      code: data?.code || "unknown",
    });
  }
  return data;
}
