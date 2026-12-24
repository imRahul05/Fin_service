import { requireUser } from "./_lib/auth.js";
import { HttpError, assertAllowedOrigin, clientIp, readJsonBody, sendJson } from "./_lib/http.js";
import { checkBurst, consumeDailyQuota } from "./_lib/rateLimit.js";
import { parseReceiptOutput, parseTaskRequest } from "./_lib/tasks.js";
import { runTask } from "./_lib/gemini.js";

export const config = { maxDuration: 60 };

/**
 * POST /api/generate
 * Body: { task: "advice" | "scenario" | "spending" | "backward" | "question" | "tax" | "receipt", input: {...} }
 * Header: Authorization: Bearer <Firebase ID token> (guests use an anonymous Firebase session)
 *
 * Order of checks: method, origin, auth, burst limit, body size and shape,
 * daily quota, then the upstream call. Cheap checks run before anything that
 * costs money.
 */
export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      throw new HttpError(405, "method_not_allowed", "Use POST.", { Allow: "POST" });
    }
    assertAllowedOrigin(req);

    const user = await requireUser(req);
    checkBurst({ uid: user.uid, ip: clientIp(req) });

    const body = await readJsonBody(req);
    const parsed = parseTaskRequest(body);
    if (parsed.error) throw new HttpError(400, "invalid_request", parsed.error);

    const quota = await consumeDailyQuota(user, parsed.def.cost);
    const raw = await runTask(parsed.name, parsed.def, parsed.input);

    const headers = {
      "X-AI-Quota-Limit": String(quota.limit),
      "X-AI-Quota-Remaining": String(Math.max(0, quota.limit - quota.used)),
    };

    if (parsed.name === "receipt") {
      const receipt = parseReceiptOutput(raw);
      if (!receipt) throw new HttpError(422, "receipt_unreadable", "That image doesn't look like a receipt or payment screenshot.");
      return sendJson(res, 200, { receipt }, headers);
    }
    return sendJson(res, 200, { text: raw }, headers);
  } catch (error) {
    if (error instanceof HttpError) {
      return sendJson(res, error.status, { error: error.message, code: error.code }, error.headers);
    }
    console.error("Unexpected error in /api/generate:", error);
    return sendJson(res, 500, { error: "Something went wrong.", code: "internal" });
  }
}
