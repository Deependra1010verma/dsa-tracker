import type { Request, Response } from "express";
import { gzip } from "node:zlib";
import { promisify } from "node:util";

const compress = promisify(gzip);

// These authenticated read models contain no credentials or reflected query text.
export async function privateJson(req: Request, res: Response, value: unknown) {
  const body = Buffer.from(JSON.stringify(value));
  res.set("Cache-Control", "private, no-store").type("json").vary("Accept-Encoding");
  const encoded = body.length >= 2048 && req.acceptsEncodings("gzip") === "gzip"
    ? await compress(body, { level: 4 })
    : body;
  if (res.destroyed) return;
  if (encoded !== body) res.set("Content-Encoding", "gzip");
  res.set("Content-Length", String(encoded.length)).end(encoded);
}
