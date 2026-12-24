import { describe, expect, it, vi } from "vitest";
import { createApiHandler } from "../functions/app.js";

const origins = ["https://finsage-ai.vercel.app", "http://localhost:5173"];

function createTestApi({ pool = { query: vi.fn() }, env = {}, runTask = vi.fn(), realtime } = {}) {
  const handler = createApiHandler({
    pool,
    env: { ALLOWED_ORIGINS: origins.join(","), ...env },
    runTask,
    realtime: realtime || {
      rawSql: (sql, params) => ({ sql, params }),
      seal: async ({ query }) => ({ sealed: true, query }),
    },
    verifyToken: async (token) => {
      if (token === "user-token") return { sub: "user-1" };
      if (token === "second-token") return { sub: "user-2" };
      throw new Error("invalid token");
    },
  });
  return { handler, pool, runTask };
}

async function call(handler, path, { method = "GET", token = "user-token", body, origin = origins[0] } = {}) {
  const response = await handler(
    new Request(`https://finapi.example${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(origin ? { Origin: origin } : {}),
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),
  );
  const data = response.status === 204 ? null : await response.json();
  return { response, data };
}

describe("Neon Function API", () => {
  it("rejects protected reads without a valid Neon Auth JWT", async () => {
    const { handler, pool } = createTestApi();
    const missing = await call(handler, "/api/v1/finances", { token: null });
    const invalid = await call(handler, "/api/v1/finances", { token: "forged-token" });

    expect(missing.response.status).toBe(401);
    expect(missing.data.code).toBe("auth_required");
    expect(invalid.response.status).toBe(401);
    expect(invalid.data.code).toBe("invalid_token");
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("scopes finance reads and writes to the verified token subject", async () => {
    const pool = {
      query: vi.fn(async (sql, params) => {
        if (sql.includes("SELECT finances")) {
          return {
            rows: [{ finances: { income: 100 }, transactions: [], updated_at: "2026-01-01T00:00:00Z" }],
            rowCount: 1,
          };
        }
        return {
          rows: [{ finances: JSON.parse(params[1]), transactions: JSON.parse(params[2]), updated_at: "2026-01-01T00:00:00Z" }],
          rowCount: 1,
        };
      }),
    };
    const { handler } = createTestApi({ pool });

    const read = await call(handler, "/api/v1/finances", { token: "second-token" });
    expect(read.response.status).toBe(200);
    expect(pool.query.mock.calls[0][1]).toEqual(["user-2"]);

    const write = await call(handler, "/api/v1/finances", {
      method: "PUT",
      token: "second-token",
      body: { finances: { income: 200 }, transactions: [] },
    });
    expect(write.response.status).toBe(200);
    expect(pool.query.mock.calls[1][1][0]).toBe("user-2");
    expect(JSON.parse(pool.query.mock.calls[1][1][1])).toEqual({ income: 200 });
  });

  it("rejects unapproved origins and returns CORS headers on protected errors", async () => {
    const { handler } = createTestApi();
    const denied = await call(handler, "/api/v1/finances", { origin: "https://evil.example" });
    const allowed = await call(handler, "/api/v1/finances", { token: null });

    expect(denied.response.status).toBe(403);
    expect(allowed.response.status).toBe(401);
    expect(allowed.response.headers.get("access-control-allow-origin")).toBe(origins[0]);
  });

  it("seals only the verified user's finance query", async () => {
    const seal = vi.fn(async ({ query }) => ({ sealed: true, query }));
    const { handler } = createTestApi({ realtime: { rawSql: (sql, params) => ({ sql, params }), seal } });
    const { response, data } = await call(handler, "/api/v1/finances/live", { method: "POST" });

    expect(response.status).toBe(200);
    expect(data.query.params).toEqual(["user-1"]);
  });

  it("rejects invalid preference values before writing", async () => {
    const pool = { query: vi.fn() };
    const { handler } = createTestApi({ pool });
    const result = await call(handler, "/api/v1/preferences", {
      method: "PUT",
      body: { preferences: { emailNotifications: true, financialPreferences: { riskTolerance: "unknown" } } },
    });

    expect(result.response.status).toBe(400);
    expect(result.data.code).toBe("invalid_input");
    expect(pool.query).not.toHaveBeenCalled();
  });

  it("returns an explicit configuration error instead of pretending AI generation succeeded", async () => {
    const { handler, pool, runTask } = createTestApi({ env: { NVIDIA_API_KEY: "", NVIDIA_MODEL_ID: "" } });
    const result = await call(handler, "/api/v1/generate", {
      method: "POST",
      body: { task: "advice", input: { income: 1000, fixedExpenses: 200, variableExpenses: 100 } },
    });

    expect(result.response.status).toBe(503);
    expect(result.data.code).toBe("ai_unconfigured");
    expect(pool.query).not.toHaveBeenCalled();
    expect(runTask).not.toHaveBeenCalled();
  });

  it("enforces the shared database burst limit and provides Retry-After", async () => {
    const pool = {
      query: vi.fn(async (sql) => {
        if (sql.includes("INSERT INTO ai_burst_limits")) return { rows: [], rowCount: 0 };
        return { rows: [{ retry_after: 12 }], rowCount: 1 };
      }),
    };
    const { handler, runTask } = createTestApi({
      pool,
      env: { NVIDIA_API_KEY: "configured", NVIDIA_MODEL_ID: "test-model" },
    });
    const result = await call(handler, "/api/v1/generate", {
      method: "POST",
      body: { task: "advice", input: { income: 1000, fixedExpenses: 200, variableExpenses: 100 } },
    });

    expect(result.response.status).toBe(429);
    expect(result.response.headers.get("retry-after")).toBe("12");
    expect(result.data.code).toBe("rate_limited");
    expect(runTask).not.toHaveBeenCalled();
  });
});
