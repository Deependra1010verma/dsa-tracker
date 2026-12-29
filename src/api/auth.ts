import { Schema, model } from "mongoose";
import crypto from "node:crypto";
import type { Express, Request, Response } from "express";

import { json } from "express";
import { connectDb } from "./db.js";
import { recoveryScopeHeader } from "./legacyProgress.js";
import { config } from "./config.js";
import { logStorageFailure } from "./storageDiagnostics.js";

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

export const draftScope = crypto.createHash("sha256").update(JSON.stringify([deployment, demo ? "demo" : "private", username, config.mongoUri.replace(/.*@/, "").split("?")[0]])).digest("hex");

function signature(payload: string) {
  return crypto.createHmac("sha256", key).update(payload).digest("base64url");
}

function equal(a: string, b: string) {
  const digest = (value: string) =>
    crypto.createHash("sha256").update(value).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
}

// Active sessions are operational credentials. They never enter study backups.
const LoginSession = model("WorkspaceLoginSession", new Schema(
  { _id: String, expiresAt: { type: Date, required: true, expires: 0 } },
  { versionKey: false },
));
const localSessions = new Map<string, number>();
const tokenId = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

function signedToken(req: Request) {
  if (!configured && !demo) return;
  const cookie = req.headers.cookie?.split(/;\s*/).find(part => part.startsWith(cookieName + "="));
  const token = cookie?.slice(cookieName.length + 1);
  const parts = token?.split(".");
  if (!parts || parts.length !== 3) return;
  const [expires, nonce, mac] = parts;
  const remaining = Number(expires) - Date.now();
  if (remaining > 0 && remaining <= lifetime && equal(signature(expires + "." + nonce), mac))
    return token;
}

async function startSession(res: Response) {
  const expires = Date.now() + lifetime;
  const payload = expires + "." + crypto.randomBytes(18).toString("base64url");
  const token = payload + "." + signature(payload);
  const id = tokenId(token);
  if (temporary) {
    for (const [key, end] of localSessions) if (end <= Date.now()) localSessions.delete(key);
    localSessions.set(id, expires);
  } else {
    await new LoginSession({ _id: id, expiresAt: new Date(expires) }).save({ w: "majority" });
  }
  res
    .cookie(cookieName, token, {
      ...cookieOptions,
      maxAge: lifetime,
    })
    .json({ success: true, draftScope });
}

// One owner per database. This operational counter is independent of the
// worker, submitted username and forwarding headers. Never export it.
const LoginWindow = model("WorkspaceLoginWindow", new Schema(
  { _id: String, count: Number, until: { type: Date, expires: 0 } },
  { versionKey: false },
));
const maxFailures = 8;
const windowMs = 600_000;
async function sharedRetryAfter(valid: boolean, now: number) {
  // Connect without seeding or reconciling study data on a failed login.
  await connectDb(config.mongoUri);
  const active = { $gt: ["$until", new Date(now)] };
  const blocked = { $and: [active, { $gte: ["$count", maxFailures] }] };
  // The pre-image decides admission in the same atomic operation as the
  // increment. Blocked traffic cannot extend the lock or reset the counter.
  const windows = LoginWindow.db.db!.collection<{_id: string; count: number; until: Date}>(LoginWindow.collection.name);
  const previous = await windows.findOneAndUpdate(
    { _id: "owner" },
    [{ $set: {
      count: { $cond: [blocked, "$count", valid ? 0 :
        { $add: [1, { $cond: [active, "$count", 0] }] }] },
      until: { $cond: [blocked, "$until", valid ? new Date(now) :
        { $cond: [active, "$until", new Date(now + windowMs)] }] },
    }}],
    { upsert: true, returnDocument: "before", includeResultMetadata: false, writeConcern: { w: "majority" } },
  );
  return previous && previous.count >= maxFailures
    ? Math.max(0, previous.until.getTime() - now) : 0;
}

