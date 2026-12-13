import { Schema, model } from "mongoose";
import type { Journal } from "./contract.js";
export const Career = model<Journal>(
  "CareerJournal",
  new Schema(
    { _id: String, events: [Schema.Types.Mixed] },
    { versionKey: false, minimize: false },
  ),
);
export const memoryCareer = new Map<string, Journal>();
