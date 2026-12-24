import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { serverConfig } from "./config.js";
import { getAdminApp, hasServiceAccount } from "./auth.js";
import { HttpError } from "./http.js";

const MINUTE = 60_000;

/**
 * Sliding one-minute window kept in this server instance's memory. It stops
 * bursts and scripted loops cheaply. Serverless instances do not share memory,
 * so the daily quota below is the limit that holds across instances.
 */
const windows = new Map();

function hitWindow(key, limit, now) {
  const recent = (windows.get(key) || []).filter((t) => now - t < MINUTE);
  if (recent.length >= limit) {
    windows.set(key, recent);
    const retryAfter = Math.max(1, Math.ceil((MINUTE - (now - recent[0])) / 1000));
    return { ok: false, retryAfter };
  }
  recent.push(now);
  windows.set(key, recent);
  if (windows.size > 5_000) {
    for (const [k, times] of windows) {
      if (!times.some((t) => now - t < MINUTE)) windows.delete(k);
    }
  }
  return { ok: true };
}

export function checkBurst({ uid, ip }, now = Date.now()) {
  const byUser = hitWindow(`u:${uid}`, serverConfig.burstPerUser, now);
  const byIp = byUser.ok ? hitWindow(`ip:${ip}`, serverConfig.burstPerIp, now) : byUser;
  const blocked = !byUser.ok ? byUser : !byIp.ok ? byIp : null;
  if (blocked) {
    throw new HttpError(429, "rate_limited", "Too many requests. Wait a moment and try again.", {
      "Retry-After": String(blocked.retryAfter),
    });
  }
}

const dayKey = (now) => new Date(now).toISOString().slice(0, 10);
const memoryQuota = new Map();
let warnedNoStore = false;

/** Default store: Firestore when a service account is set, memory otherwise. */
const defaultStore = {
  async consume(uid, day, cost, limit) {
    if (!hasServiceAccount()) {
      if (!warnedNoStore) {
        console.warn("FIREBASE_SERVICE_ACCOUNT is not set: the daily AI quota is kept per server instance only.");
        warnedNoStore = true;
      }
      const key = `${uid}:${day}`;
      const used = memoryQuota.get(key) || 0;
      if (used + cost > limit) return { ok: false, used };
      memoryQuota.set(key, used + cost);
      return { ok: true, used: used + cost };
    }

    const db = getFirestore(getAdminApp());
    const ref = db.collection("aiUsage").doc(`${uid}_${day}`);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const used = snap.exists ? snap.get("units") || 0 : 0;
      if (used + cost > limit) return { ok: false, used };
      tx.set(
        ref,
        { uid, day, units: used + cost, updatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      );
      return { ok: true, used: used + cost };
    });
  },
};

let store = defaultStore;
export function setQuotaStoreForTests(next) {
  store = next || defaultStore;
}
export function resetRateLimitsForTests() {
  windows.clear();
  memoryQuota.clear();
}

export async function consumeDailyQuota({ uid, isGuest }, cost, now = Date.now()) {
  const limit = isGuest ? serverConfig.dailyQuotaGuest : serverConfig.dailyQuotaUser;
  const result = await store.consume(uid, dayKey(now), cost, limit);
  if (!result.ok) {
    const message = isGuest
      ? "You've used today's free guest requests. Create an account for more."
      : "You've reached today's AI limit. It resets at midnight UTC.";
    throw new HttpError(429, "daily_quota_reached", message);
  }
  return { used: result.used, limit };
}
