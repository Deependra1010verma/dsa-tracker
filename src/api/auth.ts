import crypto from "node:crypto";
import type { Express, Request, Response } from "express";

import { config } from "./config.js";

const { hosted, username, password, configured, temporary, demo } = config;
const lifetime = 12 * 60 * 60 * 1000;
const cookieName = hosted ? "__Host-dsa_session" : demo ? "dsa_demo_session" : "dsa_session";
const cookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: hosted,
  path: "/",
};
const deployment = process.env.VERCEL_TARGET_ENV || process.env.VERCEL_ENV || process.env.RAILWAY_ENVIRONMENT || (hosted ? "hosted" : "local");
const key = crypto
  .createHmac(
    "sha256",
    demo || !config.signingSecret ? crypto.randomBytes(32) : config.signingSecret,
  )
  .update(JSON.stringify(["dsa-session-v3", deployment, username, password]))
  .digest();

const draftScope = crypto.createHash("sha256").update(JSON.stringify([deployment, demo ? "demo" : "private", username, config.mongoUri.replace(/.*@/, "").split("?")[0]])).digest("hex");

function signature(payload: string) {
  return crypto.createHmac("sha256", key).update(payload).digest("base64url");
}

function equal(a: string, b: string) {
  const digest = (value: string) =>
    crypto.createHash("sha256").update(value).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
}

function authenticated(req: Request) {
  if (!configured && !demo) return false;
  const cookie = req.headers.cookie
    ?.split(/;\s*/)
    .find((part) => part.startsWith(cookieName + "="));
  const parts = cookie?.slice(cookieName.length + 1).split(".");
  if (!parts || parts.length !== 3) return false;
  const [expires, nonce, mac] = parts;
  const remaining = Number(expires) - Date.now();
  return (
    remaining > 0 &&
    remaining <= lifetime &&
    equal(signature(expires + "." + nonce), mac)
  );
}

function startSession(res: Response) {
  const payload = Date.now() + lifetime + "." + crypto.randomBytes(18).toString("base64url");
  res
    .cookie(cookieName, payload + "." + signature(payload), {
      ...cookieOptions,
      maxAge: lifetime,
    })
    .json({ success: true, draftScope });
}

export function registerAuth(app: Express, storageReady: () => Promise<boolean>) {
  const failures = new Map<string, { count: number; until: number }>();
  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    const origin = req.get("origin");
    if (origin && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      let sameHost = false;
      try {
        const url = new URL(origin);
        const protocol = hosted || req.secure ? "https:" : "http:";
        sameHost = url.host === req.get("host") && url.protocol === protocol;
      } catch {
        /* Reject malformed origins. */
      }
      if (!sameHost) {
        res
          .status(403)
          .json({ message: "Use the workspace origin for this request." });
        return;
      }
    }
    next();
  });
  app.get("/api/auth/status", (req, res) => {
    res.json({
      isConfigured: configured,
      demo,
      temporary,
      authenticated: authenticated(req),
      draftScope: authenticated(req) ? draftScope : undefined,
    });
  });
  app.post("/api/auth/demo", async (_req, res) => {
    if (!demo) {
      res.status(404).json({ message: "Demo login is unavailable." });
      return;
    }
    if (!(await storageReady())) {
      res.status(503).json({ message: "Could not start the demo workspace." });
      return;
    }
    startSession(res);
  });
  app.post("/api/auth/login", async (req, res) => {
    if (!configured) {
      res
        .status(503)
        .json({ message: "Configure the workspace login on the server." });
      return;
    }
    const now = Date.now();
    for (const [id, attempt] of failures)
      if (attempt.until <= now) failures.delete(id);
    const id = req.ip || "local";
    const attempt = failures.get(id);
    if (attempt && attempt.count >= 8) {
      res
        .set("Retry-After", String(Math.ceil((attempt.until - now) / 1000)))
        .status(429)
        .json({ message: "Too many attempts. Try again in 10 minutes." });
      return;
    }
    const body = req.body ?? {};
    if (
      !(
        typeof body.username === "string" &&
        typeof body.password === "string" &&
        equal(body.username.trim(), username) &&
        equal(body.password, password)
      )
    ) {
      failures.set(id, {
        count: (attempt?.count ?? 0) + 1,
        until: attempt?.until ?? now + 600_000,
      });
      res.status(401).json({ message: "Invalid username or password." });
      return;
    }
    failures.delete(id);
    if (hosted && !(await storageReady())) {
      res.status(503).json({ message: "Workspace storage is unavailable." });
      return;
    }
    startSession(res);
  });
  app.post("/api/auth/logout", (_req, res) =>
    res.clearCookie(cookieName, cookieOptions).json({ success: true }),
  );
  app.use("/api", (req, res, next) => {
    if (req.path === "/health" || authenticated(req)) return next();
    res
      .status(configured || demo ? 401 : 503)
      .json({
        message:
          configured || demo
            ? "Sign in to continue."
            : "Workspace login is unavailable.",
      });
  });
  app.get("/api/auth/check", (_req, res) => res.json({ valid: true }));
}
