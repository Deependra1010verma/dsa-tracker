// Author-only, noninteractive synthetic relying party and disposable OP.
// No user credentials, external issuer, application secrets or real accounts.
import assert from "node:assert/strict";
import { randomBytes, createHash } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import Provider from "oidc-provider";
import { request } from "playwright-core";
import { generateKeyPair, exportJWK, createRemoteJWKSet, jwtVerify } from "jose";

const random = () => randomBytes(32).toString("base64url");
const secret = random(),
  session = random(),
  nonce = random(),
  state = random(),
  verifier = random();
let handler = (req, res) => res.writeHead(503).end();
const server = createServer((req, res) => handler(req, res));
server.listen(0, "127.0.0.1");
await once(server, "listening");
const issuer = "http://127.0.0.1:" + server.address().port;
const client = await request.newContext({
  extraHTTPHeaders: { "x-fixture": session },
  maxRedirects: 0,
});
try {
  const redirect_uri = issuer + "/return",
    client_id = "receipts";
  const jwk = await exportJWK((await generateKeyPair("RS256", { extractable: true })).privateKey);
  const op = new Provider(issuer, {
    jwks: { keys: [{ ...jwk, use: "sig", alg: "RS256", kid: "test" }] },
    cookies: { keys: [random()] },
    clients: [
      {
        client_id,
        client_secret: secret,
        redirect_uris: [redirect_uri],
        response_types: ["code"],
        grant_types: ["authorization_code"],
      },
    ],
    claims: { openid: ["sub"], profile: ["role", "tenant"] },
    features: {
      devInteractions: { enabled: false },
      rpInitiatedLogout: {
        enabled: true,
        logoutSource: async (ctx, form) => {
          ctx.body = form;
        },
        postLogoutSuccessSource: async (ctx) => {
          ctx.body = "Done";
        },
      },
    },
    interactions: { url: (_, i) => "/fixture/" + i.uid },
    findAccount: async (_, id) => ({
      accountId: id,
      claims: async () => ({ sub: id, role: "reader", tenant: "team-a" }),
    }),
  });
  const serve = op.callback();
  handler = async (req, res) => {
    if (!req.url.startsWith("/fixture/")) return serve(req, res);
    if (req.headers["x-fixture"] !== session) return res.writeHead(403).end();
    try {
      const i = await op.interactionDetails(req, res);
      if (i.prompt.name === "login")
        return await op.interactionFinished(
          req,
          res,
          { login: { accountId: "buyer" } },
          { mergeWithLastSubmission: false },
        );
      assert.equal(i.prompt.name, "consent");
      const grant = new op.Grant({ accountId: i.session.accountId, clientId: client_id });
      grant.addOIDCScope("openid profile");
      await op.interactionFinished(
        req,
        res,
        { consent: { grantId: await grant.save() } },
        { mergeWithLastSubmission: true },
      );
    } catch {
      res.writeHead(500).end();
    }
  };
  const meta = await (await client.get(issuer + "/.well-known/openid-configuration")).json();
  assert.equal(meta.issuer, issuer);
  const auth = {
    client_id,
    response_type: "code",
    scope: "openid profile",
    redirect_uri,
    state,
    nonce,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  };
  async function authorize(prompt) {
    let url =
      meta.authorization_endpoint + "?" + new URLSearchParams(prompt ? { ...auth, prompt } : auth);
    for (let n = 0; n < 10; n++) {
      assert.equal(new URL(url).origin, issuer);
      if (url.startsWith(redirect_uri + "?")) return new URL(url).searchParams;
      const r = await client.get(url, { maxRedirects: 0 });
      assert.ok(r.headers().location, "Expected local OIDC redirect, got " + r.status());
      url = new URL(r.headers().location, issuer).href;
    }
    throw Error("Authorization redirect loop");
  }
  const callback = await authorize();
  assert.equal(callback.get("state"), state);
  assert.ok(callback.get("code"));
  const result = await client.post(meta.token_endpoint, {
    form: {
      code: callback.get("code"),
      grant_type: "authorization_code",
      redirect_uri,
      code_verifier: verifier,
    },
    headers: { Authorization: "Basic " + Buffer.from(client_id + ":" + secret).toString("base64") },
  });
  assert.equal(result.status(), 200);
  const tokens = await result.json();
  const keys = createRemoteJWKSet(new URL(meta.jwks_uri));
  const settings = { issuer, audience: client_id, algorithms: ["RS256"] };
  const { payload } = await jwtVerify(tokens.id_token, keys, settings);
  assert.equal(payload.nonce, nonce);
  assert.equal(payload.sub, "buyer");
  await assert.rejects(
    jwtVerify(tokens.id_token, keys, {
      ...settings,
      currentDate: new Date((payload.exp + 1) * 1000),
    }),
    { code: "ERR_JWT_EXPIRED" },
  );
  const claims = await (
    await client.get(meta.userinfo_endpoint, {
      headers: { Authorization: "Bearer " + tokens.access_token },
    })
  ).json();
  assert.equal(claims.sub, payload.sub);
  const canRead = (owner, verb) =>
    claims.role === "reader" && claims.tenant === owner && verb === "GET";
  assert.ok(canRead("team-a", "GET"));
  assert.ok(!canRead("team-b", "GET"));
  assert.ok(!canRead("team-a", "POST"));
  assert.ok((await authorize("none")).get("code"));
  const page = await (
    await client.get(meta.end_session_endpoint, { params: { id_token_hint: tokens.id_token } })
  ).text();
  const target = new URL(/action="([^"]+)"/.exec(page)[1], issuer);
  assert.equal(target.origin, issuer);
  const xsrf = /name="xsrf" value="([^"]+)"/.exec(page)[1];
  await client.post(target.href, { form: { xsrf, logout: "yes" } });
  assert.equal((await authorize("none")).get("error"), "login_required");
  console.log(
    "Local OIDC discovery, code + PKCE, nonce, JWT expiry, userinfo, tenant policy, session and logout passed",
  );
} finally {
  await client.dispose();
  server.closeAllConnections();
  server.close();
}
