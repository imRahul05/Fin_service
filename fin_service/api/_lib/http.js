import { serverConfig } from "./config.js";

export class HttpError extends Error {
  constructor(status, code, message, headers = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

export function sendJson(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(JSON.stringify(body));
}

const header = (req, name) => {
  const value = req.headers?.[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
};

/** The first address in x-forwarded-for is the client on Vercel. */
export function clientIp(req) {
  const forwarded = header(req, "x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return header(req, "x-real-ip") || req.socket?.remoteAddress || "unknown";
}

/**
 * Browsers send Origin on cross-site POSTs. Reject any origin that is not this
 * site or one listed in ALLOWED_ORIGINS. Server-to-server callers have no
 * Origin, and they still need a valid Firebase token to get past auth.
 */
export function assertAllowedOrigin(req) {
  const origin = header(req, "origin");
  if (!origin) return;
  const host = header(req, "x-forwarded-host") || header(req, "host");
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new HttpError(403, "origin_not_allowed", "This origin may not call the API.");
  }
  if (originHost === host) return;
  if (serverConfig.allowedOrigins.includes(origin)) return;
  throw new HttpError(403, "origin_not_allowed", "This origin may not call the API.");
}

/**
 * Reads the JSON body with a size cap. Vercel usually parses JSON already;
 * the local dev server passes the raw stream.
 */
export async function readJsonBody(req) {
  const contentType = header(req, "content-type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "unsupported_media_type", "Send the request as application/json.");
  }

  const declared = Number.parseInt(header(req, "content-length") || "0", 10);
  if (declared > serverConfig.maxBodyBytes) {
    throw new HttpError(413, "payload_too_large", "The request is too large.");
  }

  if (req.body !== undefined && req.body !== null && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    if (JSON.stringify(req.body).length > serverConfig.maxBodyBytes) {
      throw new HttpError(413, "payload_too_large", "The request is too large.");
    }
    return req.body;
  }

  let raw = typeof req.body === "string" || Buffer.isBuffer(req.body) ? String(req.body) : "";
  if (!raw && typeof req.on === "function") {
    raw = await new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      req.on("data", (chunk) => {
        size += chunk.length;
        if (size > serverConfig.maxBodyBytes) {
          reject(new HttpError(413, "payload_too_large", "The request is too large."));
          req.destroy?.();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      req.on("error", reject);
    });
  }

  try {
    return JSON.parse(raw || "{}");
  } catch {
    throw new HttpError(400, "invalid_json", "The request body is not valid JSON.");
  }
}
