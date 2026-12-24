import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Declare your Neon services here
  preview: {
    realtime: {
      allowedOrigins: ["http://localhost:5173", "https://finsage-ai.vercel.app"],
    },
  },
  auth: true,
  functions: {
    finapi: {
      name: "FinSage API",
      source: "./functions/index.js",
      env: {
        NEON_REALTIME_SECRET: { value: process.env.NEON_REALTIME_SECRET, required: true },
        NVIDIA_API_KEY: { value: process.env.NVIDIA_API_KEY, required: false },
        NVIDIA_MODEL_ID: { value: process.env.NVIDIA_MODEL_ID, required: false },
        ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || "http://localhost:5173,https://finsage-ai.vercel.app",
        AI_DAILY_QUOTA: process.env.AI_DAILY_QUOTA || "60",
        AI_BURST_PER_MINUTE: process.env.AI_BURST_PER_MINUTE || "6",
      },
    },
  },
  buckets: {
    // "private" is the default; use "public_read" for anonymous reads
    uploads: { access: "private" },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
