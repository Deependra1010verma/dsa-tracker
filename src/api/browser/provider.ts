import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { limits } from "../execution/sandbox.js";
import {
  gradingEdition,
  labels,
  validSource,
  type Job,
  type Result,
} from "../execution/contract.js";
import { deliveryPaths, connected, isBrowser } from "./catalog.js";
const docker = promisify(execFile);
const unavailable: Result = { status: "infrastructure" };
export type Frame = Result & {
  frame?: string;
  session?: string;
  tree?: string;
};
export type Bridge = (
  method: string,
  path: string,
) => Promise<{ status: number; body: unknown }>;
export function validActions(list: unknown) {
  return (
    Array.isArray(list) &&
    list.length <= 16 &&
    list.every(
      (a) =>
        a &&
        typeof a === "object" &&
        Object.keys(a).length === 1 &&
        ((Array.isArray(a.click) &&
          a.click.length === 2 &&
          a.click.every(
            (n: number) => Number.isInteger(n) && n >= 0 && n <= 1200,
          )) ||
          [
            "Tab",
            "Shift+Tab",
            "Enter",
            "ArrowDown",
            "ArrowUp",
            "ArrowLeft",
            "ArrowRight",
            "Escape",
            "Backspace",
            "Space",
          ].includes(a.key) ||
          (typeof a.text === "string" && a.text.length <= 100) ||
          [300, -300].includes(a.scroll)),
    )
  );
}
let deliveryImage = "";
let stableSortImage = "";
export function supportsBrowserContract(id: string, image: string) {
  return id !== "ui-architecture" || (!!image && image === stableSortImage);
}
export function supportsDelivery(image: string) {
  return !!image && image === deliveryImage;
}
let cached = "",
  expires = 0;
export async function available(enabled: boolean) {
  const image = process.env.CAREER_BROWSER_IMAGE ?? "";
  if (
    !enabled ||
    !/^sha256:[a-f0-9]{64}$/.test(image) ||
    !/^[a-f0-9]{64}$/i.test(process.env.CAREER_RECEIPT_KEY ?? "")
  )
    return "";
  if (cached === image && Date.now() < expires) return cached;
  try {
    const { stdout } = await docker(
      "docker",
      [
        "image",
        "inspect",
        "--format",
        '{{index .Config.Labels "careeros.browser"}} {{index .Config.Labels "careeros.delivery"}} {{index .Config.Labels "careeros.stable-sort"}}',
        image,
      ],
      { timeout: 3000 },
    );
    const [edition, delivery, stableSort] = stdout.trim().split(" ");
    if (edition !== "2") return "";
    deliveryImage = delivery === "1" ? image : "";
    stableSortImage = stableSort === "1" ? image : "";
    expires = Date.now() + 15000;
    return (cached = image);
  } catch {
    return "";
  }
}
export async function execute(
  job: Job,
  image: string,
  signal: AbortSignal,
  preview?: {
    actions: unknown;
    width: number;
    onFrame?: (frame: Frame, write: (data: object) => void) => void;
  },
): Promise<Frame> {
  const start = Date.now();
  if (signal.aborted) return { status: "cancelled" };
  if (
    job.runtime !== "browser" ||
    job.edition !== gradingEdition(job.id) ||
    !isBrowser(job.id) ||
    !validSource(job.source, true) ||
    (Object.keys(job.source.files).some((f) => deliveryPaths.includes(f)) &&
      (!connected(job.id) ||
        !deliveryPaths.every((f) => Object.hasOwn(job.source.files, f)))) ||
    !image ||
    (await available(true)) !== image ||
    (job.mode === "submit" && !supportsBrowserContract(job.id,image)) ||
    (["ui-intake", "ui-routing"].includes(job.id) && !supportsDelivery(image))
  )
    return unavailable;
  async function run(dataset?: boolean, bridge?: Bridge): Promise<Frame> {
    const name = "career-browser-" + randomUUID();
    const args = limits.map((x) =>
      x
        .replace("320m", "640m")
        .replace("32m", "96m")
        .replace("limit=64", "limit=128")
        .replace("128:128", "512:512"),
    );
    if (signal.aborted) return { status: "cancelled" };
    const child = spawn("docker", ["run", ...args, "--name", name, image], {
      stdio: ["pipe", "pipe", "ignore"],
    });
    const closed = once(child, "close")
      .then(([n]) => n)
      .catch(() => 125);
    const kill = () => {
      child.kill("SIGKILL");
    };
    signal.addEventListener("abort", kill, { once: true });
    const timer = setTimeout(kill, 27000);
    try {
      child.stdin.on("error", () => {});
      child.stdin.write(
        JSON.stringify({
          files: Object.fromEntries(
            Object.entries(job.source.files).filter(
              ([f]) =>
                !deliveryPaths.includes(f) &&
                !(job.source.files["Api.java"] && f === "Checks.json"),
            ),
          ),
          mode: job.mode,
          id: job.id,
          dataset,
          ...preview,
          live: !!preview?.onFrame,
        }) + "\n",
      );
      let total = 0,
        requests = 0;
      child.stdout.on("data", (chunk) => {
        if ((total += chunk.length) > 450000) kill();
      });
      let final: Frame | undefined;
      for await (const line of createInterface({ input: child.stdout })) {
        const row = JSON.parse(line);
        if (
          bridge &&
          typeof row.request === "string" &&
          ++requests <= 18 &&
          !final
        ) {
          if (process.env.NODE_ENV === "test")
            (await import("node:diagnostics_channel"))
              .channel("careeros.test.exercise")
              .publish({ name, phase: "interaction" });
          child.stdin.write(
            JSON.stringify(await bridge(row.method, row.request)) + "\n",
          );
          continue;
        }
        if (final || !Object.hasOwn(labels, row.status)) throw Error();
        final = { status: row.status };
        for (const k of ["stdout", "stderr", "trace", "group"] as const)
          if (typeof row[k] === "string")
            final[k] = row[k].slice(0, k === "group" ? 79 : 4096);
        if (
          preview &&
          typeof row.frame === "string" &&
          /^\/9j\/[A-Za-z0-9+/=]+$/.test(row.frame)
        )
          final.frame = row.frame;
        if (preview && typeof row.tree === "string")
          final.tree = row.tree.slice(0, 3500);
        if (preview?.onFrame && final.frame) {
          preview.onFrame(final, (data) =>
            child.stdin.write(JSON.stringify(data) + "\n"),
          );
          total = 0;
          final = undefined;
        }
      }
      const code = await closed;
      if (signal.aborted) return { status: "cancelled" };
      return code === 0 && final
        ? final
        : code === 124 || code === null
          ? { status: "timeout" }
          : unavailable;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", kill);
      if (child.exitCode === null) {
        kill();
        await docker("docker", ["rm", "-f", name], { timeout: 3500 }).catch(
          () => {},
        );
      }
    }
  }
  try {
    const result =
      connected(job.id) && job.mode !== "compile"
        ? await (await import("./service.js")).withService(job, signal, run)
        : await run();
    return { ...result, ms: Date.now() - start };
  } catch {
    return signal.aborted ? { status: "cancelled" } : unavailable;
  }
}
export const browserRunner = {
  available,
  submit: async (
    job: Job,
    image: string,
    signal: AbortSignal,
    started: () => void,
  ) => {
    started();
    return execute(job, image, signal);
  },
};
