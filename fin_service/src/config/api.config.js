import { getAuthClient } from "./neonAuth";

export class ApiRequestError extends Error {
  constructor(message, { status = 0, code = "unknown" } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const FRIENDLY = {
  auth_required: "Sign in to use this feature.",
  invalid_token: "Your session has expired. Sign in again.",
  api_unconfigured: "The Neon API isn't configured for this deployment.",
  network: "Couldn't reach the server. Check your connection and try again.",
};

function messageFor(code, fallback) {
  return FRIENDLY[code] || fallback || "The request failed. Please try again.";
}

export async function apiRequest(path, { method = "GET", body } = {}) {
  const baseUrl = import.meta.env.VITE_NEON_API_URL;
  if (!baseUrl) {
    throw new ApiRequestError(messageFor("api_unconfigured"), { status: 503, code: "api_unconfigured" });
  }

  let tokenResult;
  try {
    tokenResult = await getAuthClient().token();
  } catch {
    throw new ApiRequestError(messageFor("auth_required"), { status: 401, code: "auth_required" });
  }
  const token = tokenResult?.data?.token;
  if (tokenResult?.error || !token) {
    throw new ApiRequestError(messageFor("auth_required"), { status: 401, code: "auth_required" });
  }

  let response;
  try {
    response = await fetch(`${baseUrl.replace(/\/+$/, "")}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiRequestError(messageFor("network"), { code: "network" });
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiRequestError("The server returned an invalid response.", {
      status: response.status,
      code: "invalid_response",
    });
  }

  if (!response.ok) {
    const code = data?.code || "unknown";
    throw new ApiRequestError(messageFor(code, data?.error), { status: response.status, code });
  }
  return data;
}
