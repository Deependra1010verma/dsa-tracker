export type Case = { t: number; r: string; n: number; setup: string; want: string; post: string };
export type Lab = {
  key: string;
  rule: string;
  body: string;
  fault: string;
  cases: Case[];
  helpers?: string;
  hint?: string;
  why?: string;
  types?: Record<string, string>;
  ddl?: string;
  diagram?: string;
  reads?: [number, number];
  writes?: string;
  rollback?: boolean;
  checkLeases?: boolean;
};
export function scenario(setup: string, want: string, post = "", t = 1, r = "A", n = 100): Case {
  return { t, r, n, setup, want, post };
}
