import { randomUUID } from "node:crypto";
import { localAdmission } from "../execution/admission.js";
import type { Job } from "../execution/contract.js";
import { execute, type Frame } from "./provider.js";

type Live = {
  scope: string;
  token: string;
  stop: AbortController;
  deliver?: (frame: Frame) => void;
  write?: (data: object) => void;
  timer?: NodeJS.Timeout;
};
let live: Live | undefined;
const expired: Frame = {
  status: "cancelled",
  stderr: "Preview ended. Restart to load the saved files on fresh data.",
};
function close(s: Live) {
  clearTimeout(s.timer);
  if (live === s) live = undefined;
  s.stop.abort();
  s.deliver?.(expired);
  s.deliver = undefined;
}
export function release(scope: string, token: unknown) {
  if (live?.scope === scope && live.token === token) close(live);
}

// A preview holds an admission lease between frames. Yield to any queued job.
export function preview(
  scope: string,
  job: Job,
  image: string,
  width: number,
  actions: unknown[],
  token: string | undefined,
  signal: AbortSignal,
): Promise<Frame> {
  const start = Date.now();
  if (
    token &&
    (!live || live.scope !== scope || live.token !== token || !live.write || live.deliver)
  )
    return Promise.resolve(expired);
  if (!token && live) close(live);
  const s: Live = live ?? { scope, token: randomUUID(), stop: new AbortController() };
  live = s;
  clearTimeout(s.timer);
  return new Promise((resolve) => {
    const abort = () => close(s);
    if (signal.aborted) {
      abort();
      resolve(expired);
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    s.deliver = (frame) => {
      signal.removeEventListener("abort", abort);
      resolve({ ...frame, ms: Date.now() - start });
    };
    if (token) {
      s.timer = setTimeout(abort, 4500);
      s.write!({ files: job.source.files, actions, width });
      return;
    }
    const onFrame = (frame: Frame, write: (data: object) => void) => {
      if (s !== live || !s.deliver) return;
      clearTimeout(s.timer);
      s.write = write;
      s.deliver({ ...frame, session: s.token });
      s.deliver = undefined;
      s.timer = setTimeout(abort, 12000);
      localAdmission.yieldForWork(s.stop.signal, abort);
    };
    void localAdmission
      .run(
        "browser",
        s.stop.signal,
        () => execute(job, image, s.stop.signal, { actions, width, onFrame }),
        expired,
      )
      .catch(() => expired)
      .then((frame) => {
        s.deliver?.(frame.status === "cancelled" ? expired : frame);
        s.deliver = undefined;
        close(s);
      });
  });
}
