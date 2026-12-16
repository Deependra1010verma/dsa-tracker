import { Router } from "express";
import { TheoryProgress, memoryTheory } from "../theory/progress.js";
import { allLabs as labs, labRefs, isLab, type Lab } from "./contract.js";
import { view, transition, inventory } from "./service.js";

export function engineeringRoutes(memory: () => boolean) {
  const router = Router();
  const read = (id: Lab) =>
    memory()
      ? memoryTheory.get(labRefs[id])
      : TheoryProgress.findById(labRefs[id]).lean();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  router.get("/", async (_req, res) => {
    const rows = memory()
      ? [...memoryTheory.values()].filter((r) => isLab(r._id))
      : await TheoryProgress.find({
          _id: { $in: Object.values(labRefs) },
        }).lean();
    res.json(inventory(rows));
  });
  router.get("/:id/:stage", async (req, res) => {
    const { id, stage } = req.params;
    if (
      !labs.includes(id as Lab) ||
      (stage !== "initial" && stage !== "return")
    )
      return void res.sendStatus(404);
    const v = view(id as Lab, await read(id as Lab), new Date(), stage);
    if (!v) return void res.sendStatus(404);
    res.json(v);
  });
  router.post("/:slug", async (req, res) => {
    const id = req.params.slug as Lab;
    if (!labs.includes(id)) return void res.sendStatus(404);
    const current = await read(id),
      now = new Date(),
      next = transition(id, current, req.body, now);
    const conflict = () =>
      res.status(409).json({
        message:
          "This step is unavailable or changed elsewhere. Compare the latest saved work. Your local draft is retained.",
      });
    if (!next) return void conflict();
    if (current !== next) {
      let won = false;
      if (memory()) {
        if (memoryTheory.get(next._id) === current) {
          memoryTheory.set(next._id, next);
          won = true;
        }
      } else if (current) {
        won = !!(
          await TheoryProgress.replaceOne(
            { _id: next._id, revision: current.revision },
            next,
          )
        ).matchedCount;
      } else {
        try {
          await TheoryProgress.create(next);
          won = true;
        } catch (error) {
          if ((error as { code?: number }).code !== 11000) throw error;
        }
      }
      if (!won) {
        const latest = await read(id);
        if (
          latest?.revision !== next.revision ||
          latest.fingerprint !== next.fingerprint
        )
          return void conflict();
      }
    }
    res.json(view(id, next, now, req.body.stage));
  });
  return router;
}
