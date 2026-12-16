import { Router } from "express";
import { isReviewOperationId } from "../reviewOutcome.js";
import { capstoneRef, coreCapstoneRef, isInterviewContent, type InterviewContent } from "./contract.js";
import { InterviewModel } from "./model.js";
import { InterviewError, interviewSuggestion, sameStart, startInterview, summarizeInterview, updateInterview,
  validFinish, validSave, validStart, viewInterview, type InterviewRecord } from "./record.js";

export const memoryInterviews = new Map<string, InterviewRecord>();
export function interviewRoutes(useMemory: () => boolean) {
  const routes = Router();
  const load = (id: string) => useMemory() ? memoryInterviews.get(id) ?? null : InterviewModel.findById(id).lean();
  async function recent(count: number, completed: boolean, content?: InterviewContent): Promise<InterviewRecord[]> {
    if (!useMemory()) {
      return InterviewModel.find({ ...(completed ? { "completion.at": { $exists: true } } : {}), ...(content ? { content } : {}) })
        .sort(completed ? { "completion.at": -1, _id: -1 } : { startedAt: -1, _id: -1 }).limit(count).lean();
    }
    const stamp = (record: InterviewRecord) => completed ? record.completion?.at ?? "" : record.startedAt;
    return [...memoryInterviews.values()].filter((record) => (!content || record.content === content) && (!completed || record.completion))
      .sort((a, b) => stamp(b).localeCompare(stamp(a)) || b._id.localeCompare(a._id)).slice(0, count);
  }
  routes.use((_req, res, next) => { res.set("Cache-Control", "private, no-store"); next(); });
  routes.get("/", async (req, res) => {
    const content = req.query.content ?? capstoneRef;
    if (!isInterviewContent(content)) throw new InterviewError("Unknown interview curriculum.", 404);
    res.json({ history: (await recent(20, false, content)).map(summarizeInterview) });
  });
  routes.get("/recommendation", async (_req, res) => {
    const histories=await Promise.all([recent(1,true,capstoneRef),recent(1,true,coreCapstoneRef)]);
    const [last]=histories.flat().sort((a,b)=>b.completion!.at.localeCompare(a.completion!.at) || b._id.localeCompare(a._id));
    res.json({ suggestion: last ? interviewSuggestion(last) ?? null : null });
  });
  routes.get("/:id", async (req, res) => {
    if (!isReviewOperationId(req.params.id)) throw new InterviewError("Unknown interview.", 404);
    const record = await load(req.params.id);
    if (!record) throw new InterviewError("Unknown interview.", 404);
    res.json({ interview: viewInterview(record, new Date()) });
  });
  routes.post("/", async (req, res) => {
    const input: unknown = req.body;
    if (!validStart(input)) throw new InterviewError("Check the interview mode, time limit and seed.");
    let record = await load(input.id);
    if (!record) {
      const replay = input.replay ? await load(input.replay) : null;
      const recentSessions = replay ? [] : await recent(2, true, input.content ?? capstoneRef);
      const next = startInterview(input, new Date(), recentSessions, replay ?? undefined);
      if (useMemory()) {
        record = memoryInterviews.get(input.id) ?? next;
        memoryInterviews.set(record._id, record);
      } else {
        try {
          await InterviewModel.create(next);
          record = next;
        } catch (error) {
          if ((error as { code?: number }).code !== 11000) throw error;
          record = await load(input.id);
        }
      }
    }
    if (!record || !sameStart(record, input)) throw new InterviewError("This interview ID belongs to different settings.", 409);
    res.json({ interview: viewInterview(record, new Date()) });
  });
  routes.post("/:id/:action", async (req, res) => {
    const { id, action } = req.params;
    if (!isReviewOperationId(id) || (action !== "answer" && action !== "complete")) throw new InterviewError("Unknown interview action.", 404);
    const input: unknown = req.body;
    if (!(action === "answer" ? validSave(input) : validFinish(input))) throw new InterviewError("Check the response and its revision.");
    for (let retry = 0; retry < 3; retry++) {
      const current = useMemory() ? memoryInterviews.get(id) : await load(id);
      if (!current) throw new InterviewError("Unknown interview.", 404);
      const next = updateInterview(current, input as Parameters<typeof updateInterview>[1], new Date());
      if (next === current) { res.json({ interview: viewInterview(current, new Date()) }); return; }
      if (useMemory()) {
        memoryInterviews.set(id, next);
        res.json({ interview: viewInterview(next, new Date()) });
        return;
      }
      const saved = await InterviewModel.findOneAndUpdate({ _id: id, revision: current.revision },
        { $set: { revision: next.revision, writes: next.writes, completion: next.completion } }, { returnDocument: "after" }).lean();
      if (saved) { res.json({ interview: viewInterview(saved, new Date()) }); return; }
      // Retry the read to distinguish a confirmed duplicate from a stale competing write.
    }
    throw new InterviewError("This interview changed. Reload before applying your draft.", 409);
  });
  return routes;
}
