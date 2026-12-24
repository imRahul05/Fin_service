import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Pool } from "pg";

const { NEON_BRANCH_ID, NEON_FUNCTION_HOST_SUFFIX, DATABASE_URL, AWS_ENDPOINT_URL_S3 } = process.env;
if (!NEON_BRANCH_ID || !NEON_FUNCTION_HOST_SUFFIX || !DATABASE_URL || !AWS_ENDPOINT_URL_S3) {
  throw new Error("Pull the target branch's Neon, Postgres, and Object Storage environment before running this smoke test.");
}

const apiUrl = `https://${NEON_BRANCH_ID}-finapi${NEON_FUNCTION_HOST_SUFFIX}`;
const pool = new Pool({ connectionString: DATABASE_URL, max: 1 });
const storage = new S3Client({ forcePathStyle: true });
const key = `smoke-tests/${randomUUID()}.txt`;
const payload = "FinSage Neon Object Storage smoke test";
let objectCreated = false;

try {
  const health = await fetch(`${apiUrl}/health`);
  if (!health.ok || !(await health.json()).ok) {
    throw new Error(`Neon Function health check failed with HTTP ${health.status}.`);
  }
  console.log("Neon Function health check passed.");

  const protectedResponse = await fetch(`${apiUrl}/api/v1/finances`, {
    headers: { Origin: "https://finsage-ai.vercel.app" },
  });
  if (protectedResponse.status !== 401) {
    throw new Error(`Unauthenticated finance access returned HTTP ${protectedResponse.status}, expected 401.`);
  }
  if (protectedResponse.headers.get("access-control-allow-origin") !== "https://finsage-ai.vercel.app") {
    throw new Error("The production origin was not returned in the Function's CORS response.");
  }
  console.log("Function JWT protection and production CORS checks passed.");

  await pool.query("SELECT user_id, finances, transactions FROM finance_profiles LIMIT 0");
  await pool.query("SELECT user_id, preferences FROM user_preferences LIMIT 0");
  console.log("Neon Postgres schema check passed.");

  await storage.send(
    new PutObjectCommand({
      Bucket: "uploads",
      Key: key,
      Body: payload,
      ContentType: "text/plain",
    }),
  );
  objectCreated = true;
  const object = await storage.send(new GetObjectCommand({ Bucket: "uploads", Key: key }));
  const downloaded = await object.Body?.transformToString();
  if (downloaded !== payload) throw new Error("The storage smoke object did not round-trip.");
  console.log("Neon Object Storage upload/download check passed.");
} finally {
  try {
    if (objectCreated) await storage.send(new DeleteObjectCommand({ Bucket: "uploads", Key: key }));
  } finally {
    storage.destroy();
    await pool.end();
  }
}
