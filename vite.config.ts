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

export default defineConfig({
  publicDir: false,
  envDir: false,
  envPrefix: [],
  plugins: [packedRoutes(),react(), assessmentBoundary(), ...(workspaceDev ? [checkWorkspaceVersion()] : [])],
  define: { "import.meta.env.CAREEROS_WORKSPACE_DEV": JSON.stringify(workspaceDev) },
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
});
