import {isLab} from "../engineering/contract.js";
import { mixedRef } from "../dsaChallenge/mixed.js";
import { isPilotRef, delay, type Pilot } from "./javaPilot.js";
import { caseVersion, stages, type Stage } from "./assessmentPolicy.js";
import { canRepair,caseFile } from "./javaFeedback.js";
import { isActivity, validAnswers, updateVisual } from "./visualRecall.js";
import { recommendTheory } from "./recommend.js";
import { recallFeedback } from "./recallFeedback.js";

import { checksum } from "../checksum.js";
import { createHash } from "node:crypto";
import { model, Schema } from "mongoose";
import { Router } from "express";
import {
  isEpisodeRef,
  networkRef,
  recallEdition,
  validWrite,
  type EpisodeRef,
  type Progress,
  type Write,
} from "./contract.js";

export const TheoryProgress = model<Progress>(
  "TheoryProgress",
  new Schema<Progress>(
    {
      _id: String,
      revision: String,
      fingerprint: String,
      updatedAt: String,
      position: Schema.Types.Mixed,
      completedAt: String,
      predictions: Schema.Types.Mixed,
      recall: Schema.Types.Mixed,
      recallExposedAt: String,
      visual: Schema.Types.Mixed,
      pilot: Schema.Types.Mixed,
      mixed: Schema.Types.Mixed,
      lab: Schema.Types.Mixed,
    },
    { versionKey: false, minimize: false, collection: "theoryprogress" },
  ),
);

export const memoryTheory = new Map<EpisodeRef, Progress>();

export function applyProgress(
  ref: EpisodeRef,
  current: Progress | null,
  input: Write,
  now: Date,
) {
  if(isLab(ref)||ref===mixedRef)return null;
  const fingerprint = checksum(input);
  if (current?.revision === input.operation) {
    // Pre-4G operations hashed the exact wire serialization.
    return current.fingerprint === fingerprint ||
      current.fingerprint ===
        createHash("sha256").update(JSON.stringify(input)).digest("hex")
      ? current
      : null;
  }
  if ((current?.revision ?? null) !== input.expected) return null;
  const at = new Date(
    Math.max(+now, current ? Date.parse(current.updatedAt) : 0),
  ).toISOString();
  const { change } = input;
  let pilot: Pilot | undefined;
  if (isPilotRef(ref)) {
    const action = change.transfer;
    if (!action || !validWrite(ref, input)) return null;
    const { stage, first, after } = action;
    const saved = current?.pilot;
    if (stage==="repair" && first && !canRepair(ref,current,+now)) return null;
    if (stage === "delayed" && (!saved || +now < Date.parse(saved.repair && !saved.delayed ? saved.repair.at : saved.initial.at) + delay)) return null;
    const previous = saved?.[stage];
    if (first) {
      const version = caseVersion(ref,stage);
      if (previous || action.caseVersion !== version || !caseFile(ref,stage,current,+now)) return null;
      const attempt = { first, at, ...(version ? {caseVersion:version} : {}) };
      pilot = saved ? { ...saved, [stage]: attempt } : { initial: attempt };
    } else {
      if (!previous || !saved || previous.after !== undefined) return null;
      pilot = { ...saved, [stage]: { ...previous, after } };
    }
  }
  const visual = change.visual
    ? updateVisual(current?.visual, change.visual, input.operation, at)
    : current?.visual;
  if (visual === null) return null;
  const predictions = { ...current?.predictions };
  if (change.prediction && !Object.hasOwn(predictions, change.prediction.id)) {
    predictions[change.prediction.id] = {
      choice: change.prediction.choice,
      at,
    };
  }
  const completedAt = current?.completedAt ?? (change.finish ? at : undefined);
  const recallExposedAt =
    current?.recallExposedAt ?? (change.revealRecall ? at : undefined);
  return {
    _id: ref,
    ...(pilot ? { pilot } : {}),
    ...(visual ? { visual } : {}),
    revision: input.operation,
    fingerprint,
    updatedAt: at,
    position:
      change.position === undefined
        ? (current?.position ?? null)
        : change.position,
    predictions,
    recall: { ...current?.recall, ...change.recall },
    ...(completedAt ? { completedAt } : {}),
    ...(recallExposedAt ? { recallExposedAt } : {}),
  } satisfies Progress;
}

