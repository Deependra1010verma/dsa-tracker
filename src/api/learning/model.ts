import mongoose from "mongoose";
import type { LearningRecord } from "./record.js";

const attempt = new mongoose.Schema({
  operationId: String, exerciseId: String, seed: Number, answer: String, at: String, evidence: String,
}, { _id: false });
const review = new mongoose.Schema({
  operationId: String, attemptId: String, outcome: String, at: String,
}, { _id: false });

const schema = new mongoose.Schema<LearningRecord>({
  _id: { type: String, required: true },
  version: { type: Number, required: true },
  attempts: { type: [attempt], required: true },
  keyWork: { type: [mongoose.Schema.Types.Mixed], default: undefined },
  reviews: { type: [review], required: true },
  nextReviewAt: { type: String, default: null },
  nextReviewAttemptId: { type: String, default: null },
}, { versionKey: false });

export const LearningModel = mongoose.models.LearningEvidence as mongoose.Model<LearningRecord> ??
  mongoose.model<LearningRecord>("LearningEvidence", schema);
