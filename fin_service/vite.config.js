import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => ({
  plugins: [react(), tailwindcss()],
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
            { name: "vendor-neon", test: /node_modules[\\/](@neon|@ai-sdk|ai)[\\/]/ },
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
