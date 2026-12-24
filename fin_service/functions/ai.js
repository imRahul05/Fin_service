import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, streamText } from "ai";
import { HttpError } from "./app.js";

const NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
const REQUEST_TIMEOUT_MS = 120_000;

export function isAiConfigured(env = process.env) {
  return Boolean(env.NVIDIA_API_KEY && env.NVIDIA_MODEL_ID);
}

function requestOptions(definition, env, signal) {
  if (!isAiConfigured(env)) {
    throw new HttpError(
      503,
      "ai_unconfigured",
      "NVIDIA_API_KEY and NVIDIA_MODEL_ID must be configured before AI generation can run.",
    );
  }

  const provider = createOpenAICompatible({
    name: "nvidia-nim",
    baseURL: NVIDIA_BASE_URL,
    apiKey: env.NVIDIA_API_KEY,
  });
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  return {
    model: provider.chatModel(env.NVIDIA_MODEL_ID),
    system: definition.system,
    maxOutputTokens: definition.maxOutputTokens,
    temperature: definition.temperature,
    abortSignal: signal ? AbortSignal.any([timeout, signal]) : timeout,
    // Nemotron reasons by default, which triples latency and uses up maxOutputTokens.
    providerOptions: { nvidiaNim: { chat_template_kwargs: { enable_thinking: false } } },
  };
}

export async function generateTask(task, definition, input, env = process.env) {
  const options = requestOptions(definition, env);

  if (task === "receipt") {
    const imageBytes = Buffer.from(input.image.data, "base64");
    const result = await generateText({
      ...options,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: definition.prompt(input) },
            { type: "file", mediaType: input.image.mimeType, data: imageBytes },
          ],
        },
      ],
    });
    return result.text;
  }

  const result = await generateText({
    ...options,
    prompt: definition.prompt(input),
  });
  return result.text;
}

/** Yields a text task's answer piece by piece. Throws if the model fails, times out or is aborted. */
export async function* streamTask(task, definition, input, env = process.env, signal) {
  const result = streamText({
    ...requestOptions(definition, env, signal),
    prompt: definition.prompt(input),
    // Errors are rethrown below and logged by the caller.
    onError: () => {},
  });
  for await (const part of result.fullStream) {
    if (part.type === "text-delta") yield part.text;
    else if (part.type === "error") throw part.error;
    else if (part.type === "abort") throw new Error("The generation was aborted or timed out.");
  }
}
