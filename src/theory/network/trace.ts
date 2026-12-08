import { networkFrames } from "../../api/theory/contract";
export { networkRef } from "../../api/theory/contract";
export const host = "status.example.com";
export const address = "203.0.113.24";
export const path = "/releases";
export const url = "https://" + host + path;

export const scenarios = {
  cold: "Cold DNS",
  warm: "Valid cache hit",
  missing: "Name not found",
} as const;
export type Scenario = keyof typeof scenarios;
export const nodes = {
  browser: "Browser",
  os: "OS resolver",
  recursive: "Recursive resolver",
  root: "Root",
  tld: ".com TLD",
  authority: "Authoritative",
  server: "HTTPS server",
} as const;
export type NodeId = keyof typeof nodes;
type Message = readonly [
  from: NodeId,
  to: NodeId,
  label: string,
  kind: "out" | "reply" | "error",
];
type Frame = {
  id: string;
  title: string;
  cue: string;
  detail?: string;
  active: NodeId;
  messages: readonly Message[];
};
const frames = {
  url: {
    title: "Turn an address into a plan",
    cue: "The browser reads the scheme, host and path. HTTPS selects a secure connection and the default port 443.",
    detail:
      "The URL supplies the name and the resource. It contains no destination IP.",
    active: "browser",
    messages: [],
  },
  lookup: {
    title: "Look for a usable address",
    cue: "The browser’s DNS cache misses in this model. It asks the operating system, which checks its own cache.",
    detail:
      "Resolver arrangements vary. A browser can use its own resolver and can resolve a name before navigation.",
    active: "os",
    messages: [["browser", "os", "Look up " + host, "out"]],
  },
  cached: {
    title: "Use the unexpired DNS answer",
    cue:
      "The OS cache returns " +
      address +
      ". Nothing is sent to the recursive resolver on this path.",
    detail:
      "A DNS cache contains records with a lifetime. It does not contain the releases page.",
    active: "browser",
    messages: [["os", "browser", "Cached A · " + address, "reply"]],
  },
  recurse: {
    title: "Ask a resolver to find the answer",
    cue: "Both local caches missed. The OS stub asks a recursive resolver, which follows referrals on the caller’s behalf.",
    detail:
      "Think of asking a librarian to find a source. Each DNS referral identifies servers closer to the part of the namespace that owns the answer.",
    active: "recursive",
    messages: [["os", "recursive", "Recursive address query", "out"]],
  },
  root: {
    title: "Find who handles .com",
    cue: "The recursive resolver queries a root server. The reply is a referral toward .com.",
    detail:
      "The root directs this lookup toward a top-level domain. The browser never sends this query in the modeled path.",
    active: "root",
    messages: [
      ["recursive", "root", "Query roots on a cold resolver", "out"],
      ["root", "recursive", "Referral · .com", "reply"],
    ],
  },
  tld: {
    title: "Find who speaks for example.com",
    cue: "The .com server returns a referral to the authoritative servers for example.com.",
    active: "tld",
    messages: [
      ["recursive", "tld", "Query .com", "out"],
      ["tld", "recursive", "Referral · example.com", "reply"],
    ],
  },
  authority: {
    title: "Find the host’s IP",
    cue:
      "The authoritative server returns a synthetic IPv4 A record. Here the answer is " +
      address +
      ".",
    detail:
      "Real resolution can include aliases, IPv6, extra referrals or cached records.",
    active: "authority",
    messages: [
      ["recursive", "authority", "Query authoritative zone", "out"],
      ["authority", "recursive", "A · " + address, "reply"],
    ],
  },
  absent: {
    title: "The authority reports NXDOMAIN",
    cue: "In this fixture the authoritative server reports that the name does not exist.",
    detail:
      "NXDOMAIN differs from a timeout, a temporary server failure, or an existing name without the requested record type.",
    active: "authority",
    messages: [
      ["recursive", "authority", "Query authoritative zone", "out"],
      ["authority", "recursive", "NXDOMAIN", "error"],
    ],
  },
  deliver: {
    title: "Bring the IP back to the browser",
    cue: "The resolver returns the answer through the OS. Caches may remember it for later use.",
    active: "browser",
    messages: [
      ["recursive", "os", "Return address record", "reply"],
      ["os", "browser", address, "reply"],
    ],
  },
  failed: {
    title: "Stop at name resolution",
    cue: "The negative result reaches the browser. With no address, fallback or reusable connection, this navigation ends before TCP, TLS and HTTP.",
    detail:
      "Negative DNS answers may also be cached. Different resolver errors can have different retry or caching behavior.",
    active: "browser",
    messages: [
      ["recursive", "os", "Return NXDOMAIN", "error"],
      ["os", "browser", "Name resolution failed", "error"],
    ],
  },
  tcp: {
    title: "Open a reliable byte stream",
    cue: "The browser connects to the selected IP on port 443. The TCP handshake exchanges SYN, SYN-ACK and ACK.",
    detail:
      "TCP provides reliable, ordered delivery through mechanisms including sequence numbers and retransmission.",
    active: "server",
    messages: [
      ["browser", "server", "SYN", "out"],
      ["server", "browser", "SYN-ACK", "reply"],
      ["browser", "server", "ACK", "out"],
    ],
  },
  tls: {
    title: "Authenticate the site and protect the channel",
    cue: "The TLS handshake negotiates keys. The browser checks the server’s certificate chain and service identity for the hostname.",
    detail:
      "TLS protects confidentiality and integrity after setup. The messages shown group a full TLS 1.3 handshake into flights.",
    active: "server",
    messages: [
      ["browser", "server", "ClientHello", "out"],
      [
        "server",
        "browser",
        "ServerHello, authentication and Finished",
        "reply",
      ],
      ["browser", "server", "Client Finished", "out"],
    ],
  },
  http: {
    title: "Request the releases page",
    cue: "The browser sends an encrypted HTTP request for /releases. The server replies with a status, headers and an HTML body.",
    detail:
      "The two labels represent HTTP semantics inside TLS. An observer on the path does not see the illustrated plaintext body.",
    active: "server",
    messages: [
      ["browser", "server", "GET /releases", "out"],
      ["server", "browser", "200 OK · HTML", "reply"],
    ],
  },
  render: {
    title: "Turn the response into pixels",
    cue: "The browser parses HTML, builds its document model, resolves styles, lays out elements and paints. A real page may request more resources.",
    detail:
      "This small fixture uses inline styles. Rendering can overlap downloads and script work on real pages.",
    active: "browser",
    messages: [],
  },
} satisfies Record<string, Omit<Frame, "id">>;

const order = networkFrames satisfies Record<
  Scenario,
  readonly (keyof typeof frames)[]
>;

export function journey(
  scenario: Scenario,
): (Frame & { id: (typeof order)[Scenario][number] })[] {
  return order[scenario].map((id) => ({ id, ...frames[id] }));
}

export type Bookmark = {
  section: "opening" | "trace" | "recall";
  scenario: Scenario;
  step: number;
};
export const start: Bookmark = {
  section: "opening",
  scenario: "cold",
  step: 0,
};
export function recover(input: unknown): Bookmark {
  if (!input || typeof input !== "object") return start;
  const { section, scenario, step } = input as Partial<Bookmark>;
  if (
    (section !== "opening" && section !== "trace" && section !== "recall") ||
    !scenario ||
    !Object.hasOwn(scenarios, scenario) ||
    typeof step !== "number" ||
    !Number.isInteger(step) ||
    step < 0 ||
    step >= order[scenario].length
  )
    return start;
  return { section, scenario, step };
}
