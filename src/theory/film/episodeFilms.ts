import {
  heapFrames,
  jvmRef,
  networkRef,
  ticketRef,
  type Position,
} from "../../api/theory/contract";
import { bookingTrace } from "../episode";
import { graphAt, retainingPaths, sceneAt } from "../jvm/graph";
import { journey, nodes } from "../network/trace";
import type { Chapter } from "./WatchFilm";
import type { Diagram } from "./StoryDiagram";

export type IllustratedChapter = Chapter & { diagram: Diagram };
type EpisodeChapter = IllustratedChapter & { position: Position };
type EpisodeFilm = {
  chapters: readonly EpisodeChapter[];
  comparison?: Diagram;
  summary: readonly (readonly [question: string, answer: string])[];
  experiment: string;
};

const ticket = (
  [
    "start",
    "read-first",
    "read-second",
    "write-first",
    "write-second",
    "write-second",
  ] as const
).map((frame, i): EpisodeChapter => {
  const repaired = i === 5;
  const state = bookingTrace(repaired ? "repair" : "race", "A")[
    repaired ? 4 : i
  ];
  return {
    name: [
      "One seat left",
      "First read",
      "Second read",
      "First write",
      "Second write",
      "Conditional write",
    ][i],
    title: state.title,
    seconds: 9,
    en: state.caption,
    hinglish: state.hinglish,
    code: state.sql,
    position: {
      scene: i === 0 ? "departure" : repaired ? "repair" : "race",
      scenario: "A",
      frame,
    },
    diagram: {
      labels: [
        "Buyer A\n" + state.receipts.A,
        "Buyer B\n" + state.receipts.B,
        "Seat 14A\n" + (state.owner ? "Owner " + state.owner : "Open"),
      ],
      links:
        i === 0
          ? [
              [0, 2],
              [1, 2],
            ]
          : [[i === 1 || i === 3 ? 0 : 1, 2]],
      active: i === 0 ? 2 : i === 1 || i === 3 ? 0 : 1,
      result: repaired
        ? "The second UPDATE matches zero rows"
        : state.owner
          ? "Seat row belongs to " + state.owner
          : i === 0
            ? "Two buyers want one seat"
            : "Reading leaves the row open",
    },
  };
});

const network = journey("cold");
const networkText: Readonly<Record<string, readonly [string, string]>> = {
  url: [
    "A browser opens a status page. The URL tells it which host and path to request. First it needs an address.",
    "Browser status page kholta hai. URL host aur path batata hai. Pehle host ka address chahiye.",
  ],
  root: [
    "The recursive resolver follows a referral from the root toward dot com. The browser does not make this query.",
    "Recursive resolver root ki referral se dot com ki taraf jaata hai. Browser khud yeh query nahi bhejta.",
  ],
  authority: [
    "The authoritative server returns the address for the hostname. The resolver can now send an answer back.",
    "Authoritative server hostname ka address deta hai. Ab resolver jawaab wapas bhej sakta hai.",
  ],
  tcp: [
    "The browser can contact the HTTPS server. This example opens a fresh TCP connection.",
    "Address mil gaya. Is example mein browser HTTPS server se naya TCP connection kholta hai.",
  ],
  tls: [
    "TLS authenticates the server and establishes keys for protecting the HTTP exchange that follows.",
    "TLS server ki identity check karta hai aur HTTP exchange ko protect karne ke liye keys set karta hai.",
  ],
  http: [
    "The browser requests the releases page over the protected connection. The response supplies the page data.",
    "Browser protected connection par releases page maangta hai. Response se page ka data milta hai.",
  ],
  render: [
    "The browser renders the page. A DNS cache hit would skip referrals, while the page still needs its own fetch in this model.",
    "Browser page dikhata hai. DNS cache hit ho toh referrals bachti hain, par is model mein page ab bhi fetch hota hai.",
  ],
};
const click = network
  .filter((frame) => Object.hasOwn(networkText, frame.id))
  .map((frame): EpisodeChapter => {
    const message = frame.messages[0];
    const [en, hinglish] = networkText[frame.id];
    return {
      name: frame.id.toUpperCase(),
      title: frame.title,
      seconds: 9,
      en,
      hinglish,
      code: frame.id === "http" ? "GET /releases" : undefined,
      position: { scene: "trace", scenario: "cold", frame: frame.id },
      diagram: {
        labels:
          frame.id === "render"
            ? ["HTTPS server", "Browser", "Release status\nPage displayed"]
            : message
              ? [nodes[message[0]], nodes[message[1]]]
              : [
                  "Browser",
                  "URL\nstatus.example.com",
                  "Target path\n/releases",
                ],
        links:
          frame.id === "render"
            ? [
                [0, 1],
                [1, 2],
              ]
            : message
              ? [[0, 1]]
              : [
                  [0, 1],
                  [0, 2],
                ],
        active: 0,
        result:
          frame.id === "http"
            ? "Request the releases page"
            : message
              ? message[2]
              : frame.id === "render"
                ? "Render the response"
                : "Read the URL",
      },
    };
  });

