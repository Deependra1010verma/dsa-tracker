import type { IncomingMessage, ServerResponse } from "node:http";
import { config } from "../src/api/config.js";

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  // Without Vercel's target metadata a Preview cannot be distinguished from Production.
  if (!process.env.VERCEL_TARGET_ENV && !process.env.VERCEL_ENV) {
    res.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ message: "Vercel deployment environment is unavailable." }));
    return;
  }
  // A cookie-less visitor cannot have a session. All cookies, even expired
  // ones, go through the ordinary verifier. Never initialize storage here.
  if (req.method === "GET" && req.url?.split("?")[0] === "/api/auth/status" && !req.headers.cookie) {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "private, no-store" });
    res.end(JSON.stringify({ isConfigured: config.configured, demo: config.demo,
      temporary: config.temporary, authenticated: false }));
    return;
  }
  const { default: app } = await import("../src/api/index.js");
  app(req, res);
}
