import type { LearningReference } from "../learning/identity.js";
import type { Evidence } from "../learning/record.js";

export const capstoneRef = "java-collections-interview@1";
export const coreCapstoneRef = "core-java-interview@1";
export const dsaInterviewRef = "dsa-problem-solving@1";
export const interviewCurricula = {
  [capstoneRef]: { title: "Java Collections", questionCount: 12 },
  [dsaInterviewRef]: { title: "DSA Problem Solving", questionCount: 5 },
  [coreCapstoneRef]: { title: "Core Java", questionCount: 10 },
} as const;
export type InterviewContent = keyof typeof interviewCurricula;
export function isInterviewContent(value: unknown): value is InterviewContent {
  return typeof value === "string" && Object.hasOwn(interviewCurricula, value);
}
export const modes = {
  foundation: "Foundation assessment",
  advanced: "Advanced technical assessment",
  mixed: "Mixed-topic interview simulation",
  practical: "Debugging and practical engineering",
} as const;
export const timeOptions = [0, 5, 10, 15, 25, 40, 60] as const;
export const interviewAnswerLimit = 2000;
export type InterviewMode = keyof typeof modes;
export type InterviewSettings = { mode: InterviewMode; minutes: number; blind: boolean; seed: number };
export type StartInterview = InterviewSettings & { id: string; replay?: string; content?: InterviewContent };
export type SaveAnswer = { operationId: string; revision: number; questionId: string; answer: string };
export type FinishInterview = { operationId: string; revision: number };
export type SavedAnswer = Omit<SaveAnswer, "revision"> & { at: string };
export type Evaluation = { questionId: string; evidence: Evidence | "unanswered" };
export type InterviewCompletion = { operationId: string; at: string; elapsedMs: number; evaluation: Evaluation[] };
export type InterviewSummary = InterviewSettings & {
  id: string; content: InterviewContent; startedAt: string; completedAt: string | null; answered: number;
};
export type InterviewSuggestion = { topic: LearningReference; label: string; reason: string };
export type InterviewTopic = InterviewSuggestion & {
  correct: number; incorrect: number; unanswered: number; ungraded: number; selfAssessed: number;
  status: "insufficient" | "practice" | "observed-correct";
};
export type InterviewQuestion = {
  id: string; prompt: string; kind: "choice" | "output" | "response" | "rubric";
  publicPractice?: boolean; title?: string; topic?: string; source?: string; options?: readonly string[];
};
export type InterviewFeedback = {
  title: string; topic: string; expected?: string; explanation: string; mistake?: string;
  followUps?: readonly string[]; sources: readonly string[];
};
export type InterviewView = InterviewSummary & {
  revision: number; serverNow: string; deadline: string | null; elapsedMs: number;
  questions: InterviewQuestion[]; answers: SavedAnswer[];
  practiceProblem?:{title:string;url:string}; reflection?: SavedAnswer; firstAnswers?: SavedAnswer[];
  results?: { completion: InterviewCompletion; feedback: InterviewFeedback[]; topics: InterviewTopic[]; suggestion?: InterviewSuggestion };
};
