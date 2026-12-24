import { apiRequest, ApiRequestError } from "./api.config";

/** Error with a safe message to display for failed AI requests. */
export class AiRequestError extends ApiRequestError {}

/**
 * Runs a named AI task on the authenticated Neon Function. Prompts, model
 * selection, and generation limits stay on the server.
 */
export async function runAiTask(task, input) {
  try {
    return await apiRequest("/api/v1/generate", {
      method: "POST",
      body: { task, input },
    });
  } catch (error) {
    if (error instanceof ApiRequestError) throw new AiRequestError(error.message, error);
    throw new AiRequestError("The AI request failed. Please try again.", { code: "unknown" });
  }
}
