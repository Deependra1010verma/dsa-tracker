import { heapFrames, jvmRef } from "../../api/theory/contract";
export const narrationRef = jvmRef + "/narration@1";
export type Frame = (typeof heapFrames)[number];
export type Case = "pinned" | "local";
export const objects = ["job", "buffer"] as const;
export const roots = ["request", "alias", "latest"] as const;
export type ObjectId = (typeof objects)[number];
export type Root = (typeof roots)[number];
export type Graph = {
  nodes: ObjectId[];
  roots: Partial<Record<Root, ObjectId>>;
  edges: Partial<Record<ObjectId, ObjectId[]>>;
};
export function graphAt(frame: Frame, scenario: Case): Graph {
  const i = heapFrames.indexOf(frame);
  const live: Graph["roots"] = {};
  if (i >= 1 && i < 5) live.request = "job";
  if (i >= 2 && i < 6) live.alias = "job";
  if (i >= 4 && i < 7 && scenario === "pinned") live.latest = "job";
  return {
    nodes: i === 0 ? [] : i < 3 ? ["job"] : ["job", "buffer"],
    roots: live,
    edges: i >= 3 ? { job: ["buffer"], buffer: ["job"] } : {},
  };
}
// First path from the selected roots. Mark before enqueueing to terminate on cycles.
export function retainingPaths(
  graph: Graph,
  selected: readonly Root[] = roots,
) {
  const paths: Partial<Record<ObjectId, string[]>> = {};
  const queue: ObjectId[] = [];
  for (const name of selected) {
    const node = graph.roots[name];
    if (node && !paths[node]) {
      paths[node] = [name, node];
      queue.push(node);
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    for (const next of graph.edges[node] ?? []) {
      if (!paths[next]) {
        paths[next] = [...paths[node]!, next];
        queue.push(next);
      }
    }
  }
  return paths;
}
type Scene = { title: string; code: string; caption: string; hi: string };
const scenes: Record<Frame, Scene> = {
  empty: {
    title: "The export is finished. Why is its buffer still live?",
    code: "void export() {",
    caption:
      "An export service keeps its most recent job for a diagnostics screen. Follow one request and find who still owns its buffer after the method returns.",
    hi: "Export service diagnostics ke liye sabse recent job rakhti hai. Method return hone ke baad buffer tak kaunsa raasta bachega?",
  },
  allocate: {
    title: "Give a new job an identity",
    code: "Job request = new Job();",
    caption:
      "The running method has a frame. Its live local reference leads to one heap object, J1. The label J1 identifies the same job throughout this trace.",
    hi: "Chalte method ke frame mein request ek live reference hai. Woh heap ke job J1 tak jaata hai. Har scene mein J1 wahi object hai.",
  },
  alias: {
    title: "Two names reach one job",
    code: "Job alias = request;",
    caption:
      "Assignment copies the reference value. Follow either local to J1. Mutating that job through one name would be visible through the other.",
    hi: "Assignment reference ki value copy karta hai. Dono naam J1 tak jaate hain. Ek naam se object badloge toh doosre se bhi badlaav dikhega.",
  },
  link: {
    title: "The buffer points back",
    code: "request.buffer = new Buffer();\nrequest.buffer.owner = request;",
    caption:
      "J1 owns buffer B1. The buffer remembers its owner. Traversal visits each identity once, even when an arrow leads back to a visited job.",
    hi: "J1 ka buffer B1 hai aur B1 apne owner J1 ko yaad rakhta hai. Raasta ghoom kar laut sakta hai. Har object ko ek baar dekhna kaafi hai.",
  },
  publish: {
    title: "A longer-lived owner",
    code: "Registry.latest = request;",
    caption:
      "The service keeps its registry class live. The static latest field supplies a path from outside the request frame. A diagnostic convenience has changed the job’s lifetime.",
    hi: "Service ki registry class live hai. Uski static latest field se frame ke baahar bhi job tak raasta ban gaya.",
  },
  release: {
    title: "Remove the first reference",
    code: "request = null;\ninspect(alias);",
    caption:
      "Clearing request removes one arrow. The frame still uses alias. Before returning, predict what the next step does to the buffer.",
    hi: "Request ko null karne se ek arrow hata. Frame ab bhi alias use kar raha hai. Return karne se pehle socho ki buffer ke saath kya hoga.",
  },
  return: {
    title: "The request frame is gone",
    code: "} // return from export()",
    caption:
      "The live frame path has ended. Inspect B1 and trace the remaining service path. An obsolete job can stay reachable for as long as its owner keeps it.",
    hi: "Frame ka raasta khatam hua. B1 ko dekho aur service ka bacha hua raasta trace karo. Kaam khatam hone par bhi owner job ko rok sakta hai.",
  },
  evict: {
    title: "Remove the last external path",
    code: "Registry.latest = null;",
    caption:
      "The job and buffer still point to each other. Neither is reachable from a root in this model. Their storage is eligible for reclamation. The diagram makes no prediction about when memory will be reclaimed.",
    hi: "Job aur buffer ek doosre ko point karte hain. Kisi root se dono tak raasta nahi hai. Memory reclaim ho sakti hai. Kab hogi, yeh diagram nahi batata.",
  },
};
export function sceneAt(frame: Frame, scenario: Case): Scene {
  if (scenario === "local" && frame === "publish")
    return {
      title: "Keep ownership inside the request",
      code: "// No registry assignment",
      caption:
        "Only the two live locals lead into this component. Compare the same heap with the registry enabled.",
      hi: "Abhi sirf do live locals se heap tak raasta hai. Registry waala case chala kar farq dekho.",
    };
  if (scenario === "local" && frame === "return")
    return {
      ...scenes.return,
      caption:
        "Both local paths have ended. J1 and B1 form an isolated cycle. Arrows inside the cycle cannot supply an external root.",
      hi: "Dono local raaste khatam ho gaye. J1 aur B1 ke beech cycle hai, par baahar ke root se raasta nahi hai.",
    };
  if (scenario === "local" && frame === "evict")
    return {
      ...scenes.evict,
      title: "Compare the two lifetimes",
      code: "// Registry.latest was already null",
    };
  return scenes[frame];
}
