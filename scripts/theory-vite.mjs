import { assessmentBoundary, privateFiles } from "./private-assessments.ts";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: fileURLToPath(new URL("../src/theory/", import.meta.url)),
  cacheDir: "../../node_modules/.vite-theory",
  envDir: false,
  envPrefix: [],
  publicDir: false,
  plugins: [react(), assessmentBoundary()],
  base: "./",
  server: {
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", ...privateFiles] }, host: "127.0.0.1", port: 4176, strictPort: true },
  build: { outDir: "../../dist/theory-lab", emptyOutDir: true },
});
