import { createRealtimeClient } from "@neon/realtime/client";

const realtimeUrl = import.meta.env.VITE_NEON_REALTIME_URL;
let client;

export function getRealtimeClient() {
  if (!realtimeUrl) return null;
  client ??= createRealtimeClient({ url: realtimeUrl });
  return client;
}
