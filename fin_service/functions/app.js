import { parseReceiptOutput, parseTaskRequest } from "./tasks.js";

const MAX_BODY_BYTES = 3_000_000;
const DEFAULT_ORIGINS = ["http://localhost:5173", "https://finsage-ai.vercel.app"];

export class HttpError extends Error {
  constructor(status, code, message, headers = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

const json = (body, status, headers) =>
  Response.json(body, {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });

function allowedOrigins(env) {
  const configured = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set(configured.length ? configured : DEFAULT_ORIGINS);
}

function corsHeaders(origin, allowed) {
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Expose-Headers": "Retry-After, X-AI-Quota-Remaining",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
  if (origin && allowed.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function positiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

async function readJson(request) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "unsupported_media_type", "Send the request as JSON.");
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    throw new HttpError(413, "body_too_large", "The request is too large.");
  }

  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) {
    throw new HttpError(413, "body_too_large", "The request is too large.");
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "invalid_json", "The request body must be valid JSON.");
  }
}

function jsonObject(value, maxBytes, field) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "invalid_input", `${field} must be an object.`);
  }
  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch {
    throw new HttpError(400, "invalid_input", `${field} must contain JSON data.`);
  }
  if (Buffer.byteLength(serialized) > maxBytes) {
    throw new HttpError(400, "invalid_input", `${field} is too large.`);
  }
  return serialized;
}

function transactionList(value) {
  if (!Array.isArray(value) || value.length > 500) {
    throw new HttpError(400, "invalid_input", "transactions must be an array of at most 500 items.");
  }
  for (const transaction of value) {
    jsonObject(transaction, 10_000, "Each transaction");
  }
  const serialized = JSON.stringify(value);
  if (Buffer.byteLength(serialized) > 1_500_000) {
    throw new HttpError(400, "invalid_input", "transactions is too large.");
  }
  return serialized;
}

function validatePreferences(value) {
  const preference = value?.preferences;
  if (!preference || typeof preference !== "object" || Array.isArray(preference)) {
    throw new HttpError(400, "invalid_input", "preferences must be an object.");
  }
  const { emailNotifications, financialPreferences } = preference;
  const riskTolerance = financialPreferences?.riskTolerance;
  const investmentGoals = financialPreferences?.investmentGoals;
  const savingsTarget = financialPreferences?.savingsTarget;
  if (
    typeof emailNotifications !== "boolean" ||
    !["conservative", "moderate", "aggressive"].includes(riskTolerance) ||
    !["retirement", "education", "home", "wealth"].includes(investmentGoals) ||
    !Number.isSafeInteger(savingsTarget) ||
    savingsTarget < 0 ||
    savingsTarget > 100_000_000
  ) {
    throw new HttpError(400, "invalid_input", "The preferences contain invalid values.");
  }
  return JSON.stringify({ emailNotifications, financialPreferences: { riskTolerance, investmentGoals, savingsTarget } });
}

function profileResponse(row) {
  return {
    exists: Boolean(row),
    finances: row?.finances ?? null,
    transactions: row?.transactions ?? [],
    updatedAt: row?.updated_at ?? null,
  };
}

async function getProfile(pool, userId) {
  const { rows } = await pool.query(
    "SELECT finances, transactions, updated_at FROM finance_profiles WHERE user_id = $1",
    [userId],
  );
  return rows[0] ?? null;
}

async function consumeBurst(pool, userId, limit) {
  const result = await pool.query(
    `INSERT INTO ai_burst_limits (user_id, window_start, request_count)
     VALUES ($1, date_trunc('minute', now()), 1)
     ON CONFLICT (user_id) DO UPDATE
     SET window_start = CASE
           WHEN ai_burst_limits.window_start = date_trunc('minute', now()) THEN ai_burst_limits.window_start
           ELSE date_trunc('minute', now())
         END,
         request_count = CASE
           WHEN ai_burst_limits.window_start = date_trunc('minute', now()) THEN ai_burst_limits.request_count + 1
           ELSE 1
         END
     WHERE ai_burst_limits.window_start <> date_trunc('minute', now())
        OR ai_burst_limits.request_count < $2
     RETURNING request_count`,
    [userId, limit],
  );
  if (result.rowCount) return;

  const { rows } = await pool.query(
    "SELECT GREATEST(1, CEIL(EXTRACT(EPOCH FROM (window_start + interval '1 minute' - now())))::integer) AS retry_after FROM ai_burst_limits WHERE user_id = $1",
    [userId],
  );
  throw new HttpError(429, "rate_limited", "Wait a moment before making another AI request.", {
    "Retry-After": String(rows[0]?.retry_after ?? 1),
  });
}

