import { afterEach, describe, expect, it, vi } from "vitest";
import { createAiHandler } from "../api/ai/generate.js";
import { streamTask } from "../functions/ai.js";
import { parseTaskRequest } from "../functions/tasks.js";
import { readAiStream } from "../src/config/aiStream.js";

const env = { VITE_NEON_API_URL: "https://finapi.example", NVIDIA_API_KEY: "configured", NVIDIA_MODEL_ID: "test-model" };
const question = { task: "question", input: { question: "How do I start saving?", profile: {} } };

function createResponse() {
  return {
    headers: new Map(),
    statusCode: 200,
    chunks: [],
    writableEnded: false,
    setHeader(name, value) {
      this.headers.set(name.toLowerCase(), value);
    },
    on() {},
    write(chunk) {
      this.chunks.push(chunk);
      return true;
    },
    end(chunk) {
      if (chunk) this.chunks.push(chunk);
      this.writableEnded = true;
    },
    get text() {
      return this.chunks.join("");
    },
    get events() {
      return this.text.trim().split("\n").map((line) => JSON.parse(line));
    },
  };
}

const request = (body = question) => ({
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/x-ndjson", authorization: "Bearer user-token" },
  body,
});

const quota = () => vi.fn(async () => Response.json({ remaining: 5 }));

describe("streaming AI handler", () => {
  it("writes each piece of text as it arrives, then a done event", async () => {
    const response = createResponse();
    async function* streamTaskImpl() {
      yield "Save ";
      expect(response.events).toEqual([{ type: "text", text: "Save " }]);
      yield "₹500";
    }
    await createAiHandler({ env, fetchImpl: quota(), streamTask: streamTaskImpl })(request(), response);

    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    expect(response.headers.get("x-ai-quota-remaining")).toBe("5");
    expect(response.events).toEqual([{ type: "text", text: "Save " }, { type: "text", text: "₹500" }, { type: "done" }]);
    expect(response.writableEnded).toBe(true);
  });

  it("returns an HTTP error when the model fails before any text", async () => {
    const response = createResponse();
    // eslint-disable-next-line require-yield
    async function* streamTaskImpl() {
      throw new Error("secret upstream detail");
    }
    await createAiHandler({ env, fetchImpl: quota(), streamTask: streamTaskImpl })(request(), response);

    expect(response.statusCode).toBe(502);
    expect(JSON.parse(response.text).code).toBe("ai_unavailable");
    expect(response.text).not.toContain("secret");
  });

  it("returns an HTTP error when the model writes nothing", async () => {
    const response = createResponse();
    async function* streamTaskImpl() {
      yield " \n";
    }
    await createAiHandler({ env, fetchImpl: quota(), streamTask: streamTaskImpl })(request(), response);

    expect(response.statusCode).toBe(502);
    expect(JSON.parse(response.text).code).toBe("ai_unavailable");
  });

  it("ends with a safe error event when the model fails part-way", async () => {
    const response = createResponse();
    async function* streamTaskImpl() {
      yield "Save";
      throw new Error("secret upstream detail");
    }
    await createAiHandler({ env, fetchImpl: quota(), streamTask: streamTaskImpl })(request(), response);

    expect(response.events.at(-1)).toMatchObject({ type: "error", code: "ai_unavailable" });
    expect(response.text).not.toContain("secret");
    expect(response.writableEnded).toBe(true);
  });

  it("keeps receipts as a single JSON response", async () => {
    const response = createResponse();
    const streamTaskImpl = vi.fn();
    const runTask = vi.fn(async () => JSON.stringify({ merchant: "Cafe", amount: 125 }));
    await createAiHandler({ env, fetchImpl: quota(), runTask, streamTask: streamTaskImpl })(
      request({ task: "receipt", input: { image: { data: "aW1hZ2U=", mimeType: "image/png" } } }),
      response,
    );

    expect(JSON.parse(response.text).receipt.merchant).toBe("Cafe");
    expect(streamTaskImpl).not.toHaveBeenCalled();
  });
});

describe("streamTask", () => {
  afterEach(() => vi.unstubAllGlobals());
  const parsed = parseTaskRequest(question);
  const run = async () => {
    const pieces = [];
    for await (const piece of streamTask(parsed.name, parsed.def, parsed.input, env)) pieces.push(piece);
    return pieces;
  };

  it("yields text from a streaming request with thinking off", async () => {
    const chunk = (delta, finish_reason = null) =>
      `data: ${JSON.stringify({ id: "1", created: 0, model: "m", choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
    const fetchMock = vi.fn(async () =>
      new Response(chunk({ role: "assistant", content: "Save " }) + chunk({ content: "more" }) + chunk({}, "stop") + "data: [DONE]\n\n", {
        headers: { "Content-Type": "text/event-stream" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect((await run()).join("")).toBe("Save more");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      stream: true,
      chat_template_kwargs: { enable_thinking: false },
    });
  });

  it("throws when NVIDIA rejects the request", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { message: "bad" } }, { status: 400 })));
    await expect(run()).rejects.toThrow();
  });
});

describe("readAiStream", () => {
  const bytes = (text) => new TextEncoder().encode(text);
  const streamOf = (...parts) =>
    new Response(new ReadableStream({
      start(controller) {
        for (const part of parts) controller.enqueue(part);
        controller.close();
      },
    }));

  it("joins events split anywhere, including inside a character", async () => {
    const all = bytes('{"type":"text","text":"₹500"}\n{"type":"text","text":" saved"}\n{"type":"done"}\n');
    const seen = [];
    const text = await readAiStream(streamOf(all.slice(0, 24), all.slice(24, 40), all.slice(40)), (t) => seen.push(t));
    expect(text).toBe("₹500 saved");
    expect(seen[0]).toBe("₹500");
  });

  it("rejects with the server's message on an error event", async () => {
    const response = streamOf(bytes('{"type":"text","text":"Sa"}\n{"type":"error","code":"ai_unavailable","error":"Try again."}\n'));
    await expect(readAiStream(response)).rejects.toMatchObject({ code: "ai_unavailable", message: "Try again." });
  });

  it("rejects an answer that stops without a done event", async () => {
    await expect(readAiStream(streamOf(bytes('{"type":"text","text":"Sa"}\n')))).rejects.toMatchObject({ code: "stream_interrupted" });
  });
});
