import type { RequestSpec } from "./catalog.js";
export type Probe = {
  request: RequestSpec;
  status: number;
  body: unknown;
  headers?: Record<string, string>;
  post?: string;
  max?: number;
  rollback?: boolean;
  minWrites?: number;
  affectedWrites?: number;
  cache?: string | null;
  broker?: string;
  offset?: number;
  parallel?: number;
  session?: "login" | "reuse" | "csrf" | "logout";
  origin?: "desk" | "other";
  expired?: boolean;
};
export type Lab = {
  seed: string;
  flow?: string;
  change?: string;
  rule: string;
  solution: string;
  broken: string;
  starter?: string;
  repository?: string;
  wrongRepo?: string;
  steps: (hidden: boolean) => Probe[];
  hint: string;
  defense: string;
};
export function probe(
  method: string,
  path: string,
  input: unknown,
  status: number,
  body: unknown,
  options: Partial<Omit<Probe, "request" | "status" | "body">> & {
    owner?: string;
    match?: string;
  } = {},
): Probe {
  const { owner = "team-a", match = "", ...rest } = options;
  return {
    request: {
      method,
      path: "/api" + path,
      owner,
      match,
      body: typeof input === "string" ? input : input ? JSON.stringify(input) : "",
    },
    status,
    body,
    ...rest,
  };
}
export const seed = (hidden: boolean) =>
  "insert into entries values('A','team-a'," +
  (hidden ? 70 : 30) +
  ",0,true),('B','team-a',50,1,true),('C','team-b',90,0,true),('D','team-a',100,0,false);";