async function consumeDailyQuota(pool, userId, units, limit) {
  const today = new Date().toISOString().slice(0, 10);
  const result = await pool.query(
    `INSERT INTO ai_usage (user_id, usage_date, units)
     VALUES ($1, $2::date, $3)
     ON CONFLICT (user_id, usage_date) DO UPDATE
     SET units = ai_usage.units + EXCLUDED.units, updated_at = now()
     WHERE ai_usage.units + EXCLUDED.units <= $4
     RETURNING units`,
    [userId, today, units, limit],
  );
  if (!result.rowCount) {
    throw new HttpError(429, "daily_quota_reached", "You've reached today's AI limit.");
  }
  return Math.max(0, limit - result.rows[0].units);
}

async function requireUser(request, verifyToken) {
  const authorization = request.headers.get("authorization") || "";
  const match = /^Bearer\s+([A-Za-z0-9._~-]+)$/i.exec(authorization);
  if (!match) throw new HttpError(401, "auth_required", "Sign in to use this feature.");

  try {
    const user = await verifyToken(match[1]);
    if (typeof user?.sub !== "string" || !user.sub) throw new Error("Missing subject");
    return user.sub;
  } catch {
    throw new HttpError(401, "invalid_token", "Your session has expired. Sign in again.");
  }
}

