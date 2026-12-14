import type { PatternFamilyItem, Prerequisite, RecallConfidence } from "./api/types";
import type { RecordedReviewOutcome } from "./api/reviewOutcome";
import type { StudyEvidence } from "./api/studyEvidence";

export type Difficulty = "Easy" | "Medium" | "Hard";
export type Status = "unsolved" | "solved" | "revisit" | "skipped" | "shaky";
export type SortByOption = "optimal" | "status" | "difficulty" | "rating" | "title";

export type Topic = {
  problemSet?:string;
  _id: string;
  name: string;
  slug: string;
  order: number;
  targetCount: number;
  description: string;
  accent: string;
  totalProblems?: number;
  solvedCount?: number;
  revisitCount?: number;
};

export type Problem = {
  bookmarkSaving?: boolean;
  problemKey?: string;
  studyEvidence?: StudyEvidence;
  evidencePilot?: string;
  reviewOutcomes?: RecordedReviewOutcome[];
  __v?:number;
  studyVersions?:{at:string;fields:Partial<Pick<ProblemFormState,"shortNote"|"longNote"|"codeSnippet"|"codeSnippetLang"|"pattern"|"mistakeReason"|"mistakeTrigger"|"mistakeFix"|"invariant"|"compareBruteForce"|"compareOptimized"|"compareWhyBetter">>}[];
  attempts?: import("./api/attempt").Attempt[];
  _id: string;
  title: string;
  platformName: string;
  platformUrl: string;
  roadmapSection?: string;
  roadmapSectionOrder?: number;
  roadmapOrder?: number;
  difficulty: Difficulty;
  status: Status;
  hasNotes?: boolean;
  pattern?: string;
  invariant?: string;
  compareBruteForce?: string;
  compareOptimized?: string;
  compareWhyBetter?: string;
  prerequisites?: Prerequisite[];
  patternFamily?: PatternFamilyItem[];
  rating?: number;
  confidence?: RecallConfidence | null;
  shortNote: string;
  longNote?: string;
  codeSnippet?: string;
  codeSnippetLang?: string;
  mistakeLog?: string;
  mistakeTrigger?: string;
  mistakeReason?: string;
  mistakeFix?: string;
  revisionCount: number;
  revisionStage?: number;
  solvedAt?: string | null;
  revisitAt?: string | null;
  lastRevisionAt?: string | null;
  nextRevisionAt?: string | null;
  revisionCompletedAt?: string | null;
  tags: string[];
  priority: number;
  isPinned: boolean;
  topic: Topic;
  updatedAt: string;
};

export type Stats = {
  totalProblems: number;
  solvedProblems: number;
  revisitProblems: number;
  revisitStatusCount?: number;
  unsolvedProblems: number;
  skippedProblems: number;
};

export type ProblemFormState = {
  title: string;
  topicId: string;
  roadmapSection: string;
  platformName: string;
  platformUrl: string;
  difficulty: Difficulty;
  status: Status;
  pattern: string;
  invariant: string;
  compareBruteForce: string;
  compareOptimized: string;
  compareWhyBetter: string;
  prerequisites: Prerequisite[];
  rating: number;
  shortNote: string;
  longNote: string;
  codeSnippet: string;
  codeSnippetLang: string;
  mistakeLog: string;
  mistakeTrigger: string;
  mistakeReason: string;
  mistakeFix: string;
  tags: string;
  priority: number;
  isPinned: boolean;
};

export type RevisionState = {
  stage: number;
  label: string;
  subtitle: string;
  dueDate: Date | null;
  isDue: boolean;
  isOverdue: boolean;
  isComplete: boolean;
  isScheduled: boolean;
  daysAway: number | null;
};

export type RevisionQueueMeta = {
  score: number;
  label: string;
};

export type ActivityKind = "solved" | "revision" | "revisit";

export type ActivityRecord = {
  _id: string;
  kind: ActivityKind;
  occurredAt: string;
  problem: {
    _id: string;
    title: string;
    difficulty: Difficulty;
    platformName: string;
  };
  topic: {
    _id: string;
    name: string;
  };
};

export type ActivityProblemSnapshot = {
  _id: string;
  title: string;
  difficulty: Difficulty;
  platformName: string;
};

export type ActivityTopicSnapshot = {
  _id: string;
  name: string;
};

export type ActivityEntry = {
  problemId: string;
  problemTitle: string;
  topicId: string;
  topicName: string;
  difficulty: Difficulty;
  platformName: string;
  kind: ActivityKind;
};

export type ActivityDayBucket = {
  date: Date;
  dateKey: string;
  solved: number;
  revision: number;
  revisit: number;
  total: number;
  items: ActivityEntry[];
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
};

export type ActivityWeek = {
  label: string;
  days: ActivityDayBucket[];
};

export type ActivityInsights = {
  currentStreak: number;
  bestStreak: number;
  activeDays: number;
  totalActivity: number;
  solvedActivity: number;
  revisionActivity: number;
  revisitActivity: number;
  todayCount: number;
  thisWeekCount: number;
  lastActiveLabel: string;
  weeks: ActivityWeek[];
};

export type RecallPrompt = {
  question: string;
  hint: string;
};

export type RatingFilterOption = "all" | "10" | "8-9" | "5-7";

export type LibraryFilters = { company:string; pattern:string; due:boolean; notes:boolean; bookmarked:boolean; revisit:boolean };
export type PersistedViewState = {
  filters?: LibraryFilters;
  focusFilter?: string;
  sortByFilter?: SortByOption;
  notesOpen?: boolean;
  expandedTopics?: string[];
  search?: string;
  statusFilter?: Status | "all" | "revisit";
  difficultyFilter?: Difficulty | "all";
  ratingFilter?: RatingFilterOption;
  selectedTopic?: string;
  selectedProblemSet?: string;
  activeProblemId?: string | null;
  activeWorkspaceMode?: "drawer" | "study" | null;
  drawerOpen?: boolean;
  drawerMode?: "edit" | "notes";
};

export type WorkspaceSaveState = "idle" | "dirty" | "saving" | "saved" | "error" | "offline" | "conflict";

export type SavedProblemProgress = {
  status?: Status;
  isPinned?: boolean;
  solvedAt?: string | null;
  revisitAt?: string | null;
  lastRevisionAt?: string | null;
  nextRevisionAt?: string | null;
  revisionCompletedAt?: string | null;
  revisionCount?: number;
  revisionStage?: number;
  updatedAt: number;
};

export type LocalProgressMap = Record<string, SavedProblemProgress>;
