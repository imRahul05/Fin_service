import { ApiRequestError } from "./apiError.js";

export const AI_STREAM_TYPE = "application/x-ndjson";

/** Error with a safe message to display for failed AI requests. */
export class AiRequestError extends ApiRequestError {}

/** Partial answers re-render whole panels, so they are passed on at most this often. */
const UPDATE_INTERVAL_MS = 80;

/**
 * Reads a streamed answer (one JSON event per line) and resolves with the full
 * text. `onText` receives the text so far. Rejects if the answer is cut short,
 * so partial answers are never treated as complete.
 */
export async function readAiStream(response, onText) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let lastUpdate = -Infinity;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.type === "done") return text;
        if (event.type === "error") {
          throw new AiRequestError(event.error, { status: response.status, code: event.code });
        }
        if (event.type === "text") text += event.text;
      }
      const now = performance.now();
      if (onText && text && now - lastUpdate >= UPDATE_INTERVAL_MS) {
        lastUpdate = now;
        onText(text);
      }
    }
  } catch (error) {
    if (error instanceof AiRequestError) throw error;
    // A dropped connection or unreadable event: reported as an interruption below.
  }
  throw new AiRequestError("The answer was interrupted. Please try again.", {
    status: response.status,
    code: "stream_interrupted",
  });
}
