import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Serves the Vercel functions in api/ during `npm run dev`, so the AI features
 * work locally without `vercel dev`. Server-only variables from .env files are
 * given to the functions and never to the browser bundle.
 */
function localApi(mode) {
  return {
    name: "local-api",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(mode, __dirname, "");
      for (const [key, value] of Object.entries(env)) {
        if (!key.startsWith("VITE_") && process.env[key] === undefined) process.env[key] = value;
      }
      process.env.FIREBASE_PROJECT_ID ??= env.VITE_FIREBASE_PROJECT_ID;

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        const match = /^\/api\/([a-z0-9-]+)$/.exec(url.pathname);
        if (!match) return next();
        try {
          const mod = await server.ssrLoadModule(path.join(__dirname, "api", `${match[1]}.js`));
          await mod.default(req, res);
        } catch (error) {
          if (error?.code === "ERR_LOAD_URL" || /Failed to load/.test(String(error))) return next();
          console.error(error);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: "Local API error" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApi(mode)],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        advancedChunks: {
          groups: [
            { name: "vendor-firebase", test: /node_modules[\\/](@firebase|firebase)/ },
            { name: "vendor-charts", test: /node_modules[\\/](chart\.js|react-chartjs-2)/ },
            { name: "vendor-markdown", test: /node_modules[\\/](react-markdown|remark|micromark|mdast|unified|hast)/ },
            { name: "vendor-react", test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
  },
}));
