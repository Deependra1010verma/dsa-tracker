// Wire contract shared by worked examples and staged, private cases.
// All times share one synthetic UTC clock. Event IDs are stable within an edition and stage.
export type EventRow = [
  ms: number,
  severity: "INFO" | "WARN" | "ERROR",
  request: string,
  service: string,
  message: string,
];
export type Source = { file: string; first: number; lines: string[] };
export type Chain = {
  request: string;
  causes: {
    exception: string;
    frames: [file: string, line: number, method: string][];
  }[];
};
export type Domain =
  | "API"
  | "SQL"
  | "Network"
  | "Production"
  | "Concurrency"
  | "Performance"
  | "Code review"
  | "Workplace";
export type Dossier = {
  domain: Domain;
  origin: string;
  focus: string;
  provenance?: string;
  coverage: string;
  events: EventRow[];
  files: Source[];
  chain?: Chain;
};
export type AssessmentBoard = Dossier & { claims: [string, string, string] };
export const eventId = (i: number) => "E" + String(i + 1).padStart(2, "0");
