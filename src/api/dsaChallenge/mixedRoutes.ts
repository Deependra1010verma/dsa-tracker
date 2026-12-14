import { allGuides } from "./mixedFeedback.js";
import { Router } from "express";
import { TheoryProgress, memoryTheory } from "../theory/progress.js";
import { mixedRef } from "./mixed.js";
import { advance, project, mixedStatus } from "./deck.js";

// Share the existing versioned assessment store, never a learner's problem document.
export function mixedRoutes(memory: () => boolean) {
  const router = Router();
  const read = () =>
    memory()
      ? memoryTheory.get(mixedRef)
      : TheoryProgress.findById(mixedRef).lean();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  router.get("/guides", (_req, res) => {
    res.json([...allGuides].sort((a, b) => a.family.localeCompare(b.family)));
  });
  router.get("/status", async (_req, res) => {
    res.json(mixedStatus((await read())?.mixed, Date.now()));
  });
  router.get("/", async (req, res) => {
    const view = project(
      await read(),
      Date.now(),
      req.query.review === undefined ? undefined : Number(req.query.review),
    );
    if (!view) return void res.sendStatus(404);
    res.json(view);
  });
  router.post("/", async (req, res) => {
    const conflict = () =>
      res.status(409).json({
        message:
          "The exercise changed or the response was invalid. Reload saved work to compare.",
      });
    const current = await read();
    const next = advance(current, req.body, new Date());
    if (!next) return void conflict();
    if (memory()) {
      if (memoryTheory.get(mixedRef) !== current) return void conflict();
      memoryTheory.set(mixedRef, next);
    } else if (next !== current) {
      if (current) {
        const saved = await TheoryProgress.replaceOne(
          { _id: mixedRef, revision: current.revision },
          next,
        );
        if (!saved.matchedCount) return void conflict();
      } else {
        try {
          await TheoryProgress.create(next);
        } catch (error) {
          if ((error as { code?: number }).code === 11000)
            return void conflict();
          throw error;
        }
      }
    }
    const answered = typeof req.body.action === "number";
    res.json(
      project(
        next,
        Date.now(),
        answered ? next.mixed!.entries.length - 1 : req.body.action?.review,
      ),
    );
  });
  return router;
}
