import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import path from "node:path";
import dotenv from "dotenv";

const demo = process.argv.includes("--demo");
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
  dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || ".env", quiet: true });
  process.env.NODE_ENV ||= "development";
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
const apiArgs = demo ? ["--import", "tsx", "src/api/index.ts"] : [tsxCli, "watch", "src/api/index.ts"];
const api = start(apiArgs, { stdio: ["inherit", "pipe", "inherit"], env: process.env });
let webStarted = false;
createInterface({ input: api.stdout }).on("line", (line) => {
  console.log(line);
  const match = /^API running on port (\d+)$/.exec(line);
  if (!match || webStarted || stopping) return;
  webStarted = true;
  start([viteCli], { stdio: "inherit", env: { ...process.env, PORT: match[1] } });
});
