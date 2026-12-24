import { generateTask, isAiConfigured } from "../../functions/ai.js";
import { HttpError } from "../../functions/app.js";
import { parseReceiptOutput, parseTaskRequest } from "../../functions/tasks.js";

const MAX_BODY_BYTES = 3_000_000;

function sendJson(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  res.end(JSON.stringify(body));
}

function readJsonBody(req) {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "unsupported_media_type", "Send the request as JSON.");
  }

  const declaredLength = Number(req.headers["content-length"]);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    throw new HttpError(413, "body_too_large", "The request is too large.");
  }

  const rawBody = req.body;
  if (rawBody === undefined || rawBody === null) {
    throw new HttpError(400, "invalid_json", "The request body must be valid JSON.");
  }

  let body = rawBody;
  if (Buffer.isBuffer(rawBody)) body = rawBody.toString("utf8");
  if (typeof body === "string") {
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
      throw new HttpError(413, "body_too_large", "The request is too large.");
    }
    try {
      body = JSON.parse(body);
    } catch {
      throw new HttpError(400, "invalid_json", "The request body must be valid JSON.");
    }
  } else if (Buffer.byteLength(JSON.stringify(body)) > MAX_BODY_BYTES) {
    throw new HttpError(413, "body_too_large", "The request is too large.");
  }
  return body;
}

function bearerToken(req) {
  const authorization = req.headers.authorization || "";
  const match = /^Bearer\s+([A-Za-z0-9._~-]+)$/i.exec(authorization);
  if (!match) throw new HttpError(401, "auth_required", "Sign in to use this feature.");
  return match[1];
}

async function responseJson(response) {
  try {
    return await response.json();
  } catch {
    throw new HttpError(502, "quota_service_invalid_response", "The quota service returned an invalid response.");
  }
}

export function createAiHandler({ env = process.env, fetchImpl = fetch, runTask = generateTask } = {}) {
  return async function handleAiRequest(req, res) {
    let taskName;
    try {
      if (req.method !== "POST") {
        throw new HttpError(405, "method_not_allowed", "Use POST.", { Allow: "POST" });
      }

      const token = bearerToken(req);
      const parsed = parseTaskRequest(readJsonBody(req));
      if (parsed.error) throw new HttpError(400, "invalid_input", parsed.error);
      taskName = parsed.name;

      const neonApiUrl = env.NEON_API_URL || env.VITE_NEON_API_URL;
      if (!neonApiUrl) {
        throw new HttpError(503, "api_unconfigured", "The Neon API URL isn't configured for this deployment.");
      }
      if (!isAiConfigured(env)) {
        throw new HttpError(503, "ai_unconfigured", "NVIDIA_API_KEY and NVIDIA_MODEL_ID must be configured in Vercel.");
      }

      let quotaResponse;
      try {
        quotaResponse = await fetchImpl(`${neonApiUrl.replace(/\/+$/, "")}/api/v1/ai/quota`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ task: parsed.name }),
        });
      } catch (error) {
        console.error("Neon quota request failed", { task: taskName, message: error?.message });
        throw new HttpError(502, "quota_service_unavailable", "The quota service couldn't validate this request.");
      }

      const quota = await responseJson(quotaResponse);
      if (!quotaResponse.ok) {
        throw new HttpError(
          quotaResponse.status,
          quota?.code || "quota_request_failed",
          quota?.error || "The quota service couldn't validate this request.",
          quotaResponse.headers.get("Retry-After")
            ? { "Retry-After": quotaResponse.headers.get("Retry-After") }
            : {},
        );
      }
      if (!Number.isSafeInteger(quota?.remaining) || quota.remaining < 0) {
        throw new HttpError(502, "quota_service_invalid_response", "The quota service returned an invalid response.");
      }

      let output;
      try {
        output = await runTask(parsed.name, parsed.def, parsed.input, env);
      } catch (error) {
        if (error instanceof HttpError) throw error;
        console.error("NVIDIA generation failed", { task: taskName, message: error?.message });
        throw new HttpError(502, "ai_unavailable", "The AI service couldn't complete that request. Try again shortly.");
      }

      const quotaHeaders = { "X-AI-Quota-Remaining": String(quota.remaining) };
      if (parsed.name === "receipt") {
        const receipt = parseReceiptOutput(output);
        if (!receipt) {
          throw new HttpError(502, "receipt_parse_failed", "The image couldn't be read as a receipt. Try a clearer image.");
        }
        return sendJson(res, 200, { receipt }, quotaHeaders);
      }
      if (typeof output !== "string" || !output.trim()) {
        throw new HttpError(502, "ai_unavailable", "The AI service returned an empty response. Try again.");
      }
      return sendJson(res, 200, { text: output }, quotaHeaders);
    } catch (error) {
      if (error instanceof HttpError) {
        return sendJson(res, error.status, { error: error.message, code: error.code }, error.headers);
      }
      console.error("Vercel AI Function failed", { task: taskName, message: error?.message });
      return sendJson(res, 500, { error: "The AI request failed. Please try again.", code: "internal_error" });
    }
  };
}

export default createAiHandler();