export function createApiHandler({ pool, verifyToken, realtime, runTask, env = process.env }) {
  const origins = allowedOrigins(env);

  return async function handle(request) {
    const origin = request.headers.get("origin");
    const headers = corsHeaders(origin, origins);
    const url = new URL(request.url);
    const route = url.pathname.replace(/\/+$/, "") || "/";

    if (origin && !origins.has(origin)) {
      return json({ error: "This origin is not allowed.", code: "origin_not_allowed" }, 403, headers);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (route === "/health") {
      if (request.method !== "GET") return json({ error: "Method not allowed.", code: "method_not_allowed" }, 405, { ...headers, Allow: "GET, OPTIONS" });
      return json({ ok: true }, 200, headers);
    }

    const supportedRoutes = new Set([
      "/api/v1/finances",
      "/api/v1/finances/import",
      "/api/v1/finances/transactions",
      "/api/v1/finances/live",
      "/api/v1/preferences",
      "/api/v1/generate",
    ]);
    if (!supportedRoutes.has(route)) {
      return json({ error: "Not found.", code: "not_found" }, 404, headers);
    }

    const allowedMethods = {
      "/api/v1/finances": ["GET", "PUT"],
      "/api/v1/finances/import": ["POST"],
      "/api/v1/finances/transactions": ["PATCH"],
      "/api/v1/finances/live": ["POST"],
      "/api/v1/preferences": ["GET", "PUT"],
      "/api/v1/generate": ["POST"],
    }[route];
    if (!allowedMethods.includes(request.method)) {
      return json(
        { error: "Method not allowed.", code: "method_not_allowed" },
        405,
        { ...headers, Allow: `${allowedMethods.join(", ")}, OPTIONS` },
      );
    }

    try {
      const userId = await requireUser(request, verifyToken);

      if (route === "/api/v1/finances" && request.method === "GET") {
        return json(profileResponse(await getProfile(pool, userId)), 200, headers);
      }

      if (route === "/api/v1/finances" && request.method === "PUT") {
        const body = await readJson(request);
        const finances = jsonObject(body?.finances, 100_000, "finances");
        const transactions = transactionList(body?.transactions);
        const { rows } = await pool.query(
          `INSERT INTO finance_profiles (user_id, finances, transactions)
           VALUES ($1, $2::jsonb, $3::jsonb)
           ON CONFLICT (user_id) DO UPDATE
           SET finances = EXCLUDED.finances, transactions = EXCLUDED.transactions, updated_at = now()
           RETURNING finances, transactions, updated_at`,
          [userId, finances, transactions],
        );
        return json(profileResponse(rows[0]), 200, headers);
      }

      if (route === "/api/v1/finances/import") {
        const body = await readJson(request);
        const finances = jsonObject(body?.finances, 100_000, "finances");
        const transactions = transactionList(body?.transactions);
        const result = await pool.query(
          `INSERT INTO finance_profiles (user_id, finances, transactions)
           VALUES ($1, $2::jsonb, $3::jsonb)
           ON CONFLICT (user_id) DO NOTHING`,
          [userId, finances, transactions],
        );
        return json({ imported: result.rowCount === 1, ...profileResponse(await getProfile(pool, userId)) }, 200, headers);
      }

      if (route === "/api/v1/finances/transactions") {
        const body = await readJson(request);
        const transactions = transactionList(body?.transactions);
        const { rows } = await pool.query(
          `INSERT INTO finance_profiles (user_id, transactions)
           VALUES ($1, $2::jsonb)
           ON CONFLICT (user_id) DO UPDATE
           SET transactions = EXCLUDED.transactions, updated_at = now()
           RETURNING finances, transactions, updated_at`,
          [userId, transactions],
        );
        return json(profileResponse(rows[0]), 200, headers);
      }

      if (route === "/api/v1/finances/live") {
        const query = await realtime.seal({
          query: realtime.rawSql(
            "SELECT user_id, finances, transactions, updated_at FROM finance_profiles WHERE user_id = $1",
            [userId],
          ),
        });
        return json(query, 200, headers);
      }

      if (route === "/api/v1/preferences" && request.method === "GET") {
        const { rows } = await pool.query("SELECT preferences, updated_at FROM user_preferences WHERE user_id = $1", [userId]);
        return json({ preferences: rows[0]?.preferences ?? null, updatedAt: rows[0]?.updated_at ?? null }, 200, headers);
      }

      if (route === "/api/v1/preferences" && request.method === "PUT") {
        const body = await readJson(request);
        const preferences = validatePreferences(body);
        const { rows } = await pool.query(
          `INSERT INTO user_preferences (user_id, preferences)
           VALUES ($1, $2::jsonb)
           ON CONFLICT (user_id) DO UPDATE
           SET preferences = EXCLUDED.preferences, updated_at = now()
           RETURNING preferences, updated_at`,
          [userId, preferences],
        );
        return json({ preferences: rows[0].preferences, updatedAt: rows[0].updated_at }, 200, headers);
      }

      const body = await readJson(request);
      const parsed = parseTaskRequest(body);
      if (parsed.error) throw new HttpError(400, "invalid_input", parsed.error);
      if (!env.NVIDIA_API_KEY || !env.NVIDIA_MODEL_ID) {
        throw new HttpError(503, "ai_unconfigured", "NVIDIA_API_KEY and NVIDIA_MODEL_ID must be configured before AI generation can run.");
      }

      await consumeBurst(pool, userId, positiveInt(env.AI_BURST_PER_MINUTE, 6));
      const remaining = await consumeDailyQuota(pool, userId, parsed.def.cost, positiveInt(env.AI_DAILY_QUOTA, 60));

      let output;
      try {
        output = await runTask(parsed.name, parsed.def, parsed.input, env);
      } catch (error) {
        if (error instanceof HttpError) throw error;
        console.error("NVIDIA generation failed", { task: parsed.name, message: error?.message });
        throw new HttpError(502, "ai_unavailable", "The AI service couldn't complete that request. Try again shortly.");
      }

      if (parsed.name === "receipt") {
        const receipt = parseReceiptOutput(output);
        if (!receipt) throw new HttpError(502, "receipt_parse_failed", "The image couldn't be read as a receipt. Try a clearer image.");
        return json({ receipt }, 200, { ...headers, "X-AI-Quota-Remaining": String(remaining) });
      }

      if (typeof output !== "string" || !output.trim()) {
        throw new HttpError(502, "ai_unavailable", "The AI service returned an empty response. Try again.");
      }
      return json({ text: output }, 200, { ...headers, "X-AI-Quota-Remaining": String(remaining) });
    } catch (error) {
      if (error instanceof HttpError) {
        return json(
          { error: error.message, code: error.code },
          error.status,
          { ...headers, ...error.headers },
        );
      }
      console.error("Neon API request failed", { route, message: error?.message });
      return json({ error: "The service couldn't complete that request.", code: "internal_error" }, 500, headers);
    }
  };
}
