import {
  isDiagram,
  type Activity,
  type Feedback,
  type RecallAttempt,
} from "./visualRecall.js";

const protocols = ["DNS", "TCP", "TLS", "HTTP"];
const route = [
  "DNS supplies an address for the hostname.",
  "TCP opens a reliable, ordered byte stream to that address.",
  "TLS authenticates the service and establishes traffic protection over TCP.",
  "HTTP carries the request and response through the protected channel.",
];
const interview = [
  "I interpret the HTTPS URL and recover the host and path. On a cold lookup, a resolver obtains the host’s address. I open a TCP connection, then negotiate TLS and verify the server identity for the hostname. Inside that channel the browser sends the HTTP request and receives a status, headers and, here, HTML. It parses, lays out and paints the page.",
  "A cached DNS answer can shorten resolution. A usable existing connection can avoid fresh handshakes. HTTP/3 uses QUIC over UDP. This example assumes a new HTTPS-over-TCP connection and a fresh page fetch.",
];
const transfer = [
  "HTTP is the first layer reporting the refusal. A small upload and a larger one reach the same HTTPS gateway. A 413 Content Too Large response means a recipient refuses this request’s content size.",
  "Correlate the request ID across gateway and application logs. Check the allowed body size and which hop emitted 413 before changing an application limit. The evidence alone cannot identify that hop.",
];
const hints: Record<Activity, string> = {
  diagram:
    "Name resolution comes before connecting to the destination. Separate reliable delivery from channel security.",
  delayed:
    "Work from the hostname toward application data. Give transport and security separate slots.",
  interview:
    "Describe the input and output of each stage, then name a case where the path changes.",
  transfer:
    "Identify the layer that can return a numbered response to a particular request.",
};
export function visualFeedback(
  task: Activity,
  attempt?: RecallAttempt,
  replay?: string[],
): Feedback {
  if (!attempt) return {};
  const result: Feedback = {};
  if (attempt.hintAt) result.hint = hints[task];
  if (attempt.choicesAt) result.choices = ["HTTP", "TLS", "DNS", "TCP"];
  if (!attempt.exposedAt) return result;
  if (isDiagram(task)) result.sequence = protocols;
  result.reference = isDiagram(task)
    ? route
    : task === "transfer"
      ? transfer
      : interview;
  const answers = replay ?? (attempt.submittedAt ? attempt.answers : undefined);
  if (answers && task !== "interview") {
    const normalize = (s: string) => s.trim().toUpperCase();
    result.matches = isDiagram(task)
      ? protocols.map((p, i) => normalize(answers[i]) === p)
      : [
          [
            "HTTP",
            "HTTPS",
            "HTTP/1.1",
            "HTTP/2",
            "HYPERTEXT TRANSFER PROTOCOL",
          ].includes(normalize(answers[0])),
          normalize(answers[1]) === "NO",
        ];
  }
  return result;
}
