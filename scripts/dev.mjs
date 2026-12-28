import { spawn } from "node:child_process";
import { existsSync, readFileSync, unlinkSync, watch, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";
import dotenv from "dotenv";

const built = process.argv.includes("--built");
const demo = process.argv.includes("--demo");
const workspace = process.argv.includes("--workspace");
const local = process.argv.includes("--local");
const privateKeys = ["MONGODB_URI", "PREVIEW_MONGODB_URI", "DSA_BACKUP_MONGODB_URI", "USERNAME", "LOGIN_USERNAME",
  "PASSWORD", "LOGIN_PASSWORD", "JWT_SECRET", "SESSION_SECRET"];
if ([demo, workspace, local].filter(Boolean).length > 1) {
  console.error("Choose one workspace mode per launch.");
  process.exit(1);
}
if (demo) {
  const hosted = process.env.NODE_ENV === "production" || process.env.VERCEL ||
    process.env.VERCEL_ENV || process.env.VERCEL_TARGET_ENV || process.env.RAILWAY_ENVIRONMENT;
  if (hosted) {
    console.error("The demo launcher requires a local development environment.");
    process.exit(1);
  }
  Object.assign(process.env, {
    NODE_ENV: "development", DSA_DEMO: "1", DOTENV_CONFIG_PATH: "/dev/null", PORT: "0",
    MONGODB_URI: "", PREVIEW_MONGODB_URI: "", USERNAME: "", PASSWORD: "",
    LOGIN_USERNAME: "", LOGIN_PASSWORD: "", JWT_SECRET: "", SESSION_SECRET: "",
  });
} else {
  const selected = process.env.DOTENV_CONFIG_PATH || (workspace ? fileURLToPath(new URL("../.env", import.meta.url)) : undefined);
  // An explicitly selected owner file is authoritative. Leftover shell aliases can
  // otherwise select another workspace or supersede the original login and signing key.
  if (workspace && selected) {
    for (const key of privateKeys) delete process.env[key];
  }
  const loaded = dotenv.config({ path: selected || ".env", quiet: true });
  if (workspace && selected && loaded.error) {
    console.error("Cannot read DOTENV_CONFIG_PATH. Restore the private configuration file and check its permissions.");
    process.exit(1);
  }
  if (workspace) process.env.PORT = built ? (process.env.CAREEROS_WEB_PORT || "5173") : (process.env.PORT || "0");
  process.env.NODE_ENV ||= "development";
}

if (workspace && (process.env.NODE_ENV !== "development" || process.env.VERCEL || process.env.VERCEL_ENV ||
    process.env.VERCEL_TARGET_ENV || process.env.RAILWAY_ENVIRONMENT)) {
  console.error("The existing-workspace launcher requires local development mode.");
  process.exit(1);
}
if (local) {
  const port = Number(process.env.CAREEROS_LOCAL_DB_PORT || 27019);
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_TARGET_ENV ||
      process.env.RAILWAY_ENVIRONMENT || !Number.isInteger(port) || port < 1024 || port > 65535 ||
      !(process.env.USERNAME || process.env.LOGIN_USERNAME)?.trim() || !(process.env.PASSWORD || process.env.LOGIN_PASSWORD)) {
    throw new Error("Durable local study requires a private login, development mode and a valid local database port.");
  }
  Object.assign(process.env, {MONGODB_URI:"mongodb://127.0.0.1:" + port + "/careeros?replicaSet=careeros-local", DSA_DEMO:"0"});
}
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (built && !["dist/web/index.html","dist/api/index.js"].every(file => existsSync(path.join(rootDir,file)))) {
  console.error("Run npm run build before starting the built workspace.");
  process.exit(1);
}
const tsxCli = path.join(rootDir, "node_modules", "tsx", "dist", "cli.mjs");
const viteCli = path.join(rootDir, "node_modules", "vite", "bin", "vite.js");
const nodeBin = process.execPath;