// Previous Mongo writes could omit empty Mixed maps. Supply only absent fields.
export function withTheoryMaps<T extends object>(row: T) {
  return { predictions: {}, recall: {}, ...row };
}
export function theoryRoutes(memory: () => boolean) {
  const routes = Router();
  routes.use((_request, response, next) => {
    response.set("Cache-Control", "private, no-store");
    next();
  });
  routes.get("/", async (_request, response) => {
    const records = memory()
      ? [...memoryTheory.values()]
      : (await TheoryProgress.find().lean()).map(withTheoryMaps);
    response.json({
      records:records.filter(r=>!isLab(r._id)&&r._id!==mixedRef),
      suggestion: recommendTheory(records, Date.now()),
    });
  });
  routes.get("/:edition/transfer/:stage", async (request, response) => {
    const { edition, stage } = request.params;
    if (!isPilotRef(edition) || !stages.includes(stage as Stage)) return void response.sendStatus(404);
    const row = memory() ? memoryTheory.get(edition) : await TheoryProgress.findById(edition).lean();
    const file = caseFile(edition, stage as Stage, row, Date.now());
    if (!file) return void response.sendStatus(404);
    response.json(file);
  });
  routes.post("/:edition/feedback/:task", async (request, response) => {
    const { edition, task } = request.params;
    if (
      !isEpisodeRef(edition) ||
      !recallEdition(edition) ||
      !isActivity(task) ||
      (edition !== networkRef && task === "delayed")
    ) {
      response.sendStatus(404);
      return;
    }
    const current = memory()
      ? memoryTheory.get(edition)
      : await TheoryProgress.findById(edition).lean();
    const attempt = current?.visual?.attempts[task];
    const body = request.body;
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).some((k) => k !== "answers")
    ) {
      response.sendStatus(400);
      return;
    }
    if (
      body.answers !== undefined &&
      (!attempt?.exposedAt || !validAnswers(task, body.answers, true))
    ) {
      response.sendStatus(400);
      return;
    }
    response.json(recallFeedback(edition, task, attempt, body.answers));
  });
  routes.put("/:edition", async (request, response) => {
    const ref = request.params.edition;
    if (!isEpisodeRef(ref)) {
      response.status(409).json({
        message:
          "This episode edition has changed. Reopen the studio before saving.",
      });
      return;
    }
    const input: unknown = request.body;
    if (!validWrite(ref, input)) {
      response.status(400).json({
        message:
          "This bookmark or practice draft is not valid for the episode edition.",
      });
      return;
    }
    const conflict = () =>
      response.status(409).json({
        message:
          "Episode progress changed in another session. Compare the saved version before retrying.",
      });
    if (memory()) {
      const next = applyProgress(
        ref,
        memoryTheory.get(ref) ?? null,
        input,
        new Date(),
      );
      if (!next) {
        conflict();
        return;
      }
      memoryTheory.set(ref, next);
      response.json({ record: next });
      return;
    }
    const current = await TheoryProgress.findById(ref).lean();
    const next = applyProgress(ref, current, input, new Date());
    if (!next) {
      conflict();
      return;
    }
    let record =
      next === current
        ? current
        : current
          ? await TheoryProgress.findOneAndReplace(
              { _id: ref, revision: input.expected },
              next,
              { returnDocument: "after" },
            ).lean()
          : await TheoryProgress.create(next).catch((error: unknown) => {
              if ((error as { code?: number }).code !== 11000) throw error;
              return null;
            });
    if (!record) {
      const latest = await TheoryProgress.findById(ref).lean();
      if (
        latest?.revision === next.revision &&
        latest.fingerprint === next.fingerprint
      )
        record = latest;
    }
    if (record)
      response.json({
        record: withTheoryMaps(
          record instanceof TheoryProgress ? record.toObject() : record,
        ),
      });
    else conflict();
  });
  return routes;
}