const reachability = heapFrames.map((frame): EpisodeChapter => {
  const cue = sceneAt(frame, "pinned");
  const graph = graphAt(frame, "pinned");
  const live = retainingPaths(graph);
  const roots = (["request", "alias", "latest"] as const).filter(
    (root) => graph.roots[root],
  );
  const labels = [
    "Request locals\n" +
      (roots.filter((root) => root !== "latest").join(" + ") || "No live link"),
    graph.nodes.includes("job") ? "J1 · Export job" : "Awaiting export",
    roots.includes("latest")
      ? "Registry.latest\nPoints to J1"
      : "Registry.latest\nNo link",
    graph.nodes.includes("buffer") ? "B1 · Buffer" : "Buffer pending",
  ];
  const links: (readonly [number, number])[] = [];
  if (graph.roots.request || graph.roots.alias) links.push([0, 1]);
  if (graph.roots.latest) links.push([2, 1]);
  if (graph.edges.job?.includes("buffer")) links.push([1, 3]);
  if (graph.edges.buffer?.includes("job")) links.push([3, 1]);
  return {
    name: frame[0].toUpperCase() + frame.slice(1),
    title: cue.title,
    seconds: 10,
    en:
      frame === "release"
        ? "Clearing request removes one link. The local alias and the registry still lead to J1."
        : cue.caption,
    hinglish:
      frame === "release"
        ? "Request clear karo toh ek link hat jaata hai. Local alias aur registry ab bhi J1 tak pahunchte hain."
        : cue.hi,
    code: cue.code,
    position: { scene: "trace", scenario: "pinned", frame },
    diagram: {
      labels,
      links,
      active: frame === "return" ? 2 : live.buffer ? 3 : 1,
      result:
        frame === "evict"
          ? "The cycle has no outside root path"
          : live.buffer
            ? "A root still reaches B1 through J1"
            : "Follow the live references",
    },
  };
});

export const episodeFilms: Record<
  typeof ticketRef | typeof networkRef | typeof jvmRef,
  EpisodeFilm
> = {
  [ticketRef]: {
    chapters: ticket,
    experiment: "Try the other booking order",
    comparison: {
      labels: [
        "Blind update",
        "Conditional write",
        "Two confirmations",
        "One confirmation",
      ],
      links: [
        [0, 2],
        [1, 3],
      ],
      active: 3,
      result: "One write checks whether the seat is open",
    },
    summary: [
      [
        "Where did the race start?",
        "Both requests read the open seat before either write. The read gave neither request ownership.",
      ],
      [
        "What makes the repair work?",
        "The owner check and update are in the same statement. Confirm only when a row is returned and the write commits.",
      ],
      [
        "What can the model conclude?",
        "This is a statement-boundary simulation of one ordering. Actual lock and retry behavior depends on the database and transaction design.",
      ],
    ],
  },
  [networkRef]: {
    chapters: click,
    experiment: "Compare a cached and missing name",
    comparison: {
      labels: [
        "DNS\nFind address",
        "TCP + TLS\nConnect securely",
        "Render\nShow the page",
        "HTTP\nFetch resource",
      ],
      links: [
        [0, 1],
        [1, 3],
        [3, 2],
      ],
      result: "Each stage answers a different question",
    },
    summary: [
      [
        "DNS",
        "Find the server address. A cached address can avoid the referral path.",
      ],
      [
        "TCP and TLS",
        "Open a connection and authenticate the server while establishing keys for protected traffic. This trace models HTTPS over TCP.",
      ],
      [
        "HTTP and rendering",
        "Request a resource and render the response. DNS success alone does not establish that the page works.",
      ],
    ],
  },
  [jvmRef]: {
    chapters: reachability,
    experiment: "Try the export without a registry",
    summary: [
      [
        "Aliases",
        "Two references can point to the same object. Clearing one reference leaves the other path intact.",
      ],
      [
        "Retained export",
        "A live registry can reach the job after the method returns. The job in turn reaches its buffer.",
      ],
      [
        "Unreachable cycle",
        "Internal references do not make a cycle reachable from a root. Reclamation timing is outside this trace.",
      ],
    ],
  },
};
