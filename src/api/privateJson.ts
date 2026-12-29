import type { Request, Response } from "express";
import { gzip } from "node:zlib";
import { promisify } from "node:util";

const compress = promisify(gzip);

// These authenticated read models contain no credentials or reflected query text.
export async function privateJson(req: Request, res: Response, value: unknown) {
  const started = performance.now();
  const body = Buffer.from(JSON.stringify(value));
  res.append("Server-Timing", "json;dur=" + (performance.now()-started).toFixed(1));
  res.set("Cache-Control", "private, no-store").type("json").vary("Accept-Encoding");
  const encoded = body.length >= 2048 && req.acceptsEncodings("gzip") === "gzip"
    ? await compress(body, { level: 4 })
    : body;
  if (res.destroyed) return;
  if (encoded !== body) res.set("Content-Encoding", "gzip");
  res.set("Content-Length", String(encoded.length)).end(encoded);
}

// Mounted after authentication. Only immutable public question titles, routes
// and filters belong here. Never retain a learner projection in this closure.
export function staticCatalog(build: () => unknown) {
  let raw: Buffer | undefined;
  let compressed: Promise<Buffer> | undefined;
  return async (req: Request, res: Response) => {
    raw ??= Buffer.from(JSON.stringify(build()));
    res.set("Cache-Control", "private, no-store").type("json").vary("Accept-Encoding");
    if (req.acceptsEncodings("gzip") !== "gzip") { res.send(raw); return; }
    compressed ??= compress(raw, {level: 5}).catch(error => {
      compressed = undefined;
      throw error;
    });
    const bytes = await compressed;
    res.set("Content-Encoding", "gzip").send(bytes);
  };
}
