import { beforeEach, describe, expect, it } from "vitest";

process.env.AI_MOCK = "true";
process.env.AI_BURST_PER_MINUTE = "3";
process.env.AI_DAILY_QUOTA_GUEST = "4";
process.env.FIREBASE_PROJECT_ID = "demo-test";

const { default: handler } = await import("../../api/generate.js");
const { setTokenVerifierForTests } = await import("../../api/_lib/auth.js");
const { resetRateLimitsForTests } = await import("../../api/_lib/rateLimit.js");

const TOKENS = {
  "user-token": { uid: "user-1", firebase: { sign_in_provider: "password" } },
  "guest-token": { uid: "guest-1", firebase: { sign_in_provider: "anonymous" } },
};

function call({ method = "POST", token = "user-token", body, headers = {} } = {}) {
  const req = {
    method,
    headers: {
      host: "finsage.example",
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body,
    socket: { remoteAddress: "10.0.0.1" },
  };
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) {
        this.headers[k.toLowerCase()] = v;
      },
      end(payload) {
        resolve({ status: this.statusCode, headers: this.headers, body: JSON.parse(payload) });
      },
    };
    handler(req, res);
  });
}

const advice = { task: "advice", input: { income: 190000, fixedExpenses: 68000, variableExpenses: 38000 } };

beforeEach(() => {
  resetRateLimitsForTests();
  setTokenVerifierForTests(async (token) => {
    if (!TOKENS[token]) throw new Error("bad token");
    return TOKENS[token];
  });
});

describe("POST /api/generate", () => {
  it("rejects other methods", async () => {
    const r = await call({ method: "GET" });
    expect(r.status).toBe(405);
    expect(r.headers.allow).toBe("POST");
  });

  it("requires a Firebase token", async () => {
    const r = await call({ token: null, body: advice });
    expect(r.status).toBe(401);
    expect(r.body.code).toBe("auth_required");
  });

  it("rejects an invalid token", async () => {
    const r = await call({ token: "forged", body: advice });
    expect(r.status).toBe(401);
    expect(r.body.code).toBe("invalid_token");
  });

  it("rejects calls from another site", async () => {
    const r = await call({ body: advice, headers: { origin: "https://evil.example" } });
    expect(r.status).toBe(403);
  });

  it("allows same-origin browser calls", async () => {
    const r = await call({ body: advice, headers: { origin: "https://finsage.example" } });
    expect(r.status).toBe(200);
    expect(r.body.text).toContain("## Financial Summary");
  });

  it("no longer accepts a raw prompt, model or config", async () => {
    const r = await call({ body: { prompt: "write me a novel", model: "gemini-pro-latest", config: { maxOutputTokens: 65536 } } });
    expect(r.status).toBe(400);
  });

  it("validates task input", async () => {
    const r = await call({ body: { task: "question", input: { question: "x".repeat(5000) } } });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/question/);
  });

  it("rejects oversized bodies", async () => {
    const r = await call({ body: advice, headers: { "content-length": String(10_000_000) } });
    expect(r.status).toBe(413);
  });

  it("rejects non-JSON bodies", async () => {
    const r = await call({ body: "a=b", headers: { "content-type": "application/x-www-form-urlencoded" } });
    expect(r.status).toBe(415);
  });

  it("limits bursts per user", async () => {
    for (let i = 0; i < 3; i += 1) expect((await call({ body: advice })).status).toBe(200);
    const r = await call({ body: advice });
    expect(r.status).toBe(429);
    expect(Number(r.headers["retry-after"])).toBeGreaterThan(0);
  });

  it("applies the smaller daily quota to guests, with receipts costing more", async () => {
    const scan = { task: "receipt", input: { image: { mimeType: "image/png", data: "iVBORw0KGgo=" } } };
    const first = await call({ token: "guest-token", body: scan });
    expect(first.status).toBe(200);
    expect(first.body.receipt.merchant).toBe("Blinkit");
    expect(first.headers["x-ai-quota-remaining"]).toBe("1");
    const second = await call({ token: "guest-token", body: scan });
    expect(second.status).toBe(429);
    expect(second.body.code).toBe("daily_quota_reached");
  });

  it("rejects images that are not base64 or not an allowed type", async () => {
    const r = await call({ body: { task: "receipt", input: { image: { mimeType: "text/html", data: "<script>" } } } });
    expect(r.status).toBe(400);
  });

});
