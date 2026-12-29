import { createHash } from "node:crypto";
import { visibleItems, standaloneTopics } from "./src/api/learning/practiceCatalog";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import {publicLessons,publicWork} from "./scripts/public-lessons";
import { assessmentBoundary, privateFiles } from "./scripts/private-assessments";
import { writtenRoutes } from "./src/theory/writtenRoutes";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {
  workspaceApiVersion, workspaceVersionHeader, workspaceVersionMismatch, workspaceApiUnavailable,
} from "./src/api/workspaceProtocol";

// Keep case titles and task definitions out of startup. The Node tests and
// the production loader use the same route generator.
function packedRoutes(){
  return {
    name:"public-written-routes",
    load(id:string){
      if(id.endsWith("/src/api/learning/lessons.ts"))return publicLessons();
      if(id.endsWith("/src/api/learning/javaWork.ts"))return publicWork();
      if(id.endsWith("/src/theory/writtenRoutes.ts"))
        return "export const writtenRoutes="+JSON.stringify(writtenRoutes);
    }
  }
}
const target = `http://127.0.0.1:${process.env.PORT || 4000}`;
const workspaceDev = process.env.CAREEROS_WORKSPACE_DEV === "1";

function checkWorkspaceVersion() {
  let checking: Promise<string | null> | undefined;
  return {
    name: "workspace-api-version",
    configureServer(server: import("vite").ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!/^\/api(?:[/?]|$)/.test(req.url ?? "")) { next(); return; }
        // Check the peer before forwarding requests, even when an older API ignores headers.
        checking ??= fetch(target + "/api/workspace-version", { signal: AbortSignal.timeout(2000) })
          .then(async (response) => response.ok ? (await response.json()).version ?? "" : "")
          .catch(() => null)
          .finally(() => { checking = undefined; });
        const version = await checking;
        const expected = req.headers[workspaceVersionHeader] ?? workspaceApiVersion;
        if (version && version === expected) {
          req.headers[workspaceVersionHeader] = expected;
          next();
          return;
        }
        res.writeHead(version === null ? 503 : 412, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        });
        res.end(JSON.stringify({ message: version === null ? workspaceApiUnavailable : workspaceVersionMismatch }));
      });
    },
  };
}

export default defineConfig(({command}) => ({
  publicDir: false,
  envDir: false,
  envPrefix: [],
  plugins: [{
    name: "hosted-session",
    apply: (_, env) => env.command === "build" && env.mode === "vercel",
    transformIndexHtml() {
      // Keep the one-shot response in memory only. Attach a rejection handler
      // immediately as the entry module can arrive after the request settles.
      return [{ tag: "script", injectTo: "head-prepend" as const,
        children: `if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
          window.__careerStatus = fetch("/api/auth/status", {cache:"no-store",signal:AbortSignal.timeout(30000)});
          window.__careerStatus.catch(function(){});
        }` }];
    }
  }, {
    name: "compressed-local-assets",
    apply: (_, env) => env.command === "build" && env.mode !== "vercel",
    // Vite finalizes preload links and CSS after generateBundle.
    writeBundle(options, bundle) {
      if (!options.dir) return;
      for (const file of Object.keys(bundle)) {
        if (!/^assets\/[\w.-]+-[\w-]{8,}\.(js|css)$/.test(file)) continue;
        const path = join(options.dir, file);
        const body = readFileSync(path);
        if (body.length >= 2048) writeFileSync(path + ".br",
          brotliCompressSync(body, {params: {[constants.BROTLI_PARAM_QUALITY]: 5}}));
      }
    }
  }, packedRoutes(),react(), assessmentBoundary(), ...(workspaceDev ? [checkWorkspaceVersion()] : [])],
  define: {
    "import.meta.env.CAREEROS_CATALOG_HASH": JSON.stringify(command === "build"
      ? createHash("sha256").update(JSON.stringify({items:visibleItems, extra:standaloneTopics})).digest("hex")
      : ""),
    "import.meta.env.CAREEROS_WORKSPACE_DEV": JSON.stringify(workspaceDev) },
  build: {
    outDir: "dist/web",
    // Cache the public bilingual scripts separately from player and experiment code.
    rollupOptions: { output: { manualChunks(id) {
      if (id.endsWith("/src/theory/studio/stories.ts")) return "theory-narration";
    } } },
  },
  server: {
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", ...privateFiles] },
    host: "localhost",
    port: 5173,
    proxy: {
      "/api": {
        target,
        // Preserve the browser's host for the API's same-origin write check.
        changeOrigin: false,
        configure: workspaceDev ? (proxy) => {
          proxy.on("error", (_error, _request, response) => {
            if ("writeHead" in response && !response.headersSent && !response.writableEnded) {
              response.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
              response.end(JSON.stringify({ message: workspaceApiUnavailable }));
            }
          });
        } : undefined,
      },
    },
  },
}));
