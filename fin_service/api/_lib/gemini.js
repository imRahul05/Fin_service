import { GoogleGenAI } from "@google/genai";
import { serverConfig } from "./config.js";
import { HttpError } from "./http.js";
import { mockResponse } from "./mock.js";

let client;
function getClient() {
  // Only the server-side name is read. A VITE_ prefixed key would be bundled
  // into the browser build by Vite, so it is deliberately ignored.
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set.");
    throw new HttpError(503, "ai_unavailable", "The AI service is not available right now.");
  }
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

const RETRYABLE = /(429|500|502|503|504|overloaded|unavailable|deadline|not found|404)/i;

/**
 * Runs one task against Gemini with a timeout. If the main model is busy or
 * missing it tries the server's fallback list, never a model the caller named.
 */
export async function runTask(name, def, input) {
  if (serverConfig.mock) return mockResponse(name);

  const ai = getClient();
  const contents =
    name === "receipt"
      ? [{ text: def.prompt(input) }, { inlineData: { mimeType: input.image.mimeType, data: input.image.data } }]
      : def.prompt(input);

  const models = [serverConfig.model, ...serverConfig.fallbackModels.filter((m) => m !== serverConfig.model)];
  let lastError;

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), serverConfig.upstreamTimeoutMs);
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: def.system,
          temperature: def.temperature,
          topP: 0.95,
          maxOutputTokens: def.maxOutputTokens,
          ...(def.responseMimeType ? { responseMimeType: def.responseMimeType } : {}),
          abortSignal: controller.signal,
        },
      });
      const text = response?.text;
      if (text) return text;
      lastError = new Error("Empty response");
    } catch (error) {
      lastError = error;
      if (!RETRYABLE.test(String(error?.message || error)) && !controller.signal.aborted) break;
    } finally {
      clearTimeout(timer);
    }
  }

  // Upstream details stay in the server log; the browser gets a plain message.
  console.error(`AI task "${name}" failed:`, lastError?.message || lastError);
  throw new HttpError(502, "ai_failed", "The AI service could not answer just now. Try again in a minute.");
}
