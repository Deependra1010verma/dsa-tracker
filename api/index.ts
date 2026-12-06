import type { IncomingMessage, ServerResponse } from "node:http";
import app from "../src/api/index.js";

export default function handler(req: IncomingMessage, res: ServerResponse) {
  // Without Vercel's target metadata a Preview cannot be distinguished from Production.
  if (!process.env.VERCEL_TARGET_ENV && !process.env.VERCEL_ENV) {
    res.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ message: "Vercel deployment environment is unavailable." }));
    return;
  }
  app(req, res);
}
