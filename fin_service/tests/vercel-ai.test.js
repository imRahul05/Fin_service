import { describe, expect, it, vi } from "vitest";
import { createAiHandler } from "../api/ai/generate.js";

function createResponse() {
  const headers = new Map();
  return {
    headers,
    statusCode: 200,
    body: null,
    setHeader(name, value) {
      headers.set(name.toLowerCase(), value);
    },
    end(body) {
      this.body = JSON.parse(body);
    },
  };
}

function createRequest({ method = "POST", token = "user-token", body } = {}) {
  return {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body,
  };
}

const env = {
  VITE_NEON_API_URL: "https://finapi.example",
  NVIDIA_API_KEY: "configured",
  NVIDIA_MODEL_ID: "test-model",
};

describe("Vercel AI Function", () => {
  it("requires a bearer token before contacting Neon", async () => {
    const fetchImpl = vi.fn();
    const handler = createAiHandler({ env, fetchImpl });
    const response = createResponse();

    await handler(createRequest({ token: null, body: { task: "advice", input: {} } }), response);

    expect(response.statusCode).toBe(401);
    expect(response.body.code).toBe("auth_required");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects invalid input without reserving quota", async () => {
    const fetchImpl = vi.fn();
    const runTask = vi.fn();
    const handler = createAiHandler({ env, fetchImpl, runTask });
    const response = createResponse();

    await handler(createRequest({ body: { task: "unknown", input: {} } }), response);

    expect(response.statusCode).toBe(400);
    expect(response.body.code).toBe("invalid_input");
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(runTask).not.toHaveBeenCalled();
  });

  it("fails before reserving quota when NVIDIA is not configured in Vercel", async () => {
    const fetchImpl = vi.fn();
    const handler = createAiHandler({
      env: { VITE_NEON_API_URL: env.VITE_NEON_API_URL },
      fetchImpl,
    });
    const response = createResponse();

    await handler(createRequest({
      body: { task: "advice", input: { income: 1000, fixedExpenses: 200, variableExpenses: 100 } },
    }), response);

    expect(response.statusCode).toBe(503);
    expect(response.body.code).toBe("ai_unconfigured");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("reserves Neon quota before generating and returns the original response shape", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ remaining: 57 }));
    const runTask = vi.fn(async () => "Your savings rate is healthy.");
    const handler = createAiHandler({ env, fetchImpl, runTask });
    const response = createResponse();

    await handler(createRequest({
      body: { task: "advice", input: { income: 1000, fixedExpenses: 200, variableExpenses: 100 } },
    }), response);

    expect(fetchImpl).toHaveBeenCalledWith(
      "https://finapi.example/api/v1/ai/quota",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer user-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ task: "advice" }),
      }),
    );
    expect(runTask).toHaveBeenCalledOnce();
    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ text: "Your savings rate is healthy." });
    expect(response.headers.get("x-ai-quota-remaining")).toBe("57");
  });

  it("preserves the receipt response shape after parsing model output", async () => {
    const fetchImpl = vi.fn(async () => Response.json({ remaining: 55 }));
    const runTask = vi.fn(async () => JSON.stringify({
      merchant: "Cafe",
      amount: 125,
      category: "Dining",
      date: "2026-03-04",
      paymentMode: "UPI",
      description: "Coffee",
      confidence: "High",
    }));
    const handler = createAiHandler({ env, fetchImpl, runTask });
    const response = createResponse();

    await handler(createRequest({
      body: { task: "receipt", input: { image: { data: "aW1hZ2U=", mimeType: "image/png" } } },
    }), response);

    expect(response.statusCode).toBe(200);
    expect(response.body.receipt).toMatchObject({ merchant: "Cafe", amount: 125, category: "Dining" });
    expect(response.headers.get("x-ai-quota-remaining")).toBe("55");
  });

  it("propagates quota rejection without calling the model", async () => {
    const fetchImpl = vi.fn(async () => new Response(
      JSON.stringify({ code: "daily_quota_reached", error: "You've reached today's AI limit." }),
      { status: 429, headers: { "Retry-After": "30" } },
    ));
    const runTask = vi.fn();
    const handler = createAiHandler({ env, fetchImpl, runTask });
    const response = createResponse();

    await handler(createRequest({
      body: { task: "advice", input: { income: 1000, fixedExpenses: 200, variableExpenses: 100 } },
    }), response);

    expect(response.statusCode).toBe(429);
    expect(response.body.code).toBe("daily_quota_reached");
    expect(response.headers.get("retry-after")).toBe("30");
    expect(runTask).not.toHaveBeenCalled();
  });
});
