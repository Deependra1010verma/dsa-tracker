import mongoose from "mongoose";
import type { InterviewRecord } from "./record.js";

const answer = new mongoose.Schema({ operationId: String, questionId: String, answer: String, at: String }, { _id: false });
const evidence = new mongoose.Schema({ questionId: String, evidence: String }, { _id: false });
const completion = new mongoose.Schema({
  operationId: String, at: String, elapsedMs: Number, evaluation: [evidence],
}, { _id: false });
const schema = new mongoose.Schema<InterviewRecord>({
  _id: { type: String, required: true },
  content: String, mode: String, minutes: Number, blind: Boolean, seed: Number, startedAt: String,
  revision: Number, replayOf: { type: String, default: null }, avoid: [String], questionIds: [String],
  writes: [answer], completion: { type: completion, default: null },
}, { versionKey: false });
schema.index({ content: 1, startedAt: -1, _id: -1 });
schema.index({ content: 1, "completion.at": -1, _id: -1 });
schema.index({ "completion.at": -1, _id: -1 });

export const InterviewModel = mongoose.models.InterviewAssessment as mongoose.Model<InterviewRecord> ??
  mongoose.model<InterviewRecord>("InterviewAssessment", schema);
