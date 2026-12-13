import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";
import dotenv from "dotenv";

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
  const selected = process.env.DOTENV_CONFIG_PATH;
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
const tsxCli = path.join(rootDir, "node_modules", "tsx", "dist", "cli.mjs");
const viteCli = path.join(rootDir, "node_modules", "vite", "bin", "vite.js");
const nodeBin = process.execPath;

const children = [];
let stopping = false;

function stop(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill(signal);
}

function start(args, options) {
  const child = spawn(nodeBin, args, { cwd: rootDir, ...options });
  children.push(child);
  child.once("error", () => { process.exitCode = 1; stop(); });
  child.once("exit", (code) => {
    if (stopping) return;
    process.exitCode = code ?? 1;
    stop();
  });
  return child;
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop());

// The demo requests an OS-assigned port. Only proxy to this child's confirmed listener.
const apiArgs = demo || workspace ? ["--import", "tsx", "src/api/index.ts", ...(workspace ? ["--workspace"] : [])]
  : [tsxCli, "watch", "src/api/index.ts"];
// The private launcher has already selected and loaded the file. Pass that configuration
// as a snapshot so a second read cannot fill in different credentials or aliases.
const apiEnv = workspace ? { ...process.env, DOTENV_CONFIG_PATH: "/dev/null" } : process.env;
const api = start(apiArgs, { stdio: ["inherit", "pipe", "inherit"], env: apiEnv });
let webStarted = false;
createInterface({ input: api.stdout }).on("line", (line) => {
  console.log(line);
  const match = /^API running on port (\d+)$/.exec(line);
  if (!match || webStarted || stopping) return;
  webStarted = true;
  const webEnv = { ...process.env, PORT: match[1] };
  for (const key of privateKeys) delete webEnv[key];
  start([viteCli], { stdio: "inherit", env: webEnv });
});