export function registerAuth(app: Express) {
  async function authenticated(req: Request, res: Response) {
    const token = signedToken(req);
    if (!token) return false;
    const id = tokenId(token);
    if (temporary) return localSessions.has(id);
    const start = performance.now();
    await connectDb(config.mongoUri);
    const connected = performance.now();
    res.append("Server-Timing", "connect;dur=" + (connected-start).toFixed(1));
    try {
      const valid = Boolean(await LoginSession.exists({ _id: id, expiresAt: { $gt: new Date() } }));
      res.append("Server-Timing", "session;dur=" + (performance.now()-connected).toFixed(1));
      return valid;
    } catch (error) {
      logStorageFailure("session-read", error);
      throw Object.assign(new Error("Session storage unavailable"), { name: "MongoNetworkError" });
    }
  }
  const failures = new Map<string, { count: number; until: number }>();
  app.use("/api", (req, res, next) => {
    const origin = req.get("origin");
    if (origin && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      let sameHost = false;
      try {
        const url = new URL(origin);
        const protocol = hosted || req.secure ? "https:" : "http:";
        sameHost = url.origin === origin && url.host === req.get("host") && url.protocol === protocol;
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
  app.get("/api/auth/status", async (req, res) => {
    const valid = await authenticated(req, res);
    res.json({
      isConfigured: configured,
      demo,
      temporary,
      authenticated: valid,
      draftScope: valid ? draftScope : undefined,
    });
  });
  app.post("/api/auth/demo", async (_req, res) => {
    if (!demo) {
      res.status(404).json({ message: "Demo login is unavailable." });
      return;
    }
    await startSession(res);
  });
  app.post("/api/auth/login", json({ limit: "16kb" }), async (req, res) => {
    if (!configured) {
      res
        .status(503)
        .json({ message: "Configure the workspace login on the server." });
      return;
    }
    const now = Date.now();
    const body = req.body ?? {};
    const userMatches = typeof body.username === "string" && equal(body.username.trim(), username);
    const passwordMatches = typeof body.password === "string" && equal(body.password, password);
    const valid = userMatches && passwordMatches;
    let retry = 0;
    if (hosted && config.mongoUri) {
      try {
        retry = await sharedRetryAfter(valid, now);
      } catch (error) {
        logStorageFailure("login-throttle", error);
        res.status(503).json({ message: "Workspace storage is unavailable." });
        return;
      }
    } else {
      for (const [id, attempt] of failures)
        if (attempt.until <= now) failures.delete(id);
      const id = req.ip || "local";
      const attempt = failures.get(id);
      if (attempt && attempt.count >= maxFailures) retry = attempt.until - now;
      else if (valid) failures.delete(id);
      else failures.set(id, {
        count: (attempt?.count ?? 0) + 1,
        until: attempt?.until ?? now + windowMs,
      });
    }
    if (retry > 0) {
      res.set("Retry-After", String(Math.ceil(retry / 1000))).status(429)
        .json({ message: "Too many attempts. Try again in " + Math.ceil(retry / 60000) + " min." });
      return;
    }
    if (!valid) {
      res.status(401).json({ message: "Invalid username or password." });
      return;
    }
    // Session operations depend on Mongo, while curriculum initialization
    // remains guarded by the storage middleware on workspace routes.
    try {
      if (!temporary) await connectDb(config.mongoUri);
      await startSession(res);
    } catch (error) {
      logStorageFailure("session-create", error);
      res.status(503).json({ message: "Workspace storage is unavailable." });
    }
  });
  app.post("/api/auth/logout", async (req, res) => {
    const token = signedToken(req);
    if (token) {
      const id = tokenId(token);
      if (temporary) localSessions.delete(id);
      else {
        try {
          await connectDb(config.mongoUri);
          await LoginSession.deleteOne({ _id: id }, { writeConcern: { w: "majority" } });
        } catch (error) {
          logStorageFailure("session-revoke", error);
          res.status(503).json({ message: "Cannot confirm sign-out. Retry when storage is available." });
          return;
        }
      }
    }
    res.clearCookie(cookieName, cookieOptions).json({ success: true });
  });
  app.use("/api", async (req, res, next) => {
    if (req.path === "/health") return next();
    if (await authenticated(req, res)) {
      const requestedScope = req.get(recoveryScopeHeader);
      if (requestedScope !== undefined && (demo || !equal(requestedScope, draftScope))) {
        res.status(403).json({ message: "Sign in to the workspace that owns this device recovery." });
        return;
      }
      return next();
    }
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
