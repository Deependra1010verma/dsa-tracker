import { studyPreferencesId, validPreferenceVersion, validStudyPreference, type StoredStudyPreferences } from "./studyPreferences.js";
import mongoose from "mongoose";
import { topicSeeds } from "./seed.js";
import { recallOutcomeLabels } from "./reviewOutcome.js";

const topicSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    problemSet: { type: String, required: true, default: "set1", index: true },
    order: { type: Number, required: true },
    targetCount: { type: Number, required: true },
    description: { type: String, required: true },
    accent: { type: String, required: true },
  },
  { timestamps: true }
);

const practiceReportSchema = new mongoose.Schema({
  source: String, hintCount: Number, pattern: String, patternName: String, implementation: String,
  edgeCases: String, confidence: String, reflection: String, timing: String, verdict:String, scope:String,
}, { _id: false });
const mistakeEditSchema = new mongoose.Schema({
  operationId: String, revision: Number, categories: { type: [String], default: undefined },
  note: String, source: String, at: String,
}, { _id: false });
const observationSchema = new mongoose.Schema({
  version: Number, operationId: String, kind: String, eventId: String, source: String, assurance: String,
  producer: String, observedAt: String, recordedAt: String, result: String,
}, { _id: false });
const attemptSchema = new mongoose.Schema({
  id: String, startedAt: String, finishedAt: String, outcome: String, hints: Number, lesson: String,
  report: practiceReportSchema, mistakeEdits: { type: [mistakeEditSchema], default: undefined },
  evidence: { type: [observationSchema], default: undefined },
}, { _id: false });

const problemSchema = new mongoose.Schema(
  {
    problemKey: { type: String, index: true, sparse: true },
    isSeeded: { type: Boolean, default: false, index: true },
    title: { type: String, required: true },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "Topic", required: true },
    problemSet: { type: String, required: true, default: "set1", index: true },
    platformName: { type: String, required: true },
    platformUrl: { type: String, required: true },
    roadmapSection: { type: String, default: "" },
    roadmapSectionOrder: { type: Number, default: 999 },
    roadmapOrder: { type: Number, default: 999 },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Easy",
    },
    status: {
      type: String,
      enum: ["unsolved", "solved", "revisit", "skipped"],
      default: "unsolved",
    },
    creationHash: String,
    studyVersions: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    attempts: { type: [attemptSchema], default: undefined },
    challengeSessions: { type: [mongoose.Schema.Types.Mixed], default: undefined, select: false },
    reviewOutcomes: {
      type: [{
        _id: false,
        operationId: { type: String, required: true },
        outcome: { type: String, enum: Object.keys(recallOutcomeLabels), required: true },
        reviewedAt: { type: Date, required: true },
      }],
      default: undefined,
    },
    pendingActivity: { type: [{
      topic: { type: mongoose.Schema.Types.ObjectId, required: true },
      kind: { type: String, enum: ["solved", "revision", "revisit"], required: true },
      occurredAt: { type: Date, required: true },
      timeZone: { type: String, required: true },
    }], default: undefined },
    shortNote: { type: String, default: "" },
    longNote: { type: String, default: "" },
    codeSnippet: { type: String, default: "" },
    codeSnippetLang: { type: String, default: "cpp" },
    mistakeLog: { type: String, default: "" },
    mistakeTrigger: { type: String, default: "" },
    mistakeReason: { type: String, default: "" },
    mistakeFix: { type: String, default: "" },
    pattern: { type: String, default: "" },
    invariant: { type: String, default: "" },
    compareBruteForce: { type: String, default: "" },
    compareOptimized: { type: String, default: "" },
    compareWhyBetter: { type: String, default: "" },
    prerequisites: [
      {
        title: { type: String, required: true },
        platformName: { type: String, default: "" },
        platformUrl: { type: String, default: "" },
        note: { type: String, default: "" },
        // "prerequisite" | "warmup" | "stepping_stone" — must match MemoryProblem type.
        // Previously missing from schema, causing Mongoose to silently drop it on save.
        kind: {
          type: String,
          enum: ["prerequisite", "warmup", "stepping_stone"],
          default: "prerequisite",
        },
      },
    ],
    patternFamily: [
      {
        // Pattern family problems related to this problem. Previously missing from
        // the schema entirely — data was preserved in memory mode but silently
        // dropped on every Mongoose save in Mongo mode.
        title: { type: String, required: true },
        platformName: { type: String, default: "" },
        platformUrl: { type: String, default: "" },
        note: { type: String, default: "" },
      },
    ],
    rating: { type: Number, default: 0 },
    confidence: { type: String, enum: ["needs-practice", "with-hints", "independent", null] },
    revisionCount: { type: Number, default: 0 },
    revisionStage: { type: Number, default: 0 },
    solvedAt: { type: Date },
    revisitAt: { type: Date },
    lastRevisionAt: { type: Date },
    nextRevisionAt: { type: Date, index: true },
    revisionCompletedAt: { type: Date },
    tags: [{ type: String }],
    priority: { type: Number, default: 0 },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true, optimisticConcurrency: true }
);

