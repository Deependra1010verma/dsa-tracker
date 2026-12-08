import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: fileURLToPath(new URL("../src/theory/", import.meta.url)),
  cacheDir: "../../node_modules/.vite-theory",
  envDir: false,
  envPrefix: [],
  publicDir: false,
  plugins: [react()],
  base: "./",
  server: { host: "127.0.0.1", port: 4176, strictPort: true },
  build: { outDir: "../../dist/theory-lab", emptyOutDir: true },
});
