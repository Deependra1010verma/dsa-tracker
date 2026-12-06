import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  envDir: false,
  envPrefix: [],
  plugins: [react()],
  build: { outDir: "dist/web" },
  server: {
    host: "localhost",
    port: 5173,
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${process.env.PORT || 4000}`,
        // Preserve the browser's host for the API's same-origin write check.
        changeOrigin: false,
      },
    },
  },
});
