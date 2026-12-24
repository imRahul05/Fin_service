import { attachDatabasePool } from "@neon/functions";
import { createRealtime, rawSql } from "@neon/realtime/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { Pool } from "pg";
import { createApiHandler } from "./app.js";
import { generateTask } from "./ai.js";

const databaseUrl = process.env.DATABASE_URL;
const authBaseUrl = process.env.NEON_AUTH_BASE_URL;
const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
const realtimeSecret = process.env.NEON_REALTIME_SECRET;

if (!databaseUrl || !authBaseUrl || !jwksUrl || !realtimeSecret) {
  throw new Error("DATABASE_URL, Neon Auth URLs, and NEON_REALTIME_SECRET are required.");
}

const pool = new Pool({ connectionString: databaseUrl, max: 5 });
attachDatabasePool(pool);

const authIssuer = new URL(authBaseUrl).origin;
const jwks = createRemoteJWKSet(new URL(jwksUrl));
const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
const realtime = createRealtime({ secret: realtimeSecret, db: databaseName });

const handler = createApiHandler({
  pool,
  realtime: {
    rawSql,
    seal: (input) => realtime.seal(input),
  },
  verifyToken: async (token) => {
    const { payload } = await jwtVerify(token, jwks, { issuer: authIssuer });
    return payload;
  },
  runTask: generateTask,
});

export default handler;