// Retired values can survive an unrelated document save. New or changed statuses
// still go through the enum and the request validator.
problemSchema.pre("validate", function () {
  const storedStatus: unknown = this.get("status");
  if (!this.isNew && storedStatus === "shaky" && !this.isModified("status"))
    this.$ignore("status");
});

problemSchema.index({ "pendingActivity._id": 1 }, { sparse: true });
problemSchema.index({ title: "text", shortNote: "text", longNote: "text", platformName: "text" });
// Compound index for the most common list query: filter by set+topic, sort by roadmap order.
problemSchema.index({ problemSet: 1, topic: 1, roadmapSectionOrder: 1, roadmapOrder: 1 });
// Compound index for revision queue queries: filter by set+nextRevisionAt.
problemSchema.index({ problemSet: 1, nextRevisionAt: 1 });

const activitySchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true, index: true },
    topic: { type: mongoose.Schema.Types.ObjectId, ref: "Topic", required: true, index: true },
    kind: {
      type: String,
      enum: ["solved", "revision", "revisit"],
      required: true,
      index: true,
    },
    occurredAt: { type: Date, required: true },
  },
  { timestamps: true }
);

activitySchema.index({ problem: 1, kind: 1, occurredAt: 1 });
// Compound index for activity list query: filter by topic, sort by date desc.
activitySchema.index({ topic: 1, occurredAt: -1 });
// Newest-first history and cursor tie-breaking can use one ordered scan.
activitySchema.index({ occurredAt: -1, _id: -1 });
// The latest-activity lookup can take the first date for each problem.
activitySchema.index({ problem: 1, occurredAt: -1 });

const generalNoteSchema = new mongoose.Schema(
  {
    learningItem: String,
    creationHash: String,
    history: { type: [mongoose.Schema.Types.Mixed], default: undefined },
    deletedAt: Date,
    title: { type: String, required: true },
    category: {
      type: String,
      enum: [
        "Data Structures",
        "Algorithmic Patterns",
        "Mistakes & Anti-Patterns",
        "Interview Strategy",
        "Language & Syntax",
        "System Design",
      ],
      default: "Algorithmic Patterns",
      index: true,
    },
    summary: { type: String, default: "" },
    content: { type: String, default: "" },
    keyTakeaways: [{ type: String }],
    mistakesToAvoid: [
      {
        mistake: { type: String, required: true },
        whyBad: { type: String, default: "" },
        correctFix: { type: String, default: "" },
      },
    ],
    codeSnippets: [
      {
        title: { type: String, default: "" },
        language: { type: String, default: "cpp" },
        code: { type: String, required: true },
        explanation: { type: String, default: "" },
      },
    ],
    tags: [{ type: String, index: true }],
    importance: {
      type: String,
      enum: ["Essential", "Important", "Good to Know"],
      default: "Important",
    },
    isPinned: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, optimisticConcurrency: true }
);

generalNoteSchema.index({ title: "text", summary: "text", content: "text", tags: "text" });

export const Topic = (mongoose.models.Topic as mongoose.Model<any>) || mongoose.model("Topic", topicSchema);
export const Problem = (mongoose.models.Problem as mongoose.Model<any>) || mongoose.model("Problem", problemSchema);
export const Activity = (mongoose.models.Activity as mongoose.Model<any>) || mongoose.model("Activity", activitySchema);
export const GeneralNoteModelExport = (mongoose.models.GeneralNote as mongoose.Model<any>) || mongoose.model("GeneralNote", generalNoteSchema);

// ─── Deleted Problem Archive ─────────────────────────────────────────────────
// A copy of every deleted problem is stored here before hard-deletion so data
// can be recovered manually if needed. Schema is intentionally loose (Mixed)
// to capture whatever shape the problem had at deletion time.
const deletedProblemSchema = new mongoose.Schema(
  {
    originalId: { type: String, required: true, index: true },
    deletedAt: { type: Date, required: true, default: () => new Date(), index: true },
    document: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: false }
);

export const DeletedProblem =
  (mongoose.models.DeletedProblem as mongoose.Model<any>) ||
  mongoose.model("DeletedProblem", deletedProblemSchema);

const studyPreferenceSchema = new mongoose.Schema<StoredStudyPreferences>({
  _id: { type: String, enum: [studyPreferencesId], required: true },
  version: { type: String, required: true, validate: validPreferenceVersion },
  weeklyGoal: { type: Number, required: true, validate: (value: number) => validStudyPreference("weeklyGoal", value) },
  focus: { type: String, required: true, validate: (value: string) => validStudyPreference("focus", value) },
  sessionSize: { type: String, required: true, enum: ["balanced", "short"] },
  interviewDate: { type: String, default: "", validate: (value: string) => validStudyPreference("interviewDate", value) },
}, { versionKey: false });

export const StudyPreferenceModel = (mongoose.models.StudyPreference as mongoose.Model<StoredStudyPreferences>) ||
  mongoose.model("StudyPreference", studyPreferenceSchema);

export { topicSeeds };


