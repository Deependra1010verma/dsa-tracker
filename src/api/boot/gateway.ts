import { createHmac } from "node:crypto";
import type { Probe } from "./scenario.js";
import { checkoutSeeds, security } from "./catalog.js";
import { spawn } from "node:child_process";
import { safeRequest, type RequestSpec } from "./catalog.js";
export class ServiceFailure extends Error {}
export type Reply = {
  status: number;
  headers: Record<string, string>;
  body: unknown;
  ms: number;
  readyMs: number;
};
export function send(
  name: string,
  r: RequestSpec,
  signal: AbortSignal,
  ready = false,
  seed = "",
  context: { cookie?: string; csrf?: string; key?: string } = {},
  step?: Probe,
): Promise<Reply> {
  if (!safeRequest(r) || !/^career-pg-[0-9a-f-]{36}$/.test(name))
    throw Error("Invalid local request");
  const start = Date.now();
  const lines = [
    r.method + " " + r.path + " HTTP/1.0",
    "Host: 127.0.0.1:8080",
    "Connection: close",
    "Accept: application/json",
    "Content-Type: application/json",
    "Content-Length: " + Buffer.byteLength(r.body),
  ];
  if (r.method === "OPTIONS") lines.push("Access-Control-Request-Method: GET");
  if (step?.origin) lines.push("Origin: https://" + step.origin + ".example");
  if (step?.session && context.cookie) {
    lines.push("Cookie: " + context.cookie);
    if (step.session === "csrf" || step.session === "logout")
      if (context.csrf) lines.push("X-CSRF-TOKEN: " + context.csrf);
  } else if (r.owner && ["jwt", "handoff", ...checkoutSeeds].includes(seed) && context.key) {
    const encode = (x: object) => Buffer.from(JSON.stringify(x)).toString("base64url");
    const token =
      encode({ alg: "HS256" }) +
      "." +
      encode({
        sub: r.owner,
        iss: "course",
        exp: Math.floor(Date.now() / 1000) + (step?.expired ? -300 : 300),
      });
    lines.push(
      "Authorization: Bearer " +
        token +
        "." +
        createHmac("sha256", context.key).update(token).digest("base64url"),
    );
  } else if (r.owner && security.includes(seed)) {
    lines.push("Authorization: Basic " + Buffer.from(r.owner + ":practice").toString("base64"));
  } else if (r.owner)
    lines.push("X-Owner: " + r.owner, "Authorization: Bearer practice-" + r.owner);
  if (r.match) lines.push("If-Match: " + r.match);
  return new Promise((resolve, reject) => {
    const wait = ready ? 230 : 1;
    const bridge =
      "for i in {1.." +
      wait +
      "};do if { exec 3<>/dev/tcp/127.0.0.1/8080; } 2>/dev/null; then echo ready >&2;cat >&3;exec cat <&3;fi;sleep .06;done;exit 1";
    const child = spawn("docker", ["exec", "-i", name, "bash", "-c", bridge], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let connected = start;
    child.stderr.once("data", () => {
      connected = Date.now();
    });
    const kill = () => child.kill("SIGKILL");
    const timer = setTimeout(kill, ready ? 17500 : 3500);
    signal.addEventListener("abort", kill, { once: true });
    if (signal.aborted) kill();
    let size = 0;
    const parts: Buffer[] = [];
    child.stdin.on("error", () => {});
    child.stdin.end(lines.join("\r\n") + "\r\n\r\n" + r.body);
    child.stdout.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 24000) kill();
      else parts.push(chunk);
    });
    child.on("error", reject);
    child.once("close", (code) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", kill);
      const raw = Buffer.concat(parts).toString(),
        end = raw.indexOf("\r\n\r\n");
      const status = Number(/^HTTP\/1\.[01] (\d{3}) /.exec(raw)?.[1]);
      if (code !== 0 || end < 0 || !status || size > 24000)
        return reject(new ServiceFailure("Service unavailable or response too large"));
      const headers: Record<string, string> = {};
      for (const line of raw.slice(0, end).split("\r\n")) {
        const cookie = /^set-cookie:\s*(JSESSIONID=[a-zA-Z0-9.-]{1,128});/i.exec(line);
        if (cookie) context.cookie = cookie[1];
        const token = /^x-csrf-token:\s*([a-zA-Z0-9_=-]{1,256})$/i.exec(line);
        if (token) context.csrf = token[1];
        const m =
          /^(access-control-allow-origin|content-type|location|etag|x-region|x-provider|x-trace):\s*(.*)$/i.exec(
            line,
          );
        if (m) headers[m[1].toLowerCase()] = m[2].slice(0, 180);
      }
      const text = raw.slice(end + 4);
      let body: unknown = text || null;
      try {
        body = JSON.parse(text);
      } catch {
        /* inspect non-JSON failures as text */
      }
      resolve({ status, headers, body, ms: Date.now() - connected, readyMs: connected - start });
    });
  });
}