const children = new Set();
let stopping = false;
let watcher, restartTimer;

if (workspace) {
  const lock = path.join(rootDir, ".env.workspace.pid");
  try {
    writeFileSync(lock, String(process.pid), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    console.error("A workspace launcher lock already exists. Use the running workspace or stop its Terminal with Ctrl+C. After a crash, check the PID in .env.workspace.pid before removing that lock.");
    process.exit(1);
  }
  process.on("exit", () => {
    try {
      if (readFileSync(lock, "utf8") === String(process.pid)) unlinkSync(lock);
    } catch { /* The lock may already have been cleared. */ }
  });
}

function terminate(child, signal = "SIGTERM") {
  const timer = setTimeout(() => child.kill("SIGKILL"), 6000);
  timer.unref();
  child.once("close", () => clearTimeout(timer));
  child.kill(signal);
}

function stop(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  clearTimeout(restartTimer);
  watcher?.close();
  for (const child of children) terminate(child, signal);
}

function start(args, options, onClose) {
  const child = spawn(nodeBin, args, { cwd: rootDir, ...options });
  children.add(child);
  child.once("error", () => { process.exitCode = 1; stop(); });
  child.once("close", (code) => {
    children.delete(child);
    if (stopping) return;
    if (onClose) { onClose(code); return; }
    process.exitCode = code ?? 1;
    stop();
  });
  return child;
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop());

// The demo requests an OS-assigned port. Only proxy to this child's confirmed listener.
const apiArgs = built && workspace ? ["dist/api/index.js", "--workspace"] : demo || workspace ? ["--import", "tsx", "src/api/index.ts", ...(workspace ? ["--workspace"] : [])]
  : [tsxCli, "watch", "src/api/index.ts"];
// The private launcher has already selected and loaded the file. Pass that configuration
// as a snapshot so a second read cannot fill in different credentials or aliases.
const apiEnv = workspace
  ? { ...process.env, DOTENV_CONFIG_PATH: "/dev/null", CAREEROS_WORKSPACE_DEV: built ? "" : "1" }
  : process.env;
let api, apiPort, restartRequested = false;
function startApi() {
  restartRequested = false;
  api = start(apiArgs, {
    stdio: ["inherit", "pipe", "inherit"],
    env: apiPort ? { ...apiEnv, PORT: apiPort } : apiEnv,
  }, workspace ? (code) => {
    api = undefined;
    if (built) { process.exitCode = code ?? 1; stop(); return; }
    if (restartRequested) startApi();
    else if (!apiPort) { process.exitCode = code ?? 1; stop(); }
    else console.error("Workspace API stopped. Save a backend correction or restart npm run dev:workspace.");
  } : undefined);
  createInterface({ input: api.stdout }).on("line", (line) => {
    console.log(line);
    const match = /^API running on port (\d+)$/.exec(line);
    if (!match || apiPort || stopping) return;
    apiPort = match[1];
    if (built) {
      console.log("Local: http://localhost:" + apiPort);
      return;
    }
    const webEnv = { ...process.env, PORT: apiPort, CAREEROS_WORKSPACE_DEV: workspace ? "1" : "" };
    for (const key of privateKeys) delete webEnv[key];
    start([viteCli], { stdio: "inherit", env: webEnv });
  });
}

if (workspace && !built) {
  watcher = watch(path.join(rootDir, "src/api"), { recursive: true }, (_event, filename) => {
    if (filename && !/\.(?:[cm]?[jt]s|json)$/.test(filename)) return;
    clearTimeout(restartTimer);
    restartTimer = setTimeout(() => {
      if (stopping || restartRequested) return;
      if (!api) { startApi(); return; }
      console.log("Backend changed. Restarting the workspace API…");
      restartRequested = true;
      terminate(api);
    }, 180);
  });
  watcher.on("error", () => {
    console.error("Backend watcher stopped. Restart npm run dev:workspace.");
    process.exitCode = 1;
    stop();
  });
}
startApi();
