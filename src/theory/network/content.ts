import type { Scenario } from "./trace";

export function dnsPrediction(scenario: Scenario) {
  if (scenario === "warm")
    return {
      question: "What does a valid cached DNS answer save?",
      choices: [
        "A new DNS referral chain",
        "The TCP handshake",
        "Fetching the HTML",
      ],
      answer: "A new DNS referral chain",
      explanation:
        "The cached address saves the lookup outside the device. This trace still opens a new TCP connection, negotiates TLS and requests the page.",
    };
  if (scenario === "missing")
    return {
      question:
        "Can this navigation send HTTP when the lookup returns NXDOMAIN?",
      choices: [
        "Yes, HTTP can route on the URL alone",
        "No, this request has no destination address",
        "Yes, TCP can discover the address",
      ],
      answer: "No, this request has no destination address",
      explanation:
        "The name failure ends this trace before connection setup. The model assumes no cached address, fallback or existing connection.",
    };
  return {
    question: "Does the browser contact a root server for every new URL?",
    choices: [
      "Yes, the browser starts at the root",
      "The recursive resolver queries the root when needed",
      "The HTTPS server asks the root",
    ],
    answer: "The recursive resolver queries the root when needed",
    explanation:
      "The browser hands off name resolution. A recursive resolver follows referrals if needed. A valid address or delegation already in a cache can shorten that work.",
  };
}
export const protection = {
  question:
    "Which layer provides reliable transport, and which protects the traffic?",
  choices: [
    "TCP delivers reliably, TLS authenticates and protects",
    "TLS delivers reliably, HTTP encrypts",
    "DNS delivers reliably, TCP encrypts",
  ],
  answer: "TCP delivers reliably, TLS authenticates and protects",
  explanation:
    "TCP orders bytes and retransmits losses. TLS verifies server identity and protects application data. HTTP defines the request and response.",
};

export const recallQuestions = [
  {
    id: "order",
    prompt: "Reconstruct the cold path from Enter to pixels in one line.",
    answer:
      "Parse the URL → resolve the hostname → establish TCP → negotiate TLS → exchange HTTP → parse, lay out and paint the response.",
  },
  {
    id: "roles",
    prompt: "In one sentence each, distinguish DNS, TCP, TLS and HTTP.",
    answer:
      "DNS resolves names. TCP delivers an ordered byte stream. TLS authenticates and protects the connection. HTTP defines requests and responses.",
  },
  {
    id: "faster",
    prompt:
      "A repeat visit is faster. Name two distinct kinds of reused work and explain what each can skip.",
    answer:
      "A DNS cache can skip resolution work. A usable open connection can skip a new TCP and TLS setup. A fresh HTTP cached response may avoid an origin fetch.",
  },
  {
    id: "diagnose",
    prompt:
      "A new deployment resolves to the expected IP and connects on port 443. The server presents a trusted certificate for a different hostname. Where should you look next, and does the authenticated HTTPS request proceed?",
    answer:
      "Inspect certificate deployment, the expected service name and TLS virtual-host selection. A trusted issuer alone cannot establish the requested service identity. Normal certificate validation blocks the authenticated request.",
  },
  {
    id: "interview",
    prompt:
      "Give an interview-ready explanation in English in 60–90 seconds. Then name one case where your sequence would change.",
    answer:
      "Start with the URL and name resolution. Explain connection and identity, then application data and rendering. State the HTTPS-over-TCP assumption and give a concrete exception, such as HTTP/3 using QUIC or a reusable TLS connection.",
  },
] as const;
