import { afterEach, describe, expect, it, vi } from "vitest";
import { generateTask } from "../functions/ai.js";
import { parseTaskRequest } from "../functions/tasks.js";

const env = { NVIDIA_API_KEY: "configured", NVIDIA_MODEL_ID: "test-model" };

describe("NVIDIA generation request", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["question", { question: "How do I start saving?", profile: {} }],
    ["receipt", { image: { mimeType: "image/png", data: "iVBORw0KGgo=" } }],
  ])("disables model thinking for the %s task", async (task, input) => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        id: "1",
        created: 0,
        model: "test-model",
        choices: [{ index: 0, message: { role: "assistant", content: "Answer" }, finish_reason: "stop" }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const parsed = parseTaskRequest({ task, input });
    expect(parsed.error).toBeUndefined();

    await expect(generateTask(parsed.name, parsed.def, parsed.input, env)).resolves.toBe("Answer");

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.chat_template_kwargs).toEqual({ enable_thinking: false });
  });
});
