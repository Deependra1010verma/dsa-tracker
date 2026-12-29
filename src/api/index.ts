import {advancedJavaPilots, practicalTracks} from "./learning/advancedJavaPractice.js";
import {practicalTrackProgress} from "./execution/records.js";
import {blank as blankCareer} from "./career/contract.js";
import {dsaInterviewRef} from "./interview/contract.js";
import {sqlCard} from "./theory/sqlFeedback.js";
import {HubModel,loadHub,commitHub,changeHub,memoryHub} from "./learning/hubStore.js";
import type { Hub } from "./learning/hub.js";
import {inventory,standaloneTopics,studyKeys,visibleItems} from "./learning/practiceCatalog.js";
import {practiceEvidence} from "./learning/practiceEvidence.js";
import { keyTask } from "./learning/keyLab.js";
import { eligibleForRepair, keyView, recordKeyWork } from "./learning/keyWork.js";
import { topicProgress } from "./learning/progress.js";
import { loadPosition, memoryPositions, positionFor, savePosition, snapshot as positionSnapshot, type SavedPosition } from "./learning/position.js";
import { latestDayRun, packActivityPage, streakFromDays, studyActivityWindowMs, type ActivityPage } from "./activityView.js";
import { privateJson, staticCatalog } from "./privateJson.js";
import { packProblemList } from "./problemList.js";
import {engineeringRoutes} from "./engineering/routes.js";
import {mapView} from "./knowledge/map.js";
import {mixedRoutes} from "./dsaChallenge/mixedRoutes.js";
import {patternNames} from "./dsaChallenge/insights.js";
import {bank as careerQuestions,replay as replayCareer} from "./career/domain.js";
import {careerRoutes} from "./career/routes.js";
import {Career,memoryCareer} from "./career/model.js";
import type { Journal, State as CareerState } from "./career/contract.js";
import { preferenceValues, sameStudyPreferences, studyPreferencesId, validPreferenceVersion, validStudyPreferences,
  type StoredStudyPreferences } from "./studyPreferences.js";
import { sameAttempt, sameMistakeEdit, validNewAttempt, validMistakeInput, type Attempt, type MistakeEdit } from "./attempt.js";
import { observationFrom, observationIdentity, observationKey, observationLimit, sameObservation,
  validEvidenceInput, type AttemptObservation } from "./attemptEvidence.js";
import { pilotOccurrence, pilotOccurrences } from "./dsaPilot.js";
import { tutorRoutes } from "./tutor/routes.js";
import { TutorSession,memoryTutor } from "./tutor/session.js";
import type { Session as TutorRecord } from "./tutor/contract.js";
import { InterviewModel } from "./interview/model.js";
import { TheoryProgress,withTheoryMaps } from "./theory/progress.js";
import { evidenceSnapshot, patternMembers, problemAddress, type InsightSource } from "./dsaChallenge/insights.js";
import { challengePacks, packForAnchor } from "./dsaChallenge/content.js";
import { applyChallenge, challengeSummary, validChallengeCommand, validChallengeStart, viewChallenge,
  type ChallengeSession } from "./dsaChallenge/session.js";
import { assessMastery } from "./dsaChallenge/mastery.js";
import { summarizePractice } from "./practiceEvidence.js";
import { isReviewOperationId, isReviewOutcome, type RecordedReviewOutcome } from "./reviewOutcome.js";
import { summarizeStudyEvidence } from "./studyEvidence.js";
import { BackupError, makeBackup, decodeBackup, compareBackup, inSnapshot, mongoRows,
  checkRestoreCapacity, planMongoRestore, requireMatchingPreview, type Rows, type Store } from "./backup.js";
import { browserBackupBytes, currentBackupVersion, validBackupPreferences } from "./backupFormat.js";
import { config } from "./config.js";
import { pathToFileURL } from "node:url";
import express, { type RequestHandler } from "express";
import path from "path";
import { hasLegacySnapshotFields, parseRecoveryCommand, progressFields, recoveryView, sameRecoveryBase,
  recoveryScopeHeader, validProgressVersion } from "./legacyProgress.js";
import {allPilots as javaPilots} from "./execution/contract.js";
import {signals as dbSignals,books as dbBooks,history as dbHistory} from "./postgres/records.js";
import {tasks as dbTasks} from "./postgres/contract.js";
import {postgres} from "./postgres/routes.js";
import {execution} from "./execution/routes.js";
import {signals,books,trusted} from "./execution/records.js";
import {labels as codeLabels} from "./execution/contract.js";
import { registerAuth,draftScope } from "./auth.js";
import { workspaceApiVersion, workspaceVersionHeader, workspaceVersionMismatch } from "./workspaceProtocol.js";
import { studyDayKey, studyDaySearchWindow, validStudyTimeZone } from "./studyCalendar.js";
import { demoNotes, demoPractice } from "./demo.js";
import { validateWrite, literalSearch } from "./validation.js";
import crypto from "crypto";
import { existsSync, readdirSync } from "fs";
import { connectDb } from "./db.js";
import { logStorageFailure } from "./storageDiagnostics.js";
import { checkExistingWorkspace, WorkspaceStartError } from "./localWorkspace.js";
import mongoose from "mongoose";
import { LearningModel } from "./learning/model.js";
import { memoryTheory, theoryRoutes } from "./theory/progress.js";
import type { Progress as TheoryRecord } from "./theory/contract.js";
import { interviewRoutes, memoryInterviews } from "./interview/routes.js";
import { InterviewError, type InterviewRecord } from "./interview/record.js";
import { isLearningReference, learningReferences, javaEqualityRef, type LearningReference } from "./learning/identity.js";
import { lessonResponse, LearningError, recordLearning, validAttemptInput, validReviewInput, type LearningRecord } from "./learning/record.js";
import { Activity, Problem, Topic, topicSeeds, GeneralNoteModelExport, DeletedProblem, StudyPreferenceModel } from "./models.js";
import { problemSeeds } from "./seed.js";
import { problemSeeds2, topicSeeds2 } from "./seed2.js";
import { problemSeeds3, topicSeeds3 } from "./seed3.js";
import type { ActivityKind, ProblemStatus, GeneralNote, RecallConfidence } from "./types.js";
import { addDays, advanceRevisionSchedule, baseRevisionAnchor, clearRevisionSchedule, initializeRevisionSchedule, revisionIntervalsDays, toValidDate } from "./revision.js";


const allTopicSeeds = [
  ...topicSeeds.map(t => ({ ...t, problemSet: "set1" })),
  ...topicSeeds2.map(t => ({ ...t, problemSet: "set2" })),
  ...topicSeeds3.map(t => ({ ...t, problemSet: "set3" }))
];
const allProblemSeeds = [
  ...problemSeeds.map(p => ({ ...p, problemSet: "set1" })),
  ...problemSeeds2.map(p => ({ ...p, problemSet: "set2" })),
  ...problemSeeds3.map(p => ({ ...p, problemSet: "set3" }))
];

const seedsByKey = new Map(allProblemSeeds.map(seed => [problemKeyForSeed(seed.topicSlug, seed.title), seed]));

export const generalNoteSeeds: Array<Omit<GeneralNote, "_id" | "createdAt" | "updatedAt">> = [
  {
    title: "Sliding Window Pattern: Fixed vs Dynamic Windows & Invariants",
    category: "Algorithmic Patterns",
    importance: "Essential",
    isPinned: true,
    summary: "Complete blueprint for solving contiguous subarray/substring problems in O(N) time instead of O(N^2).",
    content: `### Core Concept
The Sliding Window technique converts an O(N²) nested loop search into an O(N) linear scan by reusing computations of overlapping contiguous elements.

#### 1. Fixed-Size Window
When window length **K** is fixed:
- Initialize first window of size K.
- Slide right pointer by 1, subtract leftmost element \`arr[i-K]\` and add rightmost \`arr[i]\`.

#### 2. Dynamic-Size Window (Variable Length)
When looking for min/max subarray matching a condition:
- Expand right pointer \`right\` to include elements.
- When condition is violated (or met for min window), shrink left pointer \`left\` while maintaining window invariant.`,
    keyTakeaways: [
      "Always check if contiguous subarray/substring is required. Non-contiguous arrays usually need Dynamic Programming or Hashing.",
      "Use frequency arrays for ASCII strings (size 256 or 26) instead of HashMap for maximum O(1) performance in C++/Java.",
      "Window length formula: (right - left + 1)."
    ],
    mistakesToAvoid: [
      {
        mistake: "Off-by-one errors in window size calculation.",
        whyBad: "Using 'right - left' instead of 'right - left + 1' causes window count to be short by 1 element.",
        correctFix: "Always use: int windowLen = right - left + 1;"
      },
      {
        mistake: "Forgetting to shrink left pointer inside while loop.",
        whyBad: "Causes infinite loop or invalid window expansion beyond array bounds.",
        correctFix: "Ensure 'left++' is inside the condition shrink while loop."
      }
    ],
    codeSnippets: [
      {
        title: "C++ Variable Sliding Window Template",
        language: "cpp",
        code: `int maxSubArrayLen(vector<int>& nums, int k) {
    unordered_map<int, int> freq;
    int left = 0, maxLen = 0;
    
    for (int right = 0; right < nums.size(); right++) {
        freq[nums[right]]++;
        
        // Shrink window while condition is violated
        while (/* condition violated, e.g. distinct elements > k */) {
            freq[nums[left]]--;
            if (freq[nums[left]] == 0) freq.erase(nums[left]);
            left++;
        }
        
        maxLen = max(maxLen, right - left + 1);
    }
    return maxLen;
}`,
        explanation: "Standard dynamic sliding window template maintaining frequency map and two pointers."
      }
    ],
    tags: ["Sliding Window", "Two Pointers", "Subarray", "C++", "O(N)"]
  },
  {
    title: "Binary Search Edge Cases: Never Get Stuck in Infinite Loops",
    category: "Algorithmic Patterns",
    importance: "Essential",
    isPinned: true,
    summary: "Universal template for Binary Search avoiding integer overflow and infinite while(low < high) loops.",
    content: `### Binary Search Foundations
Binary Search operates on a monotonic search space (sorted array or monotonic predicate function).

#### Calculating Midpoint safely
Never use \`mid = (low + high) / 2\` because \`low + high\` can overflow 32-bit signed integer limits ($2^{31} - 1$).
Use: \`mid = low + (high - low) / 2\`

#### Left Bias vs Right Bias
- Left Bias (standard): \`mid = low + (high - low) / 2\` -> paired with \`low = mid + 1\` and \`high = mid\`.
- Right Bias (upper bound): \`mid = low + (high - low + 1) / 2\` -> paired with \`high = mid - 1\` and \`low = mid\`.`,
    keyTakeaways: [
      "Identify the monotonic condition P(x): false false false ... true true true.",
      "Lower Bound: smallest index i where arr[i] >= target.",
      "Upper Bound: smallest index i where arr[i] > target."
    ],
    mistakesToAvoid: [
      {
        mistake: "Using low = mid with mid = low + (high - low) / 2 when low + 1 == high.",
        whyBad: "mid evaluates to low, so low = mid does not advance low, causing an infinite while loop.",
        correctFix: "Use right-biased mid calculation 'low + (high - low + 1) / 2' whenever setting low = mid."
      },
      {
        mistake: "Integer overflow in binary search on answer range [1, 10^9].",
        whyBad: "low + high exceeds 2 * 10^9 limit.",
        correctFix: "Use long long or 'low + (high - low) / 2'."
      }
    ],
    codeSnippets: [
      {
        title: "Universal Lower Bound Template (C++)",
        language: "cpp",
        code: `int lowerBound(vector<int>& nums, int target) {
    int low = 0, high = nums.size(); // Range [0, N]
    while (low < high) {
        int mid = low + (high - low) / 2;
        if (nums[mid] >= target) {
            high = mid; // Narrow right boundary
        } else {
            low = mid + 1; // Narrow left boundary
        }
    }
    return low; // First index where nums[i] >= target
}`,
        explanation: "Clean lower bound template returning index of first element >= target."
      }
    ],
    tags: ["Binary Search", "Two Pointers", "Templates", "Edge Cases"]
  },
  {
    title: "Monotonic Stack Pattern & Next Greater Element Boilerplate",
    category: "Data Structures",
    importance: "Important",
    isPinned: false,
    summary: "Monotonic Stack maintains elements in strict increasing or decreasing order to solve range/NGE problems in O(N).",
    content: `### Monotonic Stack Insights
When you need to find the **Next Greater Element**, **Next Smaller Element**, **Previous Greater Element**, or **Previous Smaller Element** for every element in an array in linear time O(N).

#### Stack Invariants
- **Monotonic Decreasing Stack**: Stack elements are ordered from largest (bottom) to smallest (top). Used for Next Greater Element.
- **Monotonic Increasing Stack**: Stack elements are ordered from smallest (bottom) to largest (top). Used for Next Smaller Element (e.g. Largest Rectangle in Histogram).`,
    keyTakeaways: [
      "Always store indices in the stack instead of raw values, because index gives both value (arr[i]) and distance (i - stack.top()).",
      "Process remaining elements in stack after linear loop if needed."
    ],
    mistakesToAvoid: [
      {
        mistake: "Pushing raw array values instead of array indices into stack.",
        whyBad: "Prevents calculating distances or widths needed for histogram / trapping rain water problems.",
        correctFix: "Push i (the index) into stack: st.push(i)."
      }
    ],
    codeSnippets: [
      {
        title: "Next Greater Element Template",
        language: "cpp",
        code: `vector<int> nextGreaterElement(vector<int>& nums) {
    int n = nums.size();
    vector<int> res(n, -1);
    stack<int> st; // Stores indices
    
    for (int i = 0; i < n; i++) {
        while (!st.empty() && nums[st.top()] < nums[i]) {
            res[st.top()] = nums[i];
            st.pop();
        }
        st.push(i);
    }
    return res;
}`,
        explanation: "Monotonic decreasing stack that pops elements once a greater element is encountered."
      }
    ],
    tags: ["Stack", "Monotonic Stack", "NGE", "Data Structures"]
  },
  {
    title: "Top 10 DSA Interview Mistakes & Coding Anti-Patterns To Avoid",
    category: "Mistakes & Anti-Patterns",
    importance: "Essential",
    isPinned: true,
    summary: "Crucial checklist of traps to avoid during live technical interviews and problem solving.",
    content: `### 1. Diving straight into code without clarifying requirements
Never start typing code immediately after hearing a problem. First:
1. Clarify constraints (N size, element bounds, negative values, duplicates).
2. Talk through sample test cases & edge cases.
3. State brute force complexity, then optimize.

### 2. Modifying Array while Iterating
Mutating an array or vector while looping through it alters indices and array length dynamically, producing subtle bugs.

### 3. Missing Base Cases in Recursion / DFS
Every recursive function MUST have a terminating condition before making child calls.`,
    keyTakeaways: [
      "Always test edge cases out loud: N=0, N=1, all negative, duplicates, INT_MAX.",
      "Check time complexity vs constraints: N <= 10^5 requires O(N) or O(N log N). N <= 20 allows O(2^N)."
    ],
    mistakesToAvoid: [
      {
        mistake: "Jumping straight to code without writing dry run step-by-step.",
        whyBad: "Leads to mid-code panic, incorrect logic, and wasted interview time.",
        correctFix: "Write pseudo-code and test with small example input first."
      },
      {
        mistake: "Using global or static variables across test cases.",
        whyBad: "State leaks between consecutive test calls, breaking submission on LeetCode/platforms.",
        correctFix: "Pass state via function parameters or class member variables initialized per call."
      }
    ],
    codeSnippets: [],
    tags: ["Interview Prep", "Best Practices", "Anti-Patterns", "Mindset"]
  },
  {
    title: "Graph Traversal: BFS vs DFS Space Overhead & Visited Array Rules",
    category: "Algorithmic Patterns",
    importance: "Important",
    isPinned: false,
    summary: "Key differences in memory footprint, visited node marking placement, and shortest path properties.",
    content: `### BFS vs DFS Comparison

| Property | BFS (Breadth-First Search) | DFS (Depth-First Search) |
|---|---|---|
| **Data Structure** | Queue (FIFO) | Stack (LIFO / Recursion) |
| **Shortest Path** | Guarantees shortest path in unweighted graph | Does NOT guarantee shortest path |
| **Space Overhead** | O(W) where W is max width of graph | O(H) where H is max depth/height |

### Critical Rule for BFS Visited Set
Mark a node as visited **IMMEDIATELY when pushing it into the queue**, NOT when popping it! Marking on pop causes the same node to be pushed multiple times by adjacent neighbors, exploding queue size to exponential O(V^2).`,
    keyTakeaways: [
      "Mark visited at PUSH time in BFS to prevent duplicate queue entries.",
      "Use BFS for shortest path in unweighted graphs or grid matrices."
    ],
    mistakesToAvoid: [
      {
        mistake: "Marking visited on queue pop instead of queue push.",
        whyBad: "The same neighbor node gets added multiple times by different adjacent nodes before it gets popped, leading to TLE or MLE.",
        correctFix: "Set visited[neighbor] = true inside the push loop."
      }
    ],
    codeSnippets: [
      {
        title: "Correct BFS Queue Visited Marking (C++)",
        language: "cpp",
        code: `void bfs(int startNode, vector<vector<int>>& adj, int n) {
    vector<bool> visited(n, false);
    queue<int> q;
    
    q.push(startNode);
    visited[startNode] = true; // Mark on push!
    
    while (!q.empty()) {
        int curr = q.front();
        q.pop();
        
        for (int neighbor : adj[curr]) {
            if (!visited[neighbor]) {
                visited[neighbor] = true; // Mark on push!
                q.push(neighbor);
            }
        }
    }
}`,
        explanation: "Standard BFS grid / graph traversal with proper push-time visited tracking."
      }
    ],
    tags: ["Graph", "BFS", "DFS", "Shortest Path", "Space Complexity"]
  }
];


const app = express();
const port = Number(process.env.PORT || 4000);
const clientDist = path.resolve(process.cwd(), "dist/web");
let storageMode: "mongo" | "memory" = "mongo";
let databaseReady = false;
let databaseInitPromise: Promise<void> | null = null;
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "no-referrer");
  res.set("X-Frame-Options", "DENY");
  res.set("Content-Security-Policy", "frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
  next();
});
app.use("/api", (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
if (process.env.CAREEROS_WORKSPACE_DEV === "1") {
  app.get("/api/workspace-version", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ version: workspaceApiVersion });
  });
  app.use("/api", (req, res, next) => {
    if (req.get(workspaceVersionHeader) === workspaceApiVersion) next();
    else res.status(412).json({ message: workspaceVersionMismatch });
  });
}
registerAuth(app);
// Session validation still runs. Public metadata needs no workspace reconciliation.
app.get("/api/practice/catalog", staticCatalog(() => ({items:visibleItems,extra:standaloneTopics})));

app.use("/api/backup", express.json({ limit: "4mb" }));
app.use(express.json({ limit: "2mb" }));
const asyncHandler = (handler: RequestHandler): RequestHandler => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

async function initializeStorage() {
  if (!config.temporary && config.missingPrivateSettings.length) {
    databaseReady = false;
    console.error("Private workspace requires " + config.missingPrivateSettings.join(", ") + ".");
    return;
  }
  const currentMongoUri = config.mongoUri;
  if (!currentMongoUri) {
    if (config.demo) seedLocalDemo(new Date());
    storageMode = "memory";
    databaseReady = true;
    console.warn("No MONGODB_URI provided, using in-memory storage.");
    return;
  }

  let stage: Parameters<typeof logStorageFailure>[0] = "connection";
  try {
    await connectDb(currentMongoUri);
    storageMode = "mongo";

    // Reference notes are starter content. Editing a title or deleting a note should survive a restart.
    const recoveryTarget = !config.hosted || config.mongoVariable === "PREVIEW_MONGODB_URI";
    if (!process.argv.includes("--workspace") && !(recoveryTarget && process.env.DSA_RESTORE_EMPTY === "1")) {
      stage = "initialize-topics";
      const topics = await Topic.find({}, { slug: 1 }).lean();
      if (!topics.length && !(await GeneralNoteModelExport.exists({}))) await ensureSeedGeneralNotes();
      const inserted = await ensureSeedTopics(new Set(topics.map(t => t.slug)));
      stage = "initialize-problems";
      await ensureSeedProblems(inserted ? await Topic.find({}, { slug: 1 }).lean() : topics);
    }
    stage = "replay-activity";
    await replayActivity();
    databaseReady = true;
    console.log("Database ready (mongo)");
  } catch (error) {
    databaseReady = false;
    storageMode = "mongo";
    if (stage !== "connection") logStorageFailure(stage, error);
  }
}

// Retry full initialization after an interrupted seed or a dropped connection.
function ensureStorage() {
  if (databaseReady && (storageMode === "memory" || mongoose.connection.readyState === 1)) return;
  if (!databaseInitPromise) {
    databaseInitPromise = initializeStorage().finally(() => { databaseInitPromise = null; });
  }
  return databaseInitPromise;
}

app.use(
  "/api",
  asyncHandler(async (req, res, next) => {
    if (req.path === "/health") {
      next();
      return;
    }

    const started = performance.now();
    await ensureStorage();
    res.append("Server-Timing", "storage;dur=" + (performance.now()-started).toFixed(1));

    if (!databaseReady) {
      res.status(503).json({
        message: "Storage is unavailable. Check the database configuration for this environment.",
      });
      return;
    }

    next();
  })
);

app.use("/api", validateWrite, (req, res, next) => {
  const timeZone = req.get("x-study-time-zone");
  if (timeZone && !validStudyTimeZone(timeZone)) {
    res.status(400).json({ message: "Invalid study time zone." });
    return;
  }
  res.locals.studyTimeZone = timeZone;
  next();
});

function curriculumFilter(problemSet: string) {
  return problemSet === "set1" ? { problemSet: { $in: ["set1", null] } } : { problemSet };
}

function normalizeSearch(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function slugifySegment(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function problemKeyForSeed(topicSlug: string, title: string) {
  return `${slugifySegment(topicSlug)}:${slugifySegment(title)}`;
}

function coerceDate(value: unknown) {
  if (value instanceof Date) {
    return value;
  }

  const date = new Date(value as never);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function isRevisionActiveStatus(status: unknown): status is "solved" | "revisit" {
  return status === "solved" || status === "revisit";
}

function hasHistoricalSchedule(problem: {status?:unknown; nextRevisionAt?:unknown}) {
  return problem.status === "shaky" && Boolean(problem.nextRevisionAt);
}

function syncRevisionScheduleForStatus(problem: any, previousStatus: unknown, now: Date, intervals?: number[]) {
  if (problem.status === "shaky" && previousStatus === "shaky") return;
  const statusChangedToRevisit = problem.status === "revisit" && previousStatus !== "revisit";
  const statusChangedToUnscheduled = !isRevisionActiveStatus(problem.status);
  const statusChangedFromUnscheduled = isRevisionActiveStatus(problem.status) && !isRevisionActiveStatus(previousStatus);
  const hasExistingSchedule = Boolean(
    toValidDate(problem.lastRevisionAt) || toValidDate(problem.nextRevisionAt) || toValidDate(problem.revisionCompletedAt)
  );

  if (statusChangedToUnscheduled) {
    clearRevisionSchedule(problem);
    return;
  }

  if (statusChangedToRevisit) {
    if (hasExistingSchedule) {
      if (problem.revisionCompletedAt) {
        problem.revisionStage = 0;
        problem.revisionCompletedAt = undefined;
      }
      problem.nextRevisionAt = now;
    } else {
      initializeRevisionSchedule(problem, now, intervals);
    }
    return;
  }

  if (statusChangedFromUnscheduled || !hasExistingSchedule) {
    initializeRevisionSchedule(problem, now, intervals);
    return;
  }

  if (problem.revisionCompletedAt && !problem.nextRevisionAt && problem.status === "solved") {
    problem.lastRevisionAt = problem.lastRevisionAt ?? baseRevisionAnchor(problem);
  }
}

function patchDateField(target: any, source: Record<string, unknown>, field: string) {
  if (!Object.prototype.hasOwnProperty.call(source, field)) {
    return;
  }

  const value = source[field];
  target[field] = value === null || value === "" || value === undefined ? undefined : coerceDate(value);
}

function applyRevisionProgressPatch(problem: any, next: Record<string, unknown>) {
  if (typeof next.revisionCount === "number" && Number.isFinite(next.revisionCount)) {
    problem.revisionCount = Math.max(0, Math.floor(next.revisionCount));
  }

  if (typeof next.revisionStage === "number" && Number.isFinite(next.revisionStage)) {
    problem.revisionStage = Math.max(0, Math.floor(next.revisionStage));
  }

  patchDateField(problem, next, "solvedAt");
  patchDateField(problem, next, "revisitAt");
  patchDateField(problem, next, "lastRevisionAt");
  patchDateField(problem, next, "nextRevisionAt");
  patchDateField(problem, next, "revisionCompletedAt");
}

function canCompleteRevisionToday(problem: {
  nextRevisionAt?: unknown;
  status?: unknown;
  revisionCount?: number;
  revisionCompletedAt?: unknown;
  lastRevisionAt?: unknown;
}, now: Date, timeZone?: string) {
  if (!isRevisionActiveStatus(problem.status) && !hasHistoricalSchedule(problem)) {
    return false;
  }

  if (toValidDate(problem.revisionCompletedAt)) {
    return false;
  }

  const lastRevisionAt = toValidDate(problem.lastRevisionAt);
  if (!lastRevisionAt) {
    return true;
  }

  if ((problem.revisionCount ?? 0) <= 0) {
    return true;
  }

  return studyDayKey(lastRevisionAt, timeZone) !== studyDayKey(now, timeZone);
}

type MemoryTopic = {
  _id: string;
  name: string;
  slug: string;
  problemSet: string;
  order: number;
  targetCount: number;
  description: string;
  accent: string;
};

type MemoryProblem = {
  reviewOutcomes?: RecordedReviewOutcome<Date>[];
  studyVersions?: {at:Date; fields: Record<string,string>}[];
  creationHash?:string;
  __v?:number;
  attempts?: Attempt[];
  challengeSessions?: ChallengeSession[];
  _id: string;
  problemKey: string;
  isSeeded: boolean;
  title: string;
  topic: MemoryTopic;
  platformName: string;
  platformUrl: string;
  roadmapSection: string;
  roadmapSectionOrder: number;
  roadmapOrder: number;
  difficulty: "Easy" | "Medium" | "Hard";
  status: ProblemStatus;
  shortNote: string;
  longNote: string;
  codeSnippet: string;
  codeSnippetLang: string;
  mistakeLog: string;
  mistakeTrigger: string;
  mistakeReason: string;
  mistakeFix: string;
  invariant: string;
  compareBruteForce: string;
  compareOptimized: string;
  compareWhyBetter: string;
  prerequisites?: Array<{ title: string; platformName?: string; platformUrl?: string; note?: string; kind?: "prerequisite" | "warmup" | "stepping_stone" }>;
  patternFamily?: Array<{ title: string; platformName?: string; platformUrl?: string; note?: string }>;
  pattern: string;
  rating: number;
  confidence?: RecallConfidence | null;
  revisionCount: number;
  revisionStage: number;
  solvedAt?: Date;
  revisitAt?: Date;
  lastRevisionAt?: Date;
  nextRevisionAt?: Date;
  revisionCompletedAt?: Date;
  tags: string[];
  priority: number;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type MemoryActivity = {
  _id: string;
  problemId: string;
  topicId: string;
  kind: ActivityKind;
  occurredAt: Date;
};

const memoryTopics: MemoryTopic[] = allTopicSeeds.map((seed) => ({
  _id: `topic:${seed.slug}`,
  name: seed.name,
  slug: seed.slug,
  problemSet: seed.problemSet,
  order: seed.order,
  targetCount: seed.targetCount,
  description: seed.description,
  accent: seed.accent,
}));

const memoryTopicsById = new Map(memoryTopics.map((topic) => [topic._id, topic]));
const memoryTopicsBySlug = new Map(memoryTopics.map((topic) => [topic.slug, topic]));

function memoryProblemId(topicSlug: string, title: string) {
  return `${config.demo ? "demo-problem" : "problem"}:${problemKeyForSeed(topicSlug, title)}`;
}

function seedProblemToMemoryProblem(seed: (typeof allProblemSeeds)[number]): MemoryProblem {
  const topic = memoryTopicsBySlug.get(seed.topicSlug);
  if (!topic) {
    throw new Error(`Missing topic seed for ${seed.topicSlug}`);
  }

  const now = new Date();
  const isSolvedLike = isRevisionActiveStatus(seed.status);
  const solvedAt = seed.status === "solved" ? now : undefined;
  const revisitAt = seed.status === "revisit" ? now : undefined;

  return {
    _id: memoryProblemId(seed.topicSlug, seed.title),
    problemKey: problemKeyForSeed(seed.topicSlug, seed.title),
    isSeeded: true,
    title: seed.title,
    topic,
    platformName: seed.platformName,
    platformUrl: seed.platformUrl,
    roadmapSection: seed.roadmapSection ?? "",
    roadmapSectionOrder: seed.roadmapSectionOrder ?? 999,
    roadmapOrder: seed.roadmapOrder ?? 999,
    difficulty: seed.difficulty,
    status: seed.status,
    shortNote: seed.shortNote,
    longNote: seed.longNote,
    codeSnippet: "",
    codeSnippetLang: "cpp",
    mistakeLog: seed.mistakeLog ?? "",
    mistakeTrigger: seed.mistakeTrigger ?? "",
    mistakeReason: seed.mistakeReason ?? "",
    mistakeFix: seed.mistakeFix ?? "",
    invariant: seed.invariant ?? "",
    compareBruteForce: seed.compareBruteForce ?? "",
    compareOptimized: seed.compareOptimized ?? "",
    compareWhyBetter: seed.compareWhyBetter ?? "",
    prerequisites: seed.prerequisites ? [...seed.prerequisites] : [],
    patternFamily: seed.patternFamily ? [...seed.patternFamily] : [],
    pattern: seed.pattern ?? "",
    rating: seed.rating ?? 0,
    revisionCount: 0,
    revisionStage: 0,
    solvedAt,
    revisitAt,
    lastRevisionAt: isSolvedLike ? now : undefined,
    nextRevisionAt: isSolvedLike ? addDays(now, revisionIntervalsDays[0] ?? 1) : undefined,
    tags: [...seed.tags],
    priority: seed.priority,
    isPinned: seed.isPinned,
    createdAt: now,
    updatedAt: now,
  };
}

let memoryProblems: MemoryProblem[] = allProblemSeeds.map(seedProblemToMemoryProblem);
const memoryArchives: Rows["archives"] = [];
let memoryActivities: MemoryActivity[] = [];

for (const problem of memoryProblems) {
  if (problem.solvedAt) {
    appendMemoryActivity(problem, "solved", problem.solvedAt);
  }
  if (problem.revisitAt) {
    appendMemoryActivity(problem, "revisit", problem.revisitAt);
  }
}

function cloneMemoryTopic(topic: MemoryTopic) {
  return { ...topic };
}

function memoryActivityId(problemId: string, kind: ActivityKind, occurredAt: Date) {
  return `activity:${problemId}:${kind}:${occurredAt.getTime()}`;
}

function appendMemoryActivity(problem: MemoryProblem, kind: ActivityKind, occurredAt: Date, timeZone?: string) {
  const day = studyDayKey(occurredAt, timeZone);
  const existing = memoryActivities.find((entry) =>
    entry.problemId === problem._id && entry.kind === kind &&
    studyDayKey(entry.occurredAt, timeZone) === day,
  );
  if (existing) return existing;

  const activity: MemoryActivity = {
    _id: memoryActivityId(problem._id, kind, occurredAt),
    problemId: problem._id,
    topicId: problem.topic._id,
    kind,
    occurredAt,
  };
  memoryActivities.unshift(activity);
  return activity;
}

function toMemoryProblemResponse(problem: MemoryProblem, brief = false) {
  const hasNotes = hasUserProblemNotes(problem);
  const response = {
    _id: problem._id,
    problemKey: problem.problemKey,
    title: problem.title,
    platformName: problem.platformName,
    platformUrl: problem.platformUrl,
    roadmapSection: problem.roadmapSection,
    roadmapSectionOrder: problem.roadmapSectionOrder,
    roadmapOrder: problem.roadmapOrder,
    difficulty: problem.difficulty,
    status: problem.status,
    hasNotes,
    studyVersions:brief?undefined:problem.studyVersions,
    evidencePilot: brief ? undefined : pilotOccurrence(problem)?.key,
    attempts: brief ? undefined : problem.attempts,
    reviewOutcomes: brief ? undefined : problem.reviewOutcomes,
    studyEvidence: brief ? summarizeStudyEvidence(problem, new Date()) : undefined,
    __v: problem.__v ?? 0,
    shortNote: problem.shortNote,
    longNote: brief ? undefined : problem.longNote,
    codeSnippet: brief ? undefined : problem.codeSnippet,
    codeSnippetLang: brief ? undefined : problem.codeSnippetLang,
    mistakeLog: brief ? undefined : problem.mistakeLog,
    mistakeTrigger: brief ? undefined : problem.mistakeTrigger,
    mistakeReason: brief ? undefined : problem.mistakeReason,
    mistakeFix: brief ? undefined : problem.mistakeFix,
    invariant: brief ? undefined : problem.invariant,
    compareBruteForce: brief ? undefined : problem.compareBruteForce,
    compareOptimized: brief ? undefined : problem.compareOptimized,
    compareWhyBetter: brief ? undefined : problem.compareWhyBetter,
    prerequisites: brief ? undefined : problem.prerequisites,
    patternFamily: brief ? undefined : problem.patternFamily,
    pattern: problem.pattern,
    rating: problem.rating,
    confidence: problem.confidence,
    revisionCount: problem.revisionCount,
    revisionStage: problem.revisionStage,
    solvedAt: problem.solvedAt,
    revisitAt: problem.revisitAt,
    lastRevisionAt: problem.lastRevisionAt,
    nextRevisionAt: problem.nextRevisionAt,
    revisionCompletedAt: problem.revisionCompletedAt,
    tags: [...problem.tags],
    priority: problem.priority,
    isPinned: problem.isPinned,
    topic: brief
      ? { _id: problem.topic._id, name: problem.topic.name, slug: problem.topic.slug, order: problem.topic.order, accent: problem.topic.accent }
      : cloneMemoryTopic(problem.topic),
    updatedAt: problem.updatedAt,
  };

  return response;
}

const problemNoteFields = [
  "shortNote",
  "longNote",
  "codeSnippet",
  "mistakeLog",
  "mistakeTrigger",
  "mistakeReason",
  "mistakeFix",
  "compareBruteForce",
  "compareOptimized",
  "compareWhyBetter",
] as const;

function normalizedText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

type NoteSource = Partial<Pick<MemoryProblem, typeof problemNoteFields[number] | "title" | "problemKey">> & { topic?: { slug?: string } };
function hasUserProblemNotes(problem: NoteSource) {
  const seed = seedsByKey.get(problem.problemKey || problemKeyForSeed(problem.topic?.slug || "", problem.title || ""));
  const seedRecord = seed as Record<string, unknown> | undefined;

  return problemNoteFields.some((field) => {
    const currentValue = normalizedText(problem[field]);
    if (!currentValue) return false;
    if (!seedRecord) return true;
    return currentValue !== normalizedText(seedRecord[field]);
  });
}

function toMemoryActivityResponse(
  activity: MemoryActivity,
  problem = memoryProblems.find((entry) => entry._id === activity.problemId),
) {
  if (!problem) {
    return null;
  }

  return {
    _id: activity._id,
    kind: activity.kind,
    occurredAt: activity.occurredAt,
    problem: {
      _id: problem._id,
      title: problem.title,
      difficulty: problem.difficulty,
      platformName: problem.platformName,
    },
    topic: {
      _id: problem.topic._id,
      name: problem.topic.name,
    },
  };
}

function getMemoryTopicsWithCounts() {
  const counts = new Map<string, { totalProblems: number; solvedCount: number; revisitCount: number }>();

  for (const problem of memoryProblems) {
    const key = problem.topic._id;
    const current = counts.get(key) ?? { totalProblems: 0, solvedCount: 0, revisitCount: 0 };
    current.totalProblems += 1;
    if (problem.status === "solved") current.solvedCount += 1;
    if (problem.status === "revisit") current.revisitCount += 1;
    counts.set(key, current);
  }

  return memoryTopics
    .slice()
    .sort((left, right) => left.order - right.order)
    .map((topic) => ({
      ...topic,
      totalProblems: counts.get(topic._id)?.totalProblems ?? 0,
      solvedCount: counts.get(topic._id)?.solvedCount ?? 0,
      revisitCount: counts.get(topic._id)?.revisitCount ?? 0,
    }));
}

function matchesMemorySearch(problem: MemoryProblem, search: string) {
  if (!search) return true;

  const haystack = [
    problem.title,
    problem.shortNote,
    problem.longNote,
    problem.mistakeLog,
    problem.mistakeTrigger,
    problem.mistakeReason,
    problem.mistakeFix,
    problem.invariant,
    problem.compareBruteForce,
    problem.compareOptimized,
    problem.compareWhyBetter,
    problem.pattern,
    problem.platformName,
    ...problem.tags,
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(search.toLowerCase());
}

function sortMemoryProblems(left: MemoryProblem, right: MemoryProblem) {
  const sectionOrderDelta = left.roadmapSectionOrder - right.roadmapSectionOrder;
  if (sectionOrderDelta !== 0) return sectionOrderDelta;

  const roadmapOrderDelta = left.roadmapOrder - right.roadmapOrder;
  if (roadmapOrderDelta !== 0) return roadmapOrderDelta;

  const pinnedDelta = Number(right.isPinned) - Number(left.isPinned);
  if (pinnedDelta !== 0) return pinnedDelta;

  const priorityDelta = right.priority - left.priority;
  if (priorityDelta !== 0) return priorityDelta;

  return right.updatedAt.getTime() - left.updatedAt.getTime() || left._id.localeCompare(right._id);
}

async function ensureSeedTopics(existing: Set<string>) {
  const now = new Date();
  const operations = allTopicSeeds.filter(seed => !existing.has(seed.slug)).map((seed) => ({
    updateOne: {
      filter: { slug: seed.slug },
      update: {
        $setOnInsert: { ...seed, createdAt: now, updatedAt: now },
      },
      timestamps: false,
      upsert: true,
    },
  }));

  if (operations.length > 0) {
    await Topic.bulkWrite(operations);
  }
  return operations.length > 0;
}

async function ensureSeedProblems(topics: { slug: string; _id: mongoose.Types.ObjectId }[]) {
  // A bounded indexed projection suffices on intact hosted workspaces.
  // Missing keys still require the original archived and legacy title checks.
  if (config.vercel) {
    const keys = new Set(await Problem.distinct("problemKey", { problemKey: { $in: [...seedsByKey.keys()] } }));
    if ([...seedsByKey.keys()].every(key => keys.has(key))) return;
  }
  const bySlug = new Map(topics.map(topic => [topic.slug, topic._id]));
  const slugById = new Map(topics.map(topic => [String(topic._id), topic.slug]));
  const [existing, archives] = await Promise.all([
    Problem.find({}, { topic: 1, title: 1, problemKey: 1 }).lean<{ topic: unknown; title: string; problemKey?: string }[]>(),
    DeletedProblem.find({}, { "document.problemKey": 1, "document.topic": 1, "document.title": 1 }).lean(),
  ]);
  const known = new Set<string>();
  function remember(row: { problemKey?: string; topic?: unknown; title?: string }) {
    if (row.problemKey) known.add(row.problemKey);
    const topicId = row.topic && typeof row.topic === "object" && "_id" in row.topic ? row.topic._id : row.topic;
    const slug = slugById.get(String(topicId));
    if (slug && row.title) known.add(problemKeyForSeed(slug, row.title));
  }
  for (const row of existing) remember(row);
  for (const archive of archives) if (archive.document) remember(archive.document);
  const writes = [];
  const now = new Date();
  for (const [problemKey, seed] of seedsByKey) {
    if (known.has(problemKey)) continue;
    const { topicSlug, ...fields } = seed;
    const topic = bySlug.get(topicSlug);
    if (!topic) throw new Error("Seed references an unknown topic");
    // Stable insert IDs make simultaneous cold starts converge on the same new row.
    const id = new mongoose.Types.ObjectId(crypto.createHash("sha256").update(problemKey).digest().subarray(0, 12));
    writes.push({ updateOne: {
      filter: { _id: id },
      update: { $setOnInsert: { ...fields, topic, problemKey, isSeeded: true, createdAt: now, updatedAt: now } },
      upsert: true, timestamps: false,
    } });
  }
  if (writes.length) await Problem.bulkWrite(writes);
}

let memoryGeneralNotes: GeneralNote[] = generalNoteSeeds.map((seed, idx) => ({
  _id: `note:${idx + 1}`,
  ...seed,
  createdAt: new Date(),
  updatedAt: new Date(),
}));

function seedLocalDemo(now: Date) {
  const byKey = new Map(memoryProblems.map((problem) => [problem.problemKey, problem]));
  for (const attempt of demoPractice) {
    const problem = byKey.get(problemKeyForSeed(attempt.topic, attempt.title));
    if (!problem) throw new Error(`Missing demo problem: ${attempt.topic} / ${attempt.title}`);

    const solvedAt = addDays(now, -attempt.solvedDaysAgo);
    problem.status = "solved";
    problem.solvedAt = solvedAt;
    problem.updatedAt = solvedAt;
    problem.createdAt = solvedAt;
    problem.rating = attempt.rating ?? 0;
    if (attempt.rating) {
      problem.confidence = attempt.rating >= 8 ? "independent" : attempt.rating >= 6 ? "with-hints" : "needs-practice";
    }
    problem.isPinned = attempt.pinned ?? problem.isPinned;
    problem.shortNote = attempt.shortNote ?? problem.shortNote;
    problem.longNote = attempt.longNote ?? problem.longNote;
    problem.codeSnippet = attempt.codeSnippet ?? problem.codeSnippet;
    problem.mistakeLog = attempt.mistakeLog ?? problem.mistakeLog;
    initializeRevisionSchedule(problem, solvedAt);
    appendMemoryActivity(problem, "solved", solvedAt);

    for (const daysAgo of attempt.reviews ?? []) {
      const reviewedAt = addDays(now, -daysAgo);
      advanceRevisionSchedule(problem, reviewedAt);
      appendMemoryActivity(problem, "revision", reviewedAt);
      problem.updatedAt = reviewedAt;
    }
    if (attempt.revisitDaysAgo !== undefined) {
      const revisitAt = addDays(now, -attempt.revisitDaysAgo);
      problem.status = "revisit";
      problem.revisitAt = revisitAt;
      appendMemoryActivity(problem, "revisit", revisitAt);
      if (revisitAt > problem.updatedAt) problem.updatedAt = revisitAt;
    }
  }

  memoryGeneralNotes.unshift(...demoNotes.map((note) => ({
    ...note, createdAt: addDays(now, -7), updatedAt: addDays(now, -1),
  })));
}

async function ensureSeedGeneralNotes() {
  if (generalNoteSeeds.length === 0) return;
  const operations = generalNoteSeeds.map((seed) => ({
    updateOne: {
      filter: { title: seed.title },
      update: { $setOnInsert: seed },
      upsert: true,
    },
  }));
  await GeneralNoteModelExport.bulkWrite(operations, { ordered: false });
}


function statusFromValue(value: unknown): ProblemStatus | "" {
  return value === "solved" || value === "unsolved" || value === "revisit" || value === "skipped"
    ? value
    : "";
}

async function recordMongoActivity(
  problem: { _id: unknown; topic: unknown }, kind: ActivityKind, occurredAt: Date, timeZone?: string,
) {
  const day = studyDayKey(occurredAt, timeZone);
  const nearby = await Activity.find({
    problem: problem._id, kind, occurredAt: studyDaySearchWindow(occurredAt),
  }).select("_id occurredAt").lean();
  const existing = nearby.find((entry) => studyDayKey(entry.occurredAt, timeZone) === day);
  if (existing) return existing._id;

  const key = JSON.stringify([String(problem._id), kind, day]);
  const id = new mongoose.Types.ObjectId(crypto.createHash("sha256").update(key).digest().subarray(0, 12));
  await Activity.updateOne({ _id: id }, { $setOnInsert: { problem: problem._id, topic: problem.topic, kind, occurredAt } }, { upsert: true });
  return id;
}

// The event intent commits in the same document write as the state transition.
function queueActivity(problem: any, kind: ActivityKind, occurredAt: Date, timeZone?: string) {
  const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!problem.pendingActivity) problem.pendingActivity = [];
  problem.pendingActivity.push({ topic: problem.topic, kind, occurredAt, timeZone: zone });
}

async function replayActivity(problemId?: unknown) {
  const filter = { "pendingActivity._id": { $exists: true }, ...(problemId ? { _id: problemId } : {}) };
  for await (const row of Problem.find(filter).select("pendingActivity").lean().cursor()) {
    for (const event of row.pendingActivity ?? []) {
      await recordMongoActivity({ _id: row._id, topic: event.topic }, event.kind, event.occurredAt, event.timeZone);
      await Problem.updateOne({ _id: row._id }, { $pull: { pendingActivity: { _id: event._id } } }, { timestamps: false });
    }
  }
}

// The Today badge and collapsed monthly target need dates, never problem text.
app.get("/api/study-calendar", asyncHandler(async (req, res) => {
  const set = normalizeSearch(req.query.set) || "set1";
  const now = new Date();
  const zone = res.locals.studyTimeZone;
  const today = studyDayKey(now, zone);
  const fields = "_id status solvedAt revisitAt lastRevisionAt nextRevisionAt revisionCompletedAt revisionStage revisionCount updatedAt";
  const active = ["solved", "revisit", "shaky"];
  if (storageMode === "memory") {
    const rows = memoryProblems.filter(p => p.topic.problemSet === set && active.includes(p.status));
    const schedules = rows.map(row => Object.fromEntries(fields.split(" ").map(key => [key, Reflect.get(row, key)])));
    const revised = memoryActivities.filter(a => a.kind === "revision" && studyDayKey(a.occurredAt, zone) === today)
      .map(a => a.problemId);
    const ids = new Set(rows.map(row => row._id));
    res.json({ schedules, revised: revised.filter(id => ids.has(id)) });
    return;
  }
  const schedules = await Problem.find({ ...curriculumFilter(set), status: { $in: active } }).select(fields).lean();
  const events = schedules.length ? await Activity.find({
    problem: { $in: schedules.map(row => row._id) }, kind: "revision", occurredAt: studyDaySearchWindow(now),
  }).select("problem occurredAt").lean() : [];
  const revised = events.filter(event => studyDayKey(event.occurredAt, zone) === today).map(event => event.problem);
  res.json({ schedules, revised });
}));

app.get(
  "/api/topics",
  asyncHandler(async (req, res) => {
    const problemSet = normalizeSearch(req.query.set) || "set1";

    if (storageMode === "memory") {
      res.json({ topics: getMemoryTopicsWithCounts().filter(t => t.problemSet === problemSet) });
      return;
    }

    const [hasLegacySet, topics, counts] = await Promise.all([
      Topic.exists({ problemSet: "set4" }),
      Topic.find(curriculumFilter(problemSet)).sort({ order: 1 }).lean(),
      Problem.aggregate([
        {
          // Filter to only the requested problemSet before grouping.
          // Previously missing, causing counts to include problems from ALL sets.
          $match:
            curriculumFilter(problemSet),
        },
        {
          $group: {
            _id: "$topic",
            totalProblems: { $sum: 1 },
            solvedCount: {
              $sum: { $cond: [{ $eq: ["$status", "solved"] }, 1, 0] },
            },
            revisitCount: {
              $sum: { $cond: [{ $eq: ["$status", "revisit"] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const countMap = new Map(counts.map((entry) => [String(entry._id), entry]));
    const topicsWithCounts = topics.map((topic) => {
      const countsForTopic = countMap.get(String(topic._id));
      return {
        ...topic,
        totalProblems: countsForTopic?.totalProblems ?? 0,
        solvedCount: countsForTopic?.solvedCount ?? 0,
        revisitCount: countsForTopic?.revisitCount ?? 0,
      };
    });

    res.json({ topics: topicsWithCounts, hasLegacySet: Boolean(hasLegacySet) });
  })
);

app.get(
  "/api/problems",
  asyncHandler(async (req, res) => {
    const problemSet = normalizeSearch(req.query.set) || "set1";
    const topic = normalizeSearch(req.query.topic);
    const search = normalizeSearch(req.query.search);
    const difficulty = normalizeSearch(req.query.difficulty);
    const status = statusFromValue(req.query.status);
    const brief = normalizeSearch(req.query.brief) === "1";
    const compact = req.query.view === "list";
    if (req.query.view !== undefined && (!compact || !brief)) {
      res.status(400).json({ message: "Invalid problem list view." }); return;
    }
    const send = (problems: { topic: { _id: unknown } | null }[]) =>
      compact ? privateJson(req, res, packProblemList(problems)) : res.json({ problems });

    if (storageMode === "memory") {
      const seen = new Set<string>();
      const problems = memoryProblems
        .filter((problem) => {
          if (problem.topic.problemSet !== problemSet) return false;
          if (seen.has(problem._id)) return false;
          seen.add(problem._id);
          const matchesTopic = !topic || problem.topic._id === topic || problem.topic.slug === topic;
          const matchesDifficulty = !difficulty || problem.difficulty === difficulty;
          const matchesStatus = !status || problem.status === status;
          return matchesTopic && matchesDifficulty && matchesStatus && matchesMemorySearch(problem, search);
        })
        .slice()
        .sort(sortMemoryProblems)
        .map((problem) => toMemoryProblemResponse(problem, brief));

      await send(problems);
      return;
    }

    const filter: Record<string, unknown> =
      curriculumFilter(problemSet);
    if (topic) {
      filter.topic = topic;
    }
    if (difficulty) {
      filter.difficulty = difficulty;
    }
    if (status) {
      filter.status = status;
    }
    if (search) {
      const escaped = literalSearch(search);
      filter.$and = [{ $or: [
        { title: { $regex: escaped, $options: "i" } },
        { shortNote: { $regex: escaped, $options: "i" } },
        { longNote: { $regex: escaped, $options: "i" } },
        { mistakeLog: { $regex: escaped, $options: "i" } },
        { mistakeTrigger: { $regex: escaped, $options: "i" } },
        { mistakeReason: { $regex: escaped, $options: "i" } },
        { mistakeFix: { $regex: escaped, $options: "i" } },
        { invariant: { $regex: escaped, $options: "i" } },
        { compareBruteForce: { $regex: escaped, $options: "i" } },
        { compareOptimized: { $regex: escaped, $options: "i" } },
        { compareWhyBetter: { $regex: escaped, $options: "i" } },
        { pattern: { $regex: escaped, $options: "i" } },
        { platformName: { $regex: escaped, $options: "i" } },
        { tags: { $regex: escaped, $options: "i" } },
      ] }];
    }

    const query = Problem.find(filter)
      .populate("topic", brief ? "name slug order accent" : "name slug order targetCount description accent")
      .sort({ roadmapSectionOrder: 1, roadmapOrder: 1, isPinned: -1, priority: -1, updatedAt: -1, _id: 1 });


    if (brief) {
      // Select only the fields the list view needs, PLUS the note content fields so
      // hasUserProblemNotes() can correctly compute hasNotes server-side.
      // The note content fields are deleted from the response before sending — they are
      // fetched purely to compute the boolean flag and never reach the client.
      query.select(
        "__v problemKey isSeeded title topic platformName platformUrl roadmapSection roadmapSectionOrder roadmapOrder difficulty status shortNote longNote codeSnippet codeSnippetLang mistakeLog mistakeTrigger mistakeReason mistakeFix invariant compareBruteForce compareOptimized compareWhyBetter pattern rating confidence revisionCount revisionStage solvedAt revisitAt lastRevisionAt nextRevisionAt revisionCompletedAt tags priority isPinned updatedAt reviewOutcomes attempts.id attempts.outcome attempts.finishedAt prerequisites.title prerequisites.platformUrl prerequisites.kind"
      );
    }

    const rawProblems = await query.lean();
    const mongoSeen = new Set<string>();
    const problems = rawProblems.filter((p: any) => {
      const idStr = String(p._id);
      if (mongoSeen.has(idStr)) return false;
      mongoSeen.add(idStr);
      return true;
    });

    const now = new Date();
    const responseProblems = problems.map((problem: any) => {
      const response = {
        ...problem,
        tags:problem.tags??[],status:problem.status??"unsolved",difficulty:problem.difficulty??"Easy",
        platformName:problem.platformName??"",platformUrl:problem.platformUrl??"",shortNote:problem.shortNote??"",
        revisionCount:problem.revisionCount??0,
        hasNotes: hasUserProblemNotes(problem),
      };

      if (brief) {
        response.studyEvidence = summarizeStudyEvidence(problem, now);
        delete response.reviewOutcomes;
        delete response.attempts;
        delete response.prerequisites;
        // Strip heavy text fields — they were fetched only to compute hasNotes above.
        delete response.longNote;
        delete response.codeSnippet;
        delete response.codeSnippetLang;
        delete response.mistakeLog;
        delete response.mistakeTrigger;
        delete response.mistakeReason;
        delete response.mistakeFix;
        delete response.invariant;
        delete response.compareBruteForce;
        delete response.compareOptimized;
        delete response.compareWhyBetter;
      }

      return response;
    });

    await send(responseProblems);
  })
);

app.get(
  "/api/problems/:id",
  asyncHandler(async (req, res) => {
    if (storageMode === "memory") {
      const problem = memoryProblems.find((entry) => entry._id === req.params.id);
      if (!problem) {
        res.status(404).json({ message: "Problem not found" });
        return;
      }

      res.json({ problem: toMemoryProblemResponse(problem) });
      return;
    }

    const problem = await Problem.findById(req.params.id).populate(
      "topic",
      "name slug order targetCount description accent problemSet"
    );

    if (!problem) {
      res.status(404).json({ message: "Problem not found" });
      return;
    }

    const detail = problem.toObject();
    const identity = { ...detail, isSeeded: problem.$isDefault("isSeeded") ? undefined : detail.isSeeded };
    res.json({ problem: { ...detail, evidencePilot: pilotOccurrence(identity)?.key } });
  })
);

app.get(
  "/api/activity",
  asyncHandler(async (req, res) => {
    const topic = normalizeSearch(req.query.topic);
    const problemSet = normalizeSearch(req.query.set);
    const view = req.query.view;
    const study = view === "study";
    const rawLimit = req.query.limit;
    if (view !== undefined && (view !== "history" && !study ||
      rawLimit !== undefined && (typeof rawLimit !== "string" || !/^[1-9]\d{0,3}$/.test(rawLimit) || +rawLimit > 5000) ||
      study && (req.query.cursor !== undefined || !problemSet || topic))) {
      res.status(400).json({ message: "Invalid activity view or page size." }); return;
    }
    const limit = Math.min(Math.max(Math.trunc(Number(rawLimit)) || 1000, 1), 5000);
    const cursor = normalizeSearch(req.query.cursor);
    const cursorDate = cursor ? new Date(cursor.slice(0, 24)) : null;
    const cursorId = cursor.slice(25);
    if (cursorDate && (!Number.isFinite(cursorDate.getTime()) || cursor[24] !== "|" || cursorDate.toISOString() !== cursor.slice(0, 24) ||
      !cursorId || (storageMode === "mongo" && !mongoose.isObjectIdOrHexString(cursorId)))) {
      res.status(400).json({ message: "Invalid activity cursor." }); return;
    }

    const now = new Date(), since = new Date(+now - studyActivityWindowMs);
    const zone = res.locals.studyTimeZone;
    const send = (page: ActivityPage) =>
      view ? privateJson(req, res, packActivityPage(page)) : res.json(page);
    const paging = (last: { occurredAt: Date; _id: unknown } | undefined, size: number) =>
      !study && (view ? size > limit : size >= limit) && last ? last.occurredAt.toISOString() + "|" + last._id : null;
    const format = new Intl.DateTimeFormat("en-CA", { timeZone: zone });
    const dayKeys = (rows: { occurredAt: Date | string }[]) =>
      new Set(rows.map(row => format.format(new Date(row.occurredAt))));

    if (storageMode === "memory") {
      const byId = new Map(memoryProblems.map(problem => [problem._id, problem]));
      const problemIdsForSet = problemSet
        ? new Set(memoryProblems.filter(problem => problem.topic.problemSet === problemSet).map(problem => problem._id))
        : null;
      const scoped = memoryActivities.filter(activity => (!topic || activity.topicId === topic) &&
        (!problemIdsForSet || problemIdsForSet.has(activity.problemId)));
      const ordered = scoped
        .filter(row => study ? row.occurredAt >= since :
          !cursorDate || row.occurredAt < cursorDate || (+row.occurredAt === +cursorDate && row._id < cursorId))
        .sort((a, b) => +b.occurredAt - +a.occurredAt || (a._id < b._id ? 1 : -1));
      const page = study ? ordered : ordered.slice(0, limit);
      await send({
        activities: page.map(activity => toMemoryActivityResponse(activity, byId.get(activity.problemId))).filter(Boolean) as unknown as ActivityPage["activities"],
        nextCursor: paging(page.at(-1), ordered.length),
        earlierRun: study && streakFromDays(dayKeys(page), now, zone) >= 14
          ? latestDayRun(dayKeys(scoped.filter(row => row.occurredAt < since && byId.has(row.problemId)))) : undefined,
      });
      return;
    }

    await replayActivity();
    const scope: Record<string, unknown> = {};
    if (topic) scope.topic = topic;
    if (problemSet) {
      const topicIds = await Topic.find(curriculumFilter(problemSet)).distinct("_id");
      scope.topic = { $in: topic ? topicIds.filter(id => String(id) === topic) : topicIds };
    }
    const filter = { ...scope };
    if (study) filter.occurredAt = { $gte: since };
    if (cursorDate) filter.$or = [{ occurredAt: { $lt: cursorDate } }, { occurredAt: cursorDate, _id: { $lt: cursorId } }];
    const query = Activity.find(filter);
    if (view) query.select("problem topic kind occurredAt");
    const records = await query.sort({ occurredAt: -1, _id: -1 })
      .limit(study ? 0 : limit + 1)
      .populate({ path: "problem", select: "_id title difficulty platformName", transform: (doc, id) => doc ?? { _id: id, unresolved: true } })
      .populate("topic", "_id name")
      .lean();

    const visible = (study ? records : records.slice(0, limit)).filter(row => row.topic && row.problem);
    const activities = visible.filter(row => !row.problem.unresolved);
    let earlierRun: ActivityPage["earlierRun"];
    // A current streak can cross the window. Return the contiguous earlier
    // date range so the wire size stays bounded as historical volume grows.
    if (study && streakFromDays(dayKeys(activities), now, zone) >= 14) {
      const activeProblems = await Problem.distinct("_id");
      const dates = await Activity.aggregate<{ _id: string }>([
        { $match: { ...scope, problem: { $in: activeProblems }, occurredAt: { $lt: since } } },
        { $group: { _id: { $dateToString: { date: "$occurredAt", format: "%Y-%m-%d", timezone: zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone } } } },
      ]);
      earlierRun = latestDayRun(new Set(dates.map(row => row._id)));
    }
    await send({
      activities: activities as ActivityPage["activities"],
      historicalActivities: study ? [] : visible.filter(row => row.problem.unresolved).map(row => ({
        _id: row._id, problemId: row.problem._id, topic: row.topic,
        kind: row.kind, occurredAt: row.occurredAt,
      })),
      nextCursor: paging(records.at(limit - 1), records.length),
      earlierRun,
    });
  })
);

app.post(
  "/api/activity",
  asyncHandler(async (req, res) => {
    const body = req.body ?? {};
    const kind: ActivityKind | undefined =
      body.kind === "solved" || body.kind === "revision" || body.kind === "revisit" ? body.kind : undefined;
    const occurredAt = toValidDate(body.occurredAt) ?? new Date();
    if (occurredAt.getTime() > Date.now() + 60_000) { res.status(400).json({ message: "Activity cannot be in the future." }); return; }
    const problemId: string | undefined = typeof body.problemId === "string" ? body.problemId : undefined;
    const topicId: string | undefined = typeof body.topicId === "string" ? body.topicId : undefined;

    if (!kind || !problemId || !topicId) {
      res.status(400).json({ message: "Missing required fields: problemId, topicId, kind" });
      return;
    }

    // Validate ObjectId format before hitting Mongo — invalid IDs throw a
    // CastError that surfaces as a 500 rather than a descriptive 400.
    if (storageMode === "mongo" && (!mongoose.Types.ObjectId.isValid(problemId) || !mongoose.Types.ObjectId.isValid(topicId))) {
      res.status(400).json({ message: "Invalid problemId or topicId format" });
      return;
    }

    if (storageMode === "memory") {
      const problem = memoryProblems.find((entry) => entry._id === problemId);
      if (!problem) {
        res.status(404).json({ message: "Problem not found" });
        return;
      }

      if (problem.topic._id !== topicId) { res.status(400).json({ message: "Problem and topic must match." }); return; }
      const activity = appendMemoryActivity(problem, kind, occurredAt, res.locals.studyTimeZone);
      res.json({ activity: toMemoryActivityResponse(activity) });
      return;
    }

    // MongoDB: find or create by (problem, kind, day window)
    const parentProblem = await Problem.findOne({ _id: problemId, topic: topicId }).select("_id topic");
    if (!parentProblem) { res.status(400).json({ message: "Problem and topic must match." }); return; }
    const activityId = await recordMongoActivity(parentProblem, kind, occurredAt, res.locals.studyTimeZone);
    const populated = await Activity.findById(activityId)
      .populate("problem", "_id title difficulty platformName")
      .populate("topic", "_id name")
      .lean();

    res.json({ activity: populated });
  })
);

app.get(
  "/api/stats",
  asyncHandler(async (req, res) => {
    const problemSet = normalizeSearch(req.query.set) || "set1";

    if (storageMode === "memory") {
      const setProblems = memoryProblems.filter((p) => p.topic.problemSet === problemSet);
      const totalProblems = setProblems.length;
      const solvedProblems = setProblems.filter((problem) => problem.status === "solved").length;
      const revisitProblems = setProblems.filter((problem) => problem.status === "revisit").length;
      const unsolvedProblems = setProblems.filter((problem) => problem.status === "unsolved").length;
      const skippedProblems = setProblems.filter((problem) => problem.status === "skipped").length;

      res.json({
        stats: {
          totalProblems,
          solvedProblems,
          revisitProblems,
          unsolvedProblems,
          skippedProblems,
        },
      });
      return;
    }

    // Filter by problemSet — "set1" is the default and may have documents
    // without a problemSet field (legacy), so include those too.
    const setFilter =
      curriculumFilter(problemSet);

    const counts = await Problem.aggregate([{ $match: setFilter }, { $group: { _id: "$status", count: { $sum: 1 } } }]);
    const byStatus = Object.fromEntries(counts.map(row => [row._id, row.count]));
    const totalProblems = counts.reduce((sum, row) => sum + row.count, 0);
    const { solved: solvedProblems = 0, revisit: revisitProblems = 0, unsolved: unsolvedProblems = 0, skipped: skippedProblems = 0 } = byStatus;

    res.json({
      stats: {
        totalProblems,
        solvedProblems,
        revisitProblems,
        unsolvedProblems,
        skippedProblems,
      },
    });
  })
);

app.post(
  "/api/problems",
  asyncHandler(async (req, res) => {
    const clientId=req.body.clientId;
    if(clientId!==undefined && (typeof clientId!=="string"||!/^[a-f0-9]{24}$/.test(clientId))){res.status(400).json({message:"Invalid problem identity."});return;}
    const creationHash=clientId?crypto.createHash("sha256").update(JSON.stringify(req.body)).digest("hex"):undefined;
    if(clientId){
      const existing=storageMode==="mongo"?await Problem.findById(clientId).populate("topic"):memoryProblems.find(p=>p._id===clientId);
      if(existing){
        if(existing.creationHash!==creationHash){res.status(409).json({message:"This creation request already saved a different version. Reopen the saved problem."});return;}
        if(storageMode==="mongo")await replayActivity(clientId);
        res.json({problem:storageMode==="mongo"?existing:toMemoryProblemResponse(existing)});return;
      }
      const archived=storageMode==="mongo"?await DeletedProblem.exists({originalId:clientId}):memoryArchives.some(a=>a.originalId===clientId);
      if(archived){res.status(409).json({message:"This problem was archived."});return;}
    }
    const {
      title,
      topicId,
      roadmapSection = "",
      platformName,
      platformUrl,
      difficulty = "Easy",
      status = "unsolved",
      pattern = "",
      rating = 0,
      shortNote = "",
      longNote = "",
      codeSnippet = "",
      codeSnippetLang = "cpp",
      mistakeLog = "",
      mistakeTrigger = "",
      mistakeReason = "",
      mistakeFix = "",
      invariant = "",
      compareBruteForce = "",
      compareOptimized = "",
      compareWhyBetter = "",
      prerequisites = [],
      tags = [],
      priority = 0,
      isPinned = false,
    } = req.body ?? {};

    if (storageMode === "memory") {
      const topic = memoryTopicsById.get(String(topicId));
      if (!topic) {
        res.status(400).json({ message: "Topic not found" });
        return;
      }

      const now = new Date();
      const isSolvedLike = isRevisionActiveStatus(status);
      const problem: MemoryProblem = {
        _id: clientId ?? crypto.randomUUID(),
        creationHash,
        problemKey: problemKeyForSeed(topic.slug, title),
        isSeeded: false,
        title,
        topic,
        platformName,
        platformUrl,
        roadmapSection,
        roadmapSectionOrder: 999,
        roadmapOrder: 999,
        difficulty,
        status,
        shortNote,
        longNote,
        codeSnippet,
        codeSnippetLang,
        mistakeLog,
        mistakeTrigger,
        mistakeReason,
        mistakeFix,
        invariant,
        compareBruteForce,
        compareOptimized,
        compareWhyBetter,
        prerequisites: Array.isArray(prerequisites) ? prerequisites : [],
        pattern,
        rating,
        revisionCount: 0,
        revisionStage: 0,
        solvedAt: status === "solved" ? now : undefined,
        revisitAt: status === "revisit" ? now : undefined,
        lastRevisionAt: isSolvedLike ? now : undefined,
        nextRevisionAt: isSolvedLike ? addDays(now, req.body.srsIntervals?.[0] ?? revisionIntervalsDays[0] ?? 1) : undefined,
        revisionCompletedAt: undefined,
        tags,
        priority,
        isPinned,
        createdAt: now,
        updatedAt: now,
      };

      memoryProblems.unshift(problem);
      if (problem.solvedAt) {
        appendMemoryActivity(problem, "solved", problem.solvedAt, res.locals.studyTimeZone);
      }
      if (problem.revisitAt) {
        appendMemoryActivity(problem, "revisit", problem.revisitAt, res.locals.studyTimeZone);
      }
      res.status(201).json({ problem: toMemoryProblemResponse(problem) });
      return;
    }

    const now = new Date();
    const isSolvedLike = isRevisionActiveStatus(status);
    const solvedAt = status === "solved" ? now : undefined;
    const revisitAt = status === "revisit" ? now : undefined;

    const parentTopic = await Topic.findById(topicId).select("problemSet").lean<{ problemSet: string }>();
    if (!parentTopic) { res.status(400).json({ message: "Topic not found" }); return; }
    const created = new Problem({
      ...(clientId ? {_id:clientId,creationHash}:{}),
      title,
      topic: topicId,
      // The parent topic owns the curriculum.
      problemSet: parentTopic.problemSet || "set1",
      roadmapSection,
      platformName,
      platformUrl,
      difficulty,
      status,
      pattern,
      rating,
      shortNote,
      longNote,
      codeSnippet,
      codeSnippetLang,
      mistakeLog,
      mistakeTrigger,
      mistakeReason,
      mistakeFix,
      invariant,
      compareBruteForce,
      compareOptimized,
      compareWhyBetter,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : [],
      tags,
      priority,
      isPinned,
      revisionCount: 0,
      revisionStage: 0,
      solvedAt,
      revisitAt,
      lastRevisionAt: isSolvedLike ? now : undefined,
      nextRevisionAt: isSolvedLike ? addDays(now, req.body.srsIntervals?.[0] ?? revisionIntervalsDays[0] ?? 1) : undefined,
    });

    if (solvedAt) queueActivity(created, "solved", solvedAt, res.locals.studyTimeZone);
    if (revisitAt) queueActivity(created, "revisit", revisitAt, res.locals.studyTimeZone);
    await created.save();
    if (solvedAt || revisitAt) await replayActivity(created._id);

    const populated = await created.populate("topic");
    res.status(201).json({ problem: populated });
  })
);

const loadAttemptProblem = (id: string) => Problem.findById(id).populate("topic", "slug").lean<{
  _id: unknown; title: string; platformUrl: string; problemKey?: string; isSeeded?: boolean;
  topic: { slug?: string } | null;
  attempts?: Attempt[];
  reviewOutcomes?: RecordedReviewOutcome<Date>[];
}>();
const attemptResult = (problem: Parameters<typeof summarizeStudyEvidence>[0], attempt: Attempt) =>
  ({ attempt, studyEvidence: summarizeStudyEvidence(problem, new Date()) });

const observationCollision = (evidence: AttemptObservation) => [
  { "attempts.evidence.operationId": evidence.operationId },
  { "attempts.evidence": { $elemMatch: observationIdentity(evidence) } },
];

app.post("/api/problems/:id/attempts", asyncHandler(async (req, res) => {
  const body: unknown = req.body;
  const versioned = !!body && typeof body === "object" && Object.hasOwn(body, "version");
  const envelope = body as { version: unknown; attempt?: unknown } | undefined;
  if (versioned && (envelope?.version !== 1 || Object.keys(envelope).some((key) => key !== "version" && key !== "attempt"))) {
    res.status(400).json({ message: "Unsupported attempt evidence request." }); return;
  }
  const input = versioned ? envelope?.attempt : body;
  if (!validNewAttempt(input) || (versioned && !input.report) || (!versioned && (input.report?.timing||input.report?.scope||input.report?.verdict))) {
    res.status(400).json({ message: "Check the attempt outcome and evidence." }); return;
  }
  const provenance = versioned ? observationFrom({
    version: 1, kind: "learner-report", operationId: input.id, eventId: input.id,
  }, { source: "learner", producer: "careeros" }, new Date()) : undefined;
  const attempt: Attempt = provenance ? { ...input, evidence: [provenance] } : input;
  const id = normalizeSearch(req.params.id);
  for (let retry = 0; retry < 2; retry++) {
    const memory = storageMode === "memory" ? memoryProblems.find((p) => p._id === id) : undefined;
    const problem = storageMode === "memory" ? memory : await loadAttemptProblem(id);
    if (!problem) { res.status(404).json({ message: "Problem not found." }); return; }
    if (attempt.report && !pilotOccurrence(problem) && attempt.report.scope!=="external") {
      res.status(422).json({ message: "This occurrence is outside the practice evidence pilot." }); return;
    }
    const previous = problem.attempts?.find((row) => row.id === attempt.id);
    if (previous) {
      if (!sameAttempt(previous, attempt)) { res.status(409).json({ message: "Attempt already recorded with different details." }); return; }
      res.json(attemptResult(problem, previous)); return;
    }
    if (provenance && problem.attempts?.some((row) =>
      row.evidence?.some((saved) => saved.operationId === provenance.operationId || observationKey(saved) === observationKey(provenance)))) {
      res.status(409).json({ message: "This operation is already linked to another attempt." }); return;
    }
    if (memory) {
      (memory.attempts ??= []).push(attempt);
      memory.updatedAt = new Date();
      memory.__v = (memory.__v ?? 0) + 1;
      res.json(attemptResult(memory, attempt)); return;
    }
    const committed = await Problem.findOneAndUpdate({ _id: id, "attempts.id": { $ne: attempt.id },
      ...(provenance ? { $nor: observationCollision(provenance) } : {}) },
      { $push: { attempts: attempt }, $inc: { __v: 1 } }, { returnDocument: "after" }).lean<Parameters<typeof summarizeStudyEvidence>[0]>();
    if (committed) { res.json(attemptResult(committed, attempt)); return; }
  }
  res.status(409).json({ message: "The attempt changed. Reopen the problem and retry your saved draft." });
}));

// Other issuers use this same append after a future source-specific authentication and normalization step.
async function appendAttemptObservation(id: string, attemptId: string, evidence: AttemptObservation) {
  for (let retry = 0; retry < 3; retry++) {
    const memory = storageMode === "memory" ? memoryProblems.find((p) => p._id === id) : undefined;
    const problem = storageMode === "memory" ? memory : await loadAttemptProblem(id);
    const attempt = problem?.attempts?.find((row) => row.id === attemptId);
    if (!problem || !attempt || (!pilotOccurrence(problem)&&attempt.report?.scope!=="external"))
      return { status: 404, body: { message: "No attempt on this occurrence." } };

    const prior = (problem.attempts ?? []).flatMap((row) => (row.evidence ?? []).map((observation) => ({ row, observation })));
    const match = prior.find(({ observation }) => observation.operationId === evidence.operationId) ??
      prior.find(({ observation }) => observationKey(observation) === observationKey(evidence));
    if (match) {
      if (match.row.id !== attemptId || !sameObservation(match.observation, evidence))
        return { status: 409, body: { message: "This evidence identity already records another payload or attempt." } };
      return { status: 200, body: { attempt: match.row, evidence: match.observation } };
    }
    if ((attempt.evidence?.length ?? 0) >= observationLimit)
      return { status: 409, body: { message: "This attempt has reached its observation limit." } };

    if (memory) {
      (attempt.evidence ??= []).push(evidence);
      memory.updatedAt = new Date();
      memory.__v = (memory.__v ?? 0) + 1;
      return { status: 200, body: { attempt, evidence } };
    }
    const committed = await Problem.findOneAndUpdate({ _id: id, attempts: { $elemMatch: {
      id: attemptId, ["evidence." + (observationLimit - 1)]: { $exists: false },
    } }, $nor: observationCollision(evidence) }, {
      $push: { "attempts.$.evidence": evidence }, $inc: { __v: 1 },
    }, { returnDocument: "after" }).lean<{ attempts: Attempt[] }>();
    if (committed) return { status: 200, body: { attempt: committed.attempts.find((row) => row.id === attemptId), evidence } };
  }
  return { status: 409, body: { message: "The attempt changed. Retry with the same evidence identity." } };
}

app.post("/api/problems/:id/attempts/:attemptId/evidence", asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  const input: unknown = req.body;
  if (!isReviewOperationId(attemptId) || !validEvidenceInput(input) || input.observedAt !== undefined) {
    res.status(400).json({ message: "Check the evidence kind, version and identity." }); return;
  }
  const evidence = observationFrom(input, { source: "workspace", producer: "careeros" }, new Date());
  if (!evidence) { res.status(403).json({ message: "This evidence source requires a separate trusted integration." }); return; }
  const result = await appendAttemptObservation(normalizeSearch(req.params.id), attemptId, evidence);
  res.status(result.status).json(result.body);
}));

app.patch("/api/problems/:id/attempts/:attemptId/mistakes", asyncHandler(async (req, res) => {
  const input: unknown = req.body;
  const id = normalizeSearch(req.params.id);
  const { attemptId } = req.params;
  if (!isReviewOperationId(attemptId) || !validMistakeInput(input)) {
    res.status(400).json({ message: "Check the mistake labels and revision." }); return;
  }
  const change = { ...input, categories: [...input.categories].sort() };
  for (let retry = 0; retry < 3; retry++) {
    const memory = storageMode === "memory" ? memoryProblems.find((p) => p._id === id) : undefined;
    const problem = storageMode === "memory" ? memory : await loadAttemptProblem(id);
    const attempt = problem?.attempts?.find((row) => row.id === attemptId);
    if (!problem || !attempt?.report || (!pilotOccurrence(problem)&&attempt.report.scope!=="external")) {
      res.status(404).json({ message: "No reported attempt on this occurrence." }); return;
    }
    const edits = attempt.mistakeEdits ?? [];
    const previous = edits.find((row) => row.operationId === change.operationId);
    if (previous) {
      if (!sameMistakeEdit(previous, change)) { res.status(409).json({ message: "This operation already saved different labels." }); return; }
      res.json({ attempt, edit: previous }); return;
    }
    if (edits.length !== change.revision) {
      res.status(409).json({ message: "Mistake labels changed in another tab. Compare the saved labels before retrying." }); return;
    }
    const at = new Date(Math.max(Date.now(), Date.parse(edits.at(-1)?.at ?? attempt.finishedAt))).toISOString();
    const edit: MistakeEdit = { ...change, at, source: "learner" };
    if (memory) {
      attempt.mistakeEdits = [...edits, edit];
      memory.updatedAt = new Date();
      memory.__v = (memory.__v ?? 0) + 1;
      res.json({ attempt, edit }); return;
    }
    const committed = await Problem.findOneAndUpdate({ _id: id, attempts: { $elemMatch: {
      id: attemptId, ["mistakeEdits." + change.revision]: { $exists: false },
    } } }, { $push: { "attempts.$.mistakeEdits": edit }, $inc: { __v: 1 } }, { returnDocument: "after" }).lean<{ attempts: Attempt[] }>();
    if (committed) { res.json({ attempt: committed.attempts?.find((row) => row.id === attemptId), edit }); return; }
  }
  res.status(409).json({ message: "Mistake labels changed. Reopen this attempt before retrying." });
}));

// Keep complete evidence, with a bounded first batch sized for the catalog.
const evidenceBatchSize = 1000;
async function loadDsaEvidence(withNotes = false){
  return storageMode === "memory" ? memoryProblems : await Problem.find({}).batchSize(evidenceBatchSize)
    .select((withNotes ? "shortNote longNote " : "") + "title platformUrl problemKey isSeeded topic status isPinned pattern tags roadmapSection nextRevisionAt revisionCompletedAt attempts.id attempts.outcome attempts.finishedAt attempts.report.source attempts.report.verdict attempts.report.confidence attempts.mistakeEdits.categories attempts.mistakeEdits.at attempts.mistakeEdits.source attempts.evidence.source attempts.evidence.kind attempts.evidence.result attempts.evidence.assurance attempts.evidence.recordedAt reviewOutcomes challengeSessions.id challengeSessions.attemptId challengeSessions.content challengeSessions.seed challengeSessions.startedAt challengeSessions.practiceOnly challengeSessions.events.at challengeSessions.events.action challengeSessions.events.choice challengeSessions.events.output challengeSessions.events.preAnswerConfidence")
    .populate("topic", "slug name problemSet").lean<InsightSource[]>();
}
// Deliberately project only discovery fields. Interview reference material stays in its assessor.
app.get("/api/discovery",asyncHandler(async(req,res)=>{
 const rows=storageMode==="memory"?memoryProblems.filter(p=>p.isSeeded):await Problem.find({isSeeded:true}).select("title problemKey topic").populate("topic","problemSet").lean<InsightSource[]>();
 await privateJson(req,res,{
  problems:rows.map(p=>({id:String(p._id),title:p.title,key:p.problemKey,set:p.topic?.problemSet??"set1"})),
  patterns:patternNames,prompts:[...careerQuestions.values()].map(q=>({title:q.prompt,route:q.route.endsWith("/"+q.id)?q.route+"/interview":"#career/interviews/practice/"+q.id,id:q.id}))
 });
}));
app.get("/api/dsa-evidence/summary", asyncHandler(async (req, res) => {
  await privateJson(req, res, evidenceSnapshot(await loadDsaEvidence(), new Date(), res.locals.studyTimeZone));
}));

app.get("/api/dsa-evidence/pattern", asyncHandler(async (req,res) => {
  const family=req.query.name;
  if(typeof family!=="string" || family.length>80){res.status(400).json({message:"Choose a catalog family."});return;}
  const rows=storageMode==="memory"?memoryProblems:await Problem.find({}).select("title topic platformUrl").populate("topic","name problemSet").lean<InsightSource[]>();
  const members=patternMembers(rows,family);
  if(!members){res.status(404).json({message:"Unknown catalog family."});return;}
  await privateJson(req, res, { members });
}));

app.get("/api/dsa-evidence/lookup", asyncHandler(async (req, res) => {
  const address = typeof req.query.url === "string" && problemAddress(req.query.url);
  if (!address) { res.status(400).json({message:"Paste a full problem URL, including its path."}); return; }
  const rows = storageMode === "memory" ? memoryProblems : await Problem.find({}).select("title platformUrl topic").populate("topic","name problemSet").lean<InsightSource[]>();
  res.set("Cache-Control","private, no-store").json({ matches: rows.filter(row => problemAddress(row.platformUrl) === address)
    .map(row => ({id:String(row._id), title:row.title, topic:row.topic?.name, set:row.topic?.problemSet ?? "set1"})) });
}));

app.get("/api/dsa-evidence/pilot", asyncHandler(async (_req, res) => {
  const problems = storageMode === "memory" ? memoryProblems : await Problem.find({
    $or: [
      { problemKey: { $in: pilotOccurrences.map(({ key }) => key) } },
      { problemKey: { $exists: false }, title: { $in: pilotOccurrences.map(({ title }) => title) } },
    ],
  }).select("problemKey isSeeded title platformUrl topic attempts.id attempts.outcome attempts.report.source attempts.report.verdict attempts.report.confidence attempts.mistakeEdits.categories attempts.mistakeEdits.at attempts.mistakeEdits.source")
    .populate("topic", "slug").lean<Awaited<ReturnType<typeof loadAttemptProblem>>[]>();
  res.json({ occurrences: problems.flatMap((problem) => {
    const entry = problem && pilotOccurrence(problem);
    return entry && problem ? [{ id: String(problem._id), title: problem.title, topic: entry.topic, ...summarizePractice(problem.attempts) }] : [];
  }) });
}));
type ChallengeProblem = {
  _id: unknown; title: string; platformUrl: string; problemKey?: string; isSeeded?: boolean;
  topic: { slug?: string } | null; attempts?: Attempt[]; reviewOutcomes?: RecordedReviewOutcome<Date>[];
  challengeSessions?: ChallengeSession[];
};
const loadChallengeProblem = (id: string) => Problem.findById(id).select("+challengeSessions").populate("topic", "slug").lean<ChallengeProblem>();
const challengePack = (problem: ChallengeProblem) => packForAnchor(pilotOccurrence(problem)?.key ?? "");
const anchorSeeds = pilotOccurrences.filter(({ key }) => packForAnchor(key));
const challengeDetail = (session: ChallengeSession) => ({ challenge: viewChallenge(session) });

app.get("/api/dsa-evidence/challenges", asyncHandler(async (_req, res) => {
  const candidates = storageMode === "memory" ? memoryProblems : await Problem.find({
    $or: [{ problemKey: { $in: anchorSeeds.map(({ key }) => key) } },
      { problemKey: { $exists: false }, title: { $in: anchorSeeds.map(({ title }) => title) } }],
  }).select("problemKey isSeeded title platformUrl topic attempts.id attempts.outcome attempts.finishedAt attempts.report.source attempts.evidence.source attempts.evidence.kind attempts.evidence.result attempts.evidence.assurance attempts.evidence.recordedAt attempts.mistakeEdits.categories attempts.mistakeEdits.at attempts.mistakeEdits.source reviewOutcomes challengeSessions")
    .populate("topic", "slug").lean<ChallengeProblem[]>();
  const now = new Date();
  res.json({ anchors: challengePacks.flatMap((pack) => {
    const problem = candidates.find((row) => challengePack(row)?.ref === pack.ref);
    if (!problem) return [];
    return [{
      id: String(problem._id), title: problem.title,
      attempts: (problem.attempts ?? []).filter(({ report }) => report?.source === "learner")
        .map(({ id, outcome, finishedAt }) => ({ id, outcome, finishedAt }))
        .sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt) || a.id.localeCompare(b.id)).slice(0, 8),
      sessions: (problem.challengeSessions ?? []).map(challengeSummary),
      assessment: assessMastery(problem.attempts, problem.reviewOutcomes, problem.challengeSessions, now),
    }];
  }) });
}));

app.get("/api/problems/:id/challenges/:challengeId", asyncHandler(async (req, res) => {
  const id = normalizeSearch(req.params.id);
  const problem = storageMode === "memory" ? memoryProblems.find((row) => row._id === id) : await loadChallengeProblem(id);
  const session = problem && challengePack(problem) && problem.challengeSessions?.find((row) => row.id === req.params.challengeId);
  if (!session) { res.status(404).json({ message: "Challenge not found for this problem." }); return; }
  res.json(challengeDetail(session));
}));

app.post("/api/problems/:id/challenges", asyncHandler(async (req, res) => {
  const input: unknown = req.body;
  if (!validChallengeStart(input)) { res.status(400).json({ message: "Check the challenge version, seed and attempt." }); return; }
  const id = normalizeSearch(req.params.id);
  for (let retry = 0; retry < 3; retry++) {
    const memory = storageMode === "memory" ? memoryProblems.find((row) => row._id === id) : undefined;
    const problem = storageMode === "memory" ? memory : await loadChallengeProblem(id);
    const pack = problem && challengePack(problem);
    if (!pack || !problem) { res.status(404).json({ message: "Challenge not found for this problem." }); return; }
    const sessions = problem.challengeSessions ?? [];
    const byId = sessions.find((row) => row.id === input.id);
    if (byId && (byId.seed !== input.seed || byId.attemptId !== input.attemptId)) {
      res.status(409).json({ message: "This ID is already linked to a different challenge." }); return;
    }
    const saved = byId ?? sessions.find((row) => row.seed === input.seed);
    if (saved) { res.json(challengeDetail(saved)); return; }
    const sourceAttempt = problem.attempts?.find(({ id, report }) => id === input.attemptId && report?.source === "learner");
    if (!sourceAttempt) {
      res.status(422).json({ message: "Record a learner attempt on this problem first." }); return;
    }
    const last = sessions.at(-1);
    if (last && challengeSummary(last).stage !== "complete") {
      res.status(409).json({ message: "Resume the existing challenge before choosing another seed." }); return;
    }
    const startedAt = new Date(Math.max(Date.now(), Date.parse(sourceAttempt.finishedAt),
      last ? Date.parse(last.events.at(-1)!.at) : 0)).toISOString();
    const next: ChallengeSession = { ...input, content: pack.ref, startedAt, practiceOnly: !!last, events: [] };
    if (memory) {
      (memory.challengeSessions ??= []).push(next);
      memory.__v = (memory.__v ?? 0) + 1;
      res.json(challengeDetail(next)); return;
    }
    const stored = await Problem.updateOne({ _id: id, ["challengeSessions." + sessions.length]: { $exists: false } },
      { $push: { challengeSessions: next }, $inc: { __v: 1 } }, { timestamps: false });
    if (stored.modifiedCount) { res.json(challengeDetail(next)); return; }
  }
  res.status(409).json({ message: "The challenge changed. Reload and retry." });
}));

app.post("/api/problems/:id/challenges/:challengeId", asyncHandler(async (req, res) => {
  const input: unknown = req.body;
  if (!validChallengeCommand(input)) { res.status(400).json({ message: "Check the challenge action and answer." }); return; }
  const id = normalizeSearch(req.params.id);
  const { challengeId } = req.params;
  for (let retry = 0; retry < 3; retry++) {
    const memory = storageMode === "memory" ? memoryProblems.find((row) => row._id === id) : undefined;
    const problem = storageMode === "memory" ? memory : await loadChallengeProblem(id);
    const session = problem && challengePack(problem) && problem.challengeSessions?.find((row) => row.id === challengeId);
    if (!session) { res.status(404).json({ message: "Challenge not found for this problem." }); return; }
    const next = applyChallenge(session, input, new Date());
    if (!next) { res.status(409).json({ message: "The challenge changed or this action is unavailable. Reload before saving your draft." }); return; }
    if (next === session) { res.json(challengeDetail(session)); return; }
    if (memory) {
      session.events = next.events;
      memory.__v = (memory.__v ?? 0) + 1;
      res.json(challengeDetail(next)); return;
    }
    const stored = await Problem.updateOne({ _id: id, challengeSessions: { $elemMatch: {
      id: challengeId, ["events." + input.revision]: { $exists: false },
    } } }, { $push: { "challengeSessions.$.events": next.events.at(-1) }, $inc: { __v: 1 } }, { timestamps: false });
    if (stored.modifiedCount) { res.json(challengeDetail(next)); return; }
  }
  res.status(409).json({ message: "The challenge changed. Reload and retry." });
}));
function rememberStudyVersion(problem:any,next:Record<string,unknown>) {
  const keys=[...problemNoteFields,"pattern","codeSnippetLang","invariant"];
  if(!keys.some(k=>typeof next[k]==="string" && next[k] !== (problem[k]??""))) return;
  const fields=Object.fromEntries(keys.map(k=>[k,problem[k]??(k==="codeSnippetLang"?"cpp":"")]));
  problem.studyVersions=[...(problem.studyVersions??[]),{at:problem.updatedAt??new Date(),fields}].slice(-5);
}
const studyPatchFields = new Set<string>(["isPinned", "tags", ...problemNoteFields, "prerequisites", "pattern", "invariant", "codeSnippetLang"]);
function currentStudyField(problem: Record<string,unknown>, field: string) {
  if (problem[field] != null) return problem[field];
  if (field === "prerequisites" || field === "tags") return [];
  if (field === "isPinned") return false;
  return field === "codeSnippetLang" ? "cpp" : "";
}
function confirmedStudyPatch(problem: Record<string,unknown>, body: Record<string,unknown>) {
  if (!body.expectedFields) return false;
  return Object.entries(body).every(([field,value])=>field==="expectedFields" ||
    (studyPatchFields.has(field) && JSON.stringify(currentStudyField(problem,field))===JSON.stringify(value)));
}
function staleProblem(problem: any, body: Record<string, any>) {
  if (body.expectedVersion !== undefined && body.expectedVersion !== (problem.__v??0)) return true;
  if (body.expectedUpdatedAt && toValidDate(problem.updatedAt)?.toISOString() !== body.expectedUpdatedAt) return true;
  return Object.entries(body.expectedFields ?? {}).some(([field, base]) => {
    if (!studyPatchFields.has(field)) return true;
    const current = currentStudyField(problem,field);
    return JSON.stringify(current) !== JSON.stringify(base) && JSON.stringify(current) !== JSON.stringify(body[field]);
  });
}

function isVersionedBookmarkPatch(body: Record<string, unknown>) {
  return typeof body.isPinned === "boolean" &&
    Number.isSafeInteger(body.expectedVersion) &&
    Object.keys(body).every(key => ["isPinned", "expectedVersion", "expectedUpdatedAt"].includes(key));
}

async function recoveryProblem(id: string) {
  if (storageMode === "memory") return memoryProblems.find(row => row._id === id);
  if (!mongoose.isObjectIdOrHexString(id)) return;
  return Problem.findById(id).select(["title", "topic", "__v", "updatedAt", ...progressFields].join(" ")).lean();
}

const requireRecoveryScope: RequestHandler = (req, res, next) => {
  if (!req.get(recoveryScopeHeader)) {
    res.status(403).json({ message: "Sign in to the workspace that owns this device recovery." });
    return;
  }
  next();
};

app.get("/api/problems/:id/legacy-progress", requireRecoveryScope, asyncHandler(async (req, res) => {
  const row = await recoveryProblem(String(req.params.id));
  if (!row) { res.status(404).json({ message: "This saved occurrence no longer exists." }); return; }
  res.json(recoveryView(row));
}));

app.post("/api/problems/:id/legacy-progress", requireRecoveryScope, asyncHandler(async (req, res) => {
  const command = parseRecoveryCommand(req.body);
  if (!command) { res.status(400).json({ message: "A valid server revision and saved progress are required." }); return; }
  const row = await recoveryProblem(String(req.params.id));
  if (!row) { res.status(404).json({ message: "This saved occurrence no longer exists." }); return; }

  const live = recoveryView(row);
  const conflict = () => res.status(409).json({ message: "Server progress changed. Compare it again before applying saved progress." });
  if (command.base.version > live.base.version) { conflict(); return; }
  if (Object.entries(command.changes).every(([key, value]) => Reflect.get(live.progress, key) === value)) {
    if (storageMode === "mongo") await replayActivity(row._id);
    res.json({ outcome: "matches", current: live });
    return;
  }
  if (!sameRecoveryBase(command.base, live.base)) { conflict(); return; }

  const now = new Date();
  const next = { ...row, status: command.changes.status ?? row.status,
    isPinned: command.changes.isPinned ?? row.isPinned };
  const transition = next.status !== row.status;
  if (transition) syncRevisionScheduleForStatus(next, row.status, now);
  applyRevisionProgressPatch(next, command.changes);
  const kind = transition && (next.status === "solved" || next.status === "revisit") ? next.status : undefined;
  if (kind === "solved" && !Object.hasOwn(command.changes, "solvedAt")) next.solvedAt = now;
  if (kind === "revisit" && !Object.hasOwn(command.changes, "revisitAt")) next.revisitAt = now;
  const occurredAt = (kind === "solved" ? next.solvedAt : next.revisitAt) ?? now;
  const zone = res.locals.studyTimeZone;

  if (storageMode === "memory") {
    Object.assign(row, next, { __v: live.base.version + 1, updatedAt: now });
    if (kind) appendMemoryActivity(row, kind, occurredAt, zone);
    res.json({ outcome: "applied", current: recoveryView(row) });
    return;
  }

  const set: Record<string, unknown> = { __v: live.base.version + 1 };
  const unset: Record<string, 1> = {};
  const nextProgress = recoveryView(next).progress;
  for (const field of progressFields) {
    if (live.progress[field] === nextProgress[field]) continue;
    if (next[field] === undefined) unset[field] = 1;
    else set[field] = next[field];
  }
  const update = { $set: set, $unset: unset,
    ...(kind && { $push: { pendingActivity: { topic: row.topic, kind, occurredAt,
      timeZone: zone || Intl.DateTimeFormat().resolvedOptions().timeZone } } }) };
  // Recheck the stored revision inside the mutation, including sparse historical rows.
  const saved = await Problem.findOneAndUpdate(
    { _id: row._id, __v: row.__v ?? null, updatedAt: row.updatedAt ?? null }, update,
    { returnDocument: "after", runValidators: true, writeConcern: { w: "majority" } },
  ).lean();
  if (!saved) { conflict(); return; }
  if (kind) await replayActivity(row._id);
  res.json({ outcome: "applied", current: recoveryView(saved) });
}));

app.patch(
  "/api/problems/:id",
  asyncHandler(async (req, res) => {
    const next = req.body ?? {};
    if (hasLegacySnapshotFields(next) && !validProgressVersion(next.expectedVersion)) {
      res.status(428).json({ message: "Saved progress requires a server revision. Reload and review the device copy in Settings." });
      return;
    }
    if (storageMode === "memory") {
      const problemIndex = memoryProblems.findIndex((entry) => entry._id === req.params.id);
      if (problemIndex === -1) {
        res.status(404).json({ message: "Problem not found" });
        return;
      }

      const problem = memoryProblems[problemIndex];
      if (staleProblem(problem, next)) { res.status(409).json({ message: "Edit conflict. Your draft is retained. Compare the latest server copy before saving." }); return; }
      if (confirmedStudyPatch(problem,next)) {res.json({problem:toMemoryProblemResponse(problem)});return;}
      const previousStatus = problem.status;
      const now = new Date();

      const nextTopicId = typeof next.topicId === "string" ? next.topicId : problem.topic._id;
      const nextTopic = memoryTopicsById.get(nextTopicId);
      if (!nextTopic) { res.status(400).json({ message: "Topic not found" }); return; }

      rememberStudyVersion(problem,next);
      Object.assign(problem, {
        title: next.title ?? problem.title,
        topic: nextTopic,
        roadmapSection: next.roadmapSection ?? problem.roadmapSection,
        platformName: next.platformName ?? problem.platformName,
        platformUrl: next.platformUrl ?? problem.platformUrl,
        difficulty: next.difficulty ?? problem.difficulty,
        status: next.status ?? problem.status,
        pattern: next.pattern ?? problem.pattern,
        rating: typeof next.rating === "number" ? next.rating : problem.rating,
        confidence: next.confidence === undefined ? problem.confidence : next.confidence,
        shortNote: next.shortNote ?? problem.shortNote,
        longNote: next.longNote ?? problem.longNote,
        codeSnippet: next.codeSnippet ?? problem.codeSnippet,
        codeSnippetLang: next.codeSnippetLang ?? problem.codeSnippetLang,
        mistakeLog: next.mistakeLog ?? problem.mistakeLog,
        mistakeTrigger: next.mistakeTrigger ?? problem.mistakeTrigger,
        mistakeReason: next.mistakeReason ?? problem.mistakeReason,
        mistakeFix: next.mistakeFix ?? problem.mistakeFix,
        invariant: next.invariant ?? problem.invariant,
        compareBruteForce: next.compareBruteForce ?? problem.compareBruteForce,
        compareOptimized: next.compareOptimized ?? problem.compareOptimized,
        compareWhyBetter: next.compareWhyBetter ?? problem.compareWhyBetter,
        prerequisites: Array.isArray(next.prerequisites) ? next.prerequisites : problem.prerequisites,
        tags: Array.isArray(next.tags) ? next.tags : problem.tags,
        priority: typeof next.priority === "number" ? next.priority : problem.priority,
        isPinned: typeof next.isPinned === "boolean" ? next.isPinned : problem.isPinned,
        updatedAt: now,
      });

      if (next.status !== undefined && next.status !== previousStatus) syncRevisionScheduleForStatus(problem, previousStatus, now, next.srsIntervals);

      applyRevisionProgressPatch(problem, next);
      if (problem.status === "solved" && previousStatus !== "solved") {
        problem.solvedAt = toValidDate(next.solvedAt) ?? now;
      }
      if (problem.status === "revisit" && previousStatus !== "revisit") {
        problem.revisitAt = toValidDate(next.revisitAt) ?? now;
      }

      if (problem.status === "solved" && previousStatus !== "solved") {
        appendMemoryActivity(problem, "solved", problem.solvedAt ?? now, res.locals.studyTimeZone);
      }
      if (problem.status === "revisit" && previousStatus !== "revisit") {
        appendMemoryActivity(problem, "revisit", problem.revisitAt ?? now, res.locals.studyTimeZone);
      }

      problem.__v = (problem.__v??0)+1;
      memoryProblems[problemIndex] = problem;
      res.json({ problem: toMemoryProblemResponse(problem) });
      return;
    }

    const problem = await Problem.findById(req.params.id);
    if (!problem) {
      res.status(404).json({ message: "Problem not found" });
      return;
    }

      if (staleProblem(problem, next)) { res.status(409).json({ message: "Edit conflict. Your draft is retained. Compare the latest server copy before saving." }); return; }
    if (isVersionedBookmarkPatch(next)) {
      // Preserve sparse historical fields and keep note history and activity out of a star toggle.
      const saved = next.isPinned === problem.isPinned ? problem : await Problem.findOneAndUpdate(
        { _id: problem._id, __v: problem.__v ?? null, updatedAt: problem.updatedAt ?? null },
        { $set: { isPinned: next.isPinned }, $inc: { __v: 1 } },
        { returnDocument: "after" },
      );
      if (!saved) {
        res.status(409).json({ message: "The record changed. Refresh and try again." });
        return;
      }
      const detail = (await saved.populate("topic")).toObject();
      res.json({ problem: { ...detail, hasNotes: hasUserProblemNotes(detail) } });
      return;
    }
    if (confirmedStudyPatch(problem.toObject(),next)) {res.json({problem:await problem.populate("topic")});return;}
    const previousStatus = problem.status;
    const now = new Date();
    if (next.expectedVersion !== undefined || problem.__v === undefined) {
      problem.$where = { __v: problem.__v ?? null, updatedAt: problem.updatedAt ?? null };
    }

    // Validate topicId if provided — an invalid ObjectId would cause populate("topic")
    // to return null, silently corrupting the topic reference and crashing the client.
    if (next.topicId) {
      const topicExists = await Topic.findById(next.topicId).select("problemSet").lean<{ problemSet: string }>();
      if (topicExists) problem.problemSet = topicExists.problemSet || "set1";
      if (!topicExists) {
        res.status(400).json({ message: "Topic not found" });
        return;
      }
    }

    rememberStudyVersion(problem,next);
      Object.assign(problem, {
      title: next.title ?? problem.title,
      topic: next.topicId ?? problem.topic,
      roadmapSection: next.roadmapSection ?? problem.roadmapSection,
      platformName: next.platformName ?? problem.platformName,
      platformUrl: next.platformUrl ?? problem.platformUrl,
      difficulty: next.difficulty ?? problem.difficulty,
      status: next.status ?? problem.status,
      pattern: next.pattern ?? problem.pattern,
      rating: typeof next.rating === "number" ? next.rating : problem.rating,
      confidence: next.confidence === undefined ? problem.confidence : next.confidence,
      shortNote: next.shortNote ?? problem.shortNote,
      longNote: next.longNote ?? problem.longNote,
      codeSnippet: next.codeSnippet ?? problem.codeSnippet,
      codeSnippetLang: next.codeSnippetLang ?? problem.codeSnippetLang,
      mistakeLog: next.mistakeLog ?? problem.mistakeLog,
      mistakeTrigger: next.mistakeTrigger ?? problem.mistakeTrigger,
      mistakeReason: next.mistakeReason ?? problem.mistakeReason,
      mistakeFix: next.mistakeFix ?? problem.mistakeFix,
      invariant: next.invariant ?? problem.invariant,
      compareBruteForce: next.compareBruteForce ?? problem.compareBruteForce,
      compareOptimized: next.compareOptimized ?? problem.compareOptimized,
      compareWhyBetter: next.compareWhyBetter ?? problem.compareWhyBetter,
      prerequisites: Array.isArray(next.prerequisites) ? next.prerequisites : problem.prerequisites,
      tags: Array.isArray(next.tags) ? next.tags : problem.tags,
      priority: typeof next.priority === "number" ? next.priority : problem.priority,
      isPinned: typeof next.isPinned === "boolean" ? next.isPinned : problem.isPinned,
    });

    if (next.status !== undefined && next.status !== previousStatus) syncRevisionScheduleForStatus(problem, previousStatus, now, next.srsIntervals);

    applyRevisionProgressPatch(problem, next);
    if (problem.status === "solved" && previousStatus !== "solved") {
      problem.solvedAt = toValidDate(next.solvedAt) ?? now;
    }
    if (problem.status === "revisit" && previousStatus !== "revisit") {
      problem.revisitAt = toValidDate(next.revisitAt) ?? now;
    }

    if (problem.status !== previousStatus && isRevisionActiveStatus(problem.status)) {
      const occurredAt = problem.status === "solved" ? problem.solvedAt : problem.revisitAt;
      queueActivity(problem, problem.status, occurredAt ?? now, res.locals.studyTimeZone);
    }
    await problem.save();
    if (problem.pendingActivity?.length) await replayActivity(problem._id);

    const populated = await problem.populate("topic");
    res.json({ problem: populated });
  })
);

app.post(
  "/api/problems/:id/revision",
  asyncHandler(async (req, res) => {
    const now = new Date();
    // Accept the frontend's active SRS preset intervals so the server advances
    // the schedule using the same cadence the user has selected (standard/aggressive/relaxed).
    // Falls back to the default [1,3,7,14,30,60] schedule if not provided.
    const rawIntervals: unknown = req.body?.srsIntervals;
    const srsIntervals: number[] | undefined =
      Array.isArray(rawIntervals) &&
      rawIntervals.length > 0 &&
      rawIntervals.every((v) => typeof v === "number" && Number.isFinite(v) && v > 0)
        ? (rawIntervals as number[])
        : undefined;

    const { outcome, operationId, expectedRevisionCount, expectedLastRevisionAt } = req.body ?? {};
    const graded = outcome !== undefined || operationId !== undefined;
    if (graded && (!isReviewOutcome(outcome) || !isReviewOperationId(operationId) ||
      !Number.isSafeInteger(expectedRevisionCount) || expectedRevisionCount < 0 ||
      (expectedLastRevisionAt !== null &&
        (typeof expectedLastRevisionAt !== "string" || !toValidDate(expectedLastRevisionAt))))) {
      res.status(400).json({ message: "Invalid recall outcome or review identity." });
      return;
    }

    const inMemory = storageMode === "memory";
    const problem = inMemory
      ? memoryProblems.find((entry) => entry._id === req.params.id)
      : await Problem.findById(req.params.id);

    if (!problem) {
      res.status(404).json({ message: "Problem not found" });
      return;
    }

    const findOutcome = (record: { reviewOutcomes?: RecordedReviewOutcome<Date>[] }) =>
      graded ? record.reviewOutcomes?.find((entry) => entry.operationId === operationId) : undefined;

    const sendConfirmedReview = async (record: typeof problem) => {
      if (inMemory) {
        res.json({ problem: toMemoryProblemResponse(record) });
        return;
      }
      await replayActivity(record._id);
      res.json({ problem: await record.populate("topic") });
    };

    const previous = findOutcome(problem);
    if (previous) {
      if (previous.outcome === outcome) await sendConfirmedReview(problem);
      else res.status(409).json({ message: "This review already has a different recall outcome." });
      return;
    }

    const lastReviewedAt = toValidDate(problem.lastRevisionAt)?.toISOString() ?? null;
    const expectedAnchor = toValidDate(expectedLastRevisionAt)?.toISOString() ?? null;
    if (graded && ((problem.revisionCount ?? 0) !== expectedRevisionCount ||
      lastReviewedAt !== expectedAnchor)) {
      res.status(409).json({ message: "This review changed. Reopen the problem before recording a new outcome." });
      return;
    }

    if (!canCompleteRevisionToday(problem, now, res.locals.studyTimeZone)) {
      res.status(409).json({ message: "Revision already completed for this problem today or schedule is inactive." });
      return;
    }

    advanceRevisionSchedule(problem, now, srsIntervals);
    if (graded) {
      if (!problem.reviewOutcomes) problem.reviewOutcomes = [];
      problem.reviewOutcomes.push({ operationId, outcome, reviewedAt: now });
    }

    if (inMemory) {
      problem.updatedAt = now;
      appendMemoryActivity(problem, "revision", now, res.locals.studyTimeZone);
      problem.__v = (problem.__v ?? 0) + 1;
      await sendConfirmedReview(problem);
      return;
    }

    // The outcome, schedule and activity intent commit together on the problem.
    queueActivity(problem, "revision", now, res.locals.studyTimeZone);
    try {
      await problem.save();
    } catch (error) {
      if (!(graded && error instanceof mongoose.Error.VersionError)) throw error;
      // An identical in-flight retry can lose the version race after the first write commits.
      const current = await Problem.findById(problem._id);
      if (!current || findOutcome(current)?.outcome !== outcome) throw error;
      await sendConfirmedReview(current);
      return;
    }
    await sendConfirmedReview(problem);
  })
);

// Recalculate nextRevisionAt for all active revision problems using new SRS intervals.
// Called when the user switches SRS preset so existing schedules stay consistent.
app.post(
  "/api/problems/reschedule-all",
  asyncHandler(async (req, res) => {
    const rawIntervals: unknown = req.body?.srsIntervals;
    const srsIntervals: number[] | undefined =
      Array.isArray(rawIntervals) &&
      rawIntervals.length > 0 &&
      rawIntervals.every((v) => typeof v === "number" && Number.isFinite(v) && v > 0)
        ? (rawIntervals as number[])
        : undefined;

    if (!srsIntervals) {
      res.status(400).json({ message: "srsIntervals is required and must be a non-empty array of positive numbers" });
      return;
    }

    if (storageMode === "memory") {
      let count = 0;
      for (const problem of memoryProblems) {
        if (!isRevisionActiveStatus(problem.status)) continue;
        const lastRev = toValidDate(problem.lastRevisionAt);
        if (!lastRev) continue;
        const stage = Math.max(problem.revisionStage ?? 0, 0);
        if (stage >= srsIntervals.length) continue; // already complete
        const nextIntervalDays = srsIntervals[stage] ?? srsIntervals[srsIntervals.length - 1];
        if (problem.revisionCompletedAt || !problem.nextRevisionAt) continue;
        const nextDate=addDays(lastRev,nextIntervalDays);
        if (+problem.nextRevisionAt===+nextDate)continue;
        problem.__v=(problem.__v??0)+1;
        problem.nextRevisionAt = nextDate;
        problem.updatedAt = new Date();
        count++;
      }
      res.json({ rescheduled: count });
      return;
    }

    const problems = await Problem.find({
      status: { $in: ["solved", "revisit"] },
      lastRevisionAt: { $exists: true, $ne: null },
      revisionCompletedAt: { $exists: false },
      nextRevisionAt: { $exists: true, $ne: null },
    }).select("_id revisionStage lastRevisionAt nextRevisionAt");

    const writes = problems
      .map((problem) => {
        const stage = Math.max(problem.revisionStage ?? 0, 0);
        if (stage >= srsIntervals.length) return null;
        const lastRev = toValidDate(problem.lastRevisionAt);
        if (!lastRev) return null;
        const nextIntervalDays = srsIntervals[stage] ?? srsIntervals[srsIntervals.length - 1];
        const newNextRevisionAt = addDays(lastRev, nextIntervalDays);
        if (+problem.nextRevisionAt===+newNextRevisionAt)return null;
        return {
          updateOne: {
            filter: { _id: problem._id, lastRevisionAt: problem.lastRevisionAt, nextRevisionAt: problem.nextRevisionAt },
            update: { $set: { nextRevisionAt: newNextRevisionAt }, $inc: { __v: 1 } },
          },
        };
      })
      .filter(Boolean);

    const result = writes.length ? await Problem.bulkWrite(writes as Parameters<typeof Problem.bulkWrite>[0]) : null;
    if (result && result.matchedCount!==writes.length){res.status(409).json({message:"Some schedules changed during the update. Retry to finish applying the preset."});return;}
    res.json({ rescheduled: result?.modifiedCount ?? 0 });
  })
);

// Snooze a revision: push nextRevisionAt forward by N days without incrementing revisionCount.
app.post(
  "/api/problems/:id/snooze",
  asyncHandler(async (req, res) => {
    const days = req.body?.days ?? 1;
    const expected = req.body?.expectedNextRevisionAt;
    if (expected !== undefined && (typeof expected !== "string" || !Number.isFinite(Date.parse(expected)) || new Date(expected).toISOString() !== expected)) {
      res.status(400).json({message:"A saved ISO review date is required."});
      return;
    }
    const dateChanged = (due: unknown) => expected !== undefined && expected !== toValidDate(due)?.toISOString();

    if (storageMode === "memory") {
      const problem = memoryProblems.find((entry) => entry._id === req.params.id);
      if (!problem) {
        res.status(404).json({ message: "Problem not found" });
        return;
      }

      if (dateChanged(problem.nextRevisionAt)) {res.status(409).json({message:"Review date already changed. Refresh the queue."});return;}
      if ((!isRevisionActiveStatus(problem.status) && !hasHistoricalSchedule(problem)) || problem.revisionCompletedAt) {
        res.status(409).json({ message: "No active revision schedule." }); return;
      }
      const base = new Date(Math.max(Date.now(), toValidDate(problem.nextRevisionAt)?.getTime() ?? 0));
      problem.__v=(problem.__v??0)+1;
      problem.nextRevisionAt = addDays(base, days);
      problem.updatedAt = new Date();
      res.json({ problem: toMemoryProblemResponse(problem) });
      return;
    }

    const problem = await Problem.findById(req.params.id);
    if (!problem) {
      res.status(404).json({ message: "Problem not found" });
      return;
    }

    if (dateChanged(problem.nextRevisionAt)) {res.status(409).json({message:"Review date already changed. Refresh the queue."});return;}
      if ((!isRevisionActiveStatus(problem.status) && !hasHistoricalSchedule(problem)) || problem.revisionCompletedAt) {
        res.status(409).json({ message: "No active revision schedule." }); return;
      }
      const base = new Date(Math.max(Date.now(), toValidDate(problem.nextRevisionAt)?.getTime() ?? 0));
    problem.nextRevisionAt = addDays(base, days);
    try {
      await problem.save();
    } catch (err) {
      if (!(err instanceof mongoose.Error.VersionError)) throw err;
      res.status(409).json({message:"This problem changed. Refresh its review date."});
      return;
    }
    const populated = await problem.populate("topic");
    res.json({ problem: populated });
  })
);

app.delete(
  "/api/problems/:id",
  asyncHandler(async (req, res) => {
    if (storageMode === "memory") {
      const nextProblems = memoryProblems.filter((entry) => entry._id !== req.params.id);
      if (nextProblems.length === memoryProblems.length) {
        res.status(404).json({ message: "Problem not found" });
        return;
      }

      const removed = memoryProblems.find(p=>p._id===req.params.id)!;
      memoryArchives.push({_id:crypto.randomUUID(), originalId:removed._id, deletedAt:new Date(), document:{...removed,topic:removed.topic._id}});
      memoryProblems = nextProblems;
      res.json({ message: "Problem deleted" });
      return;
    }

    await replayActivity(req.params.id);
    const toDelete = await Problem.findById(req.params.id).select("+challengeSessions").populate("topic").lean<{ _id: unknown; __v?: number | null }>();
    if (!toDelete) {
      res.status(404).json({ message: "Problem not found" });
      return;
    }

    // Archive full problem document before deletion — allows manual recovery.
    const archiveId=new mongoose.Types.ObjectId(crypto.createHash("sha256").update(JSON.stringify(toDelete)).digest().subarray(0,12));
    await DeletedProblem.updateOne({_id:archiveId},{$setOnInsert:{
        originalId: String(req.params.id),
        deletedAt: new Date(),
        document: toDelete,
      }},{upsert:true});
    const version = toDelete.__v === undefined ? { $exists: false } : toDelete.__v;
    const deleted = await Problem.deleteOne({ _id: toDelete._id, __v: version, "pendingActivity.0":{$exists:false} });
    if (!deleted.deletedCount) {
      res.status(409).json({ message: "The problem changed. Refresh before deleting it." });
      return;
    }
    // Keep activity for exact-ID restoration. List reads omit archived parents.

    res.json({ message: "Problem deleted" });
  })
);

app.get(
  "/api/general-notes",
  asyncHandler(async (req, res) => {
    const search = normalizeSearch(req.query.search);
    const category = normalizeSearch(req.query.category);
    const tag = normalizeSearch(req.query.tag);

    if (storageMode === "memory") {
      let filtered = memoryGeneralNotes.filter(n => !n.deletedAt).map(({history: _history,...note}) => note);
      if (category && category !== "all") {
        filtered = filtered.filter((n) => n.category === category);
      }
      if (tag && tag !== "all") {
        filtered = filtered.filter((n) => n.tags.includes(tag));
      }
      if (search) {
        const query = search.toLowerCase();
        filtered = filtered.filter((n) =>
          [n.title, n.summary, n.content, ...n.tags, ...(n.keyTakeaways ?? [])]
            .join(" ")
            .toLowerCase()
            .includes(query)
        );
      }
      filtered.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
      await privateJson(req,res,{ notes: filtered });
      return;
    }

    const filter: Record<string, unknown> = {};
    if (category && category !== "all") {
      filter.category = category;
    }
    if (tag && tag !== "all") {
      filter.tags = tag;
    }
    if (search) {
      filter.$text = { $search: search };
    }

    const notes = await GeneralNoteModelExport.find({ ...filter, deletedAt: null }).select("-history").sort({ isPinned: -1, updatedAt: -1 });
    await privateJson(req,res,{ notes });
  })
);

app.post(
  "/api/general-notes",
  asyncHandler(async (req, res) => {
    const body = req.body;
    if (!body.title) {
      res.status(400).json({ message: "Title is required" });
      return;
    }

    if (body.learningItem !== undefined && !isLearningReference(body.learningItem)) {
      res.status(400).json({ message: "Unknown lesson identity." }); return;
    }
    const clientId = body.clientId;
    if (clientId !== undefined && (typeof clientId !== "string" || !/^[a-f0-9]{24}$/.test(clientId))) {
      res.status(400).json({message:"Invalid note identity."}); return;
    }
    const acknowledgeCreation = (existing: GeneralNote) => {
      if (existing.deletedAt || (existing.__v ?? 0) > 0 || existing.creationHash !== noteCreationHash(body))
        res.status(409).json({ message: "This note identity is already used. Save a copy." });
      else res.json({ note: existing });
    };
    if (clientId) {
      const existing = storageMode === "memory" ? memoryGeneralNotes.find(n => n._id === clientId) :
        await GeneralNoteModelExport.findById(clientId).select("-history").lean<GeneralNote>();
      if (existing) { acknowledgeCreation(existing); return; }
    }

    if (storageMode === "memory") {
      const newNote: GeneralNote = {
        _id: clientId ?? crypto.randomUUID(),
        creationHash: clientId ? noteCreationHash(body) : undefined,
        ...(body.learningItem ? { learningItem: body.learningItem } : {}),
        title: body.title,
        category: body.category || "Algorithmic Patterns",
        summary: body.summary || "",
        content: body.content || "",
        keyTakeaways: body.keyTakeaways || [],
        mistakesToAvoid: body.mistakesToAvoid || [],
        codeSnippets: body.codeSnippets || [],
        tags: body.tags || [],
        importance: body.importance || "Important",
        isPinned: Boolean(body.isPinned),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      memoryGeneralNotes = [newNote, ...memoryGeneralNotes];
      res.json({ note: newNote });
      return;
    }

    // Build document from whitelisted fields only — do NOT pass raw body to create()
    // to prevent mass assignment (e.g. client setting arbitrary _id or timestamps).
    const note = await GeneralNoteModelExport.create({
      ...(clientId ? { _id:clientId, creationHash:noteCreationHash(body) } : {}),
      ...(body.learningItem ? { learningItem: body.learningItem } : {}),
      title: body.title,
      category: body.category || "Algorithmic Patterns",
      summary: body.summary || "",
      content: body.content || "",
      keyTakeaways: Array.isArray(body.keyTakeaways) ? body.keyTakeaways : [],
      mistakesToAvoid: Array.isArray(body.mistakesToAvoid) ? body.mistakesToAvoid : [],
      codeSnippets: Array.isArray(body.codeSnippets) ? body.codeSnippets : [],
      tags: Array.isArray(body.tags) ? body.tags : [],
      importance: body.importance || "Important",
      isPinned: Boolean(body.isPinned),
    }).catch(async (error: unknown) => {
      if (!clientId || (error as { code?: number }).code !== 11000) throw error;
      const existing = await GeneralNoteModelExport.findById(clientId).select("-history").lean<GeneralNote>();
      if (!existing) throw error;
      acknowledgeCreation(existing);
      return null;
    });
    if (note) res.json({ note });
  })
);

const noteFields = ["title","category","summary","content","keyTakeaways","mistakesToAvoid","codeSnippets","tags","importance","isPinned"] as const;
function noteCreationHash(body: GeneralNote) { return crypto.createHash("sha256").update(JSON.stringify({ ...noteSnapshot(body), learningItem: body.learningItem })).digest("hex"); }
function noteSnapshot(note: GeneralNote) {
  return Object.fromEntries(noteFields.map(field => [field, note[field]]));
}
app.get("/api/general-notes/:id/history", asyncHandler(async (req,res) => {
  const note = storageMode === "memory" ? memoryGeneralNotes.find(n => n._id === req.params.id) :
    await GeneralNoteModelExport.findById(req.params.id).select("history").lean<GeneralNote>();
  if (!note) { res.status(404).json({message:"Note not found"}); return; }
  res.json({history: note.history ?? []});
}));
app.patch("/api/general-notes/:id", asyncHandler(async (req,res) => {
  const memory = storageMode === "memory";
  const note = memory ? memoryGeneralNotes.find(n => n._id === req.params.id) :
    await GeneralNoteModelExport.findById(req.params.id);
  if (!note || note.deletedAt) { res.status(404).json({message:"Note not found"}); return; }
  const patch = Object.fromEntries(noteFields.filter(k => k in req.body).map(k => [k, req.body[k]]));
  if (!Object.keys(patch).length) { res.status(400).json({message:"No editable fields."}); return; }
  if (req.body.expectedVersion !== undefined && req.body.expectedVersion !== (note.__v ?? 0)) {
    res.status(409).json({message:"Edit conflict. Save a copy or compare the server version."}); return;
  }
  const old = memory ? note : note.toObject();
  const history = [...(old.history ?? []), {at: old.updatedAt ?? new Date(), fields:noteSnapshot(old)}].slice(-5);
  Object.assign(note,patch,{history});
  if (memory) { note.__v = (note.__v ?? 0) + 1; note.updatedAt = new Date(); }
  else await note.save();
  const {history: _history,...result} = memory ? note : note.toObject();
  res.json({note:result});
}));
app.delete("/api/general-notes/:id", asyncHandler(async (req,res) => {
  const note = storageMode === "memory" ? memoryGeneralNotes.find(n => n._id === req.params.id) :
    await GeneralNoteModelExport.findById(req.params.id);
  if (!note || note.deletedAt) { res.status(404).json({message:"Note not found"}); return; }
  note.deletedAt = new Date();
  if (storageMode === "mongo") await note.save();
  res.json({message:"Note archived"});
}));

app.get("/api/archives",asyncHandler(async (_req,res)=>{
  const notes=storageMode==="mongo"?await GeneralNoteModelExport.find({deletedAt:{$ne:null}}).select("title deletedAt").lean():memoryGeneralNotes.filter(n=>n.deletedAt);
  const problems=storageMode==="mongo"?await DeletedProblem.find().select("originalId deletedAt document.title").sort({deletedAt:-1}).lean():memoryArchives;
  res.json({records:[...notes.map(n=>({id:n._id,title:n.title,at:n.deletedAt,type:"note"})),...problems.map(a=>({id:a._id,title:a.document.title,at:a.deletedAt,type:"problem"}))]});
}));
app.post("/api/archives/:type/:id/restore",asyncHandler(async(req,res)=>{
  const {id,type}=req.params;
  if(type==="note"){
    const note=storageMode==="mongo"?await GeneralNoteModelExport.findById(id):memoryGeneralNotes.find(n=>n._id===id);
    if(!note?.deletedAt){res.status(404).json({message:"Archived note unavailable."});return;}
    note.deletedAt=undefined;
    if(storageMode==="mongo")await note.save();else note.__v=(note.__v??0)+1;
  }else if(type==="problem"){
    if(storageMode==="mongo")await inSnapshot(async session=>{
      const archive=await DeletedProblem.findById(id).session(session).lean<any>();
      if(!archive?.document?._id)throw new BackupError("Archive lacks the original document identity.",409);
      const doc={...archive.document,topic:archive.document.topic?._id??archive.document.topic};
      if(!await Topic.exists({_id:doc.topic}).session(session))throw new BackupError("Original topic unavailable.",409);
      await Problem.collection.insertOne(doc,{session});await DeletedProblem.deleteOne({_id:id},{session});
    });
    else{
      const idx=memoryArchives.findIndex(a=>a._id===id);const doc=memoryArchives[idx]?.document;
      if(!doc||memoryProblems.some(p=>p._id===doc._id))throw new BackupError("Problem already exists or archive is unavailable.",409);
      memoryProblems.push({...doc,topic:memoryTopicsById.get(doc.topic)});memoryArchives.splice(idx,1);
    }
  }else{res.sendStatus(404);return;}
  res.json({restored:true});
}));
let memoryStudyPreferences: StoredStudyPreferences | null = null;

function loadStudyPreferences(): Promise<StoredStudyPreferences | null> {
  return storageMode === "mongo"
    ? StudyPreferenceModel.findById(studyPreferencesId).lean().exec()
    : Promise.resolve(memoryStudyPreferences);
}

app.get("/api/study-preferences", asyncHandler(async (_req, res) => {
  res.json({ preferences: await loadStudyPreferences() });
}));

app.put("/api/study-preferences", asyncHandler(async (req, res) => {
  const { expectedVersion, values } = req.body ?? {};
  if (!(expectedVersion === null || validPreferenceVersion(expectedVersion)) || !validStudyPreferences(values)) {
    res.status(400).json({ message: "Invalid study preferences or revision." });
    return;
  }
  const current = await loadStudyPreferences();
  if (current && sameStudyPreferences(current, values)) {
    res.json({ preferences: current });
    return;
  }
  const conflict = () => res.status(409).json({ message: "Study settings changed on another device. Review the latest values." });
  if ((current?.version ?? null) !== expectedVersion) { conflict(); return; }

  const next = { ...preferenceValues(values), _id: studyPreferencesId, version: crypto.randomUUID() } as const;
  if (storageMode === "memory") {
    if ((memoryStudyPreferences?.version ?? null) === expectedVersion)
      memoryStudyPreferences = next;
    if (memoryStudyPreferences && sameStudyPreferences(memoryStudyPreferences, values))
      res.json({ preferences: memoryStudyPreferences });
    else conflict();
    return;
  }

  const saved = current
    ? await StudyPreferenceModel.findOneAndUpdate(
      { _id: studyPreferencesId, version: expectedVersion }, { $set: { ...preferenceValues(next), version: next.version } }, { returnDocument: "after", runValidators: true },
    ).lean()
    : await StudyPreferenceModel.create(next).catch((error: unknown) => {
      if ((error as { code?: number }).code === 11000) return null;
      throw error;
    });
  if (saved) { res.json({ preferences: saved }); return; }
  const latest = await loadStudyPreferences();
  if (latest && sameStudyPreferences(latest, values)) res.json({ preferences: latest });
  else conflict();
}));

const memoryLearning = new Map<LearningReference, LearningRecord>();
const learningRecord = (ref: LearningReference) =>
  storageMode === "memory" ? memoryLearning.get(ref) ?? null : LearningModel.findById(ref).lean();

// The library requests only recorded activity. A subject includes its unstarted topics. Keep answers, disclosure flags and rubrics in their engines.
app.get("/api/continuation", asyncHandler(async (_req,res)=>{
  res.set("Cache-Control","private, no-store").json(positionSnapshot(await loadPosition(storageMode==="memory")));
}));
app.put("/api/continuation", asyncHandler(async (req,res)=>{
  const mem=storageMode==="memory";
  const {expected,place}=req.body ?? {};
  const position=positionFor(place);
  if (!req.get(recoveryScopeHeader) || !position || !(expected===null || validPreferenceVersion(expected))) {
    res.status(400).json({message:"Unsupported learning position. Choose another lesson."}); return;
  }
  if (position.hash.startsWith("#learn/interview/")) {
    const id=position.hash.split("/")[3];
    const record=mem ? memoryInterviews.get(id) : await InterviewModel.findById(id).select("content").lean();
    if (record?.content!==position.edition) {res.status(400).json({message:"Interview unavailable."}); return;}
  }
  if (position.attempt) {
    const record=mem ? memoryLearning.get(position.edition as LearningReference) :
      await LearningModel.findById(position.edition).select("attempts.operationId attempts.exerciseId attempts.seed").lean();
    if (!record?.attempts.some(a=>a.operationId===position.attempt && position.hash.endsWith("/"+a.exerciseId+"/"+a.seed))) {
      res.status(400).json({message:"Attempt unavailable."}); return;
    }
  }
  const result=await savePosition(mem,expected,position);
  if (!result) {res.status(409).json({message:"Learning position changed elsewhere."});return;}
  res.set("Cache-Control","private, no-store").json(positionSnapshot(result));
}));

// Disclosure follows a confirmed event. All edits use the same Java lesson revision.
app.route("/api/learning/java-equality@1/lab/:task")
  .get(asyncHandler(keyActivity)).post(asyncHandler(keyActivity));
async function keyActivity(req:express.Request,res:express.Response) {
  const task=keyTask(req.params.task);
  if (!task) {res.status(404).json({message:"Unknown activity."});return;}
  const memory=storageMode==="memory";
  const record=task[3]!=="assessment" ? undefined : memory ? memoryTheory.get("flow.keys@1") :
    await TheoryProgress.findById("flow.keys@1").select("_id pilot").lean<TheoryRecord>();
  const now=Date.now();
  const ref=javaEqualityRef;
  let current=memory ? memoryLearning.get(ref) ?? null : await learningRecord(ref);
  const missed=eligibleForRepair(record??undefined,now,current?.keyWork);
  try {
    if (req.method==="POST") {
      const {input,expected}=req.body ?? {};
      if (input?.id!==task[0]) throw new LearningError("Check the selected activity.",400);
      const next=recordKeyWork(current,input,expected,now,missed);
      if (current!==next) {
        if (memory) memoryLearning.set(ref,next);
        else {
          const saved=current ? await LearningModel.findOneAndUpdate({_id:ref,version:current.version},
            {$set:{version:next.version},$push:{keyWork:next.keyWork!.at(-1)}},{returnDocument:"after"}).lean()
            : await LearningModel.create(next).catch((e:unknown)=>{
              if ((e as {code?:number}).code===11000) return null;
              throw e;
            });
          if (!saved) throw new LearningError("Another device saved work. Compare your draft before retrying.",409);
        }
        current=next;
      }
    }
    res.set("Cache-Control","private, no-store").json(keyView(task[0],current,now,missed));
  } catch (error) {
    if (!(error instanceof LearningError)) throw error;
    res.status(error.status).json({message:error.message});
  }
}

app.get("/api/learning/journey/:area", asyncHandler(async (req, res) => {
  const { journey } = await import("./learning/catalog.js");
  const subject = journey.subjects.find(s => s.id === req.params.area);
  if (!subject && req.params.area !== "all") { res.status(404).json({ message: "Unknown subject." }); return; }
  const topics = subject ? subject.modules.flatMap(m => m.topics) : [...journey.topics.values()];
  const prerequisites = subject?.id === "java" || subject?.id === "oop"
    ? journey.path(topics.flatMap(t=>t.prereqs)).map(id=>journey.topics.get(id)!).filter(t=>t.subject!==subject.id)
    : [];
  const summarized = [...topics,...prerequisites];
  const ids = summarized.map(t => t.edition);
  const [records, written, attempts, goals] = await Promise.all([
    storageMode === "memory" ? ids.flatMap(id => memoryTheory.get(id) ?? [])
      : TheoryProgress.find({ _id: { $in: ids } }).select(["_id", ...["initial","repair","delayed","reassessment","retention"].flatMap(stage=>["at","caseVersion","first.prediction","first.mechanism","first.assisted"].map(field=>"pilot."+stage+"."+field))].join(" ")).lean<TheoryRecord[]>(),
    subject && subject.id !== "java" ? null : storageMode === "memory" ? memoryLearning.get(javaEqualityRef) ?? null
      : LearningModel.findById(javaEqualityRef).select("_id attempts.exerciseId attempts.seed attempts.at attempts.evidence nextReviewAt keyWork.id keyWork.at keyWork.kind keyWork.verdict").lean<LearningRecord>(),
    storageMode==="memory" ? memoryHub.get("bank") :
      HubModel.findById("bank").select("sql.id postgres code").lean<Pick<Hub,"sql"|"postgres"|"code">>(),
    subject ? undefined : loadCareerState().then(s=>s?.roadmap),
  ]);
  const sqlTopics=new Set(attempts?.sql?.map(a=>inventory.get(a.id)?.topic));
  const databaseEvidence = dbSignals(attempts?.postgres,draftScope);
  const implementationEvidence = signals(attempts?.code,draftScope);
  for(const activity of databaseEvidence)if(activity.runs)sqlTopics.add(activity.topic);
  const now = Date.now();
  const byEdition = new Map(records.map(r => [r._id, r]));
  const practical = [...databaseEvidence,...implementationEvidence];
  const summaries = Object.fromEntries(summarized.flatMap(t => {
    const status = topicProgress(t, byEdition.get(t.edition), written, now,practical);
    if(sqlTopics.has(t.id)) status.practiced=true;
    return subject || status.practiced || status.revisionDue ? [[t.id, status]] : [];
  }));
  await privateJson(req,res,{ summaries,...(goals?{focus:goals.focus,diagnostic:goals.diagnostic}:{}) });
}));

app.get("/api/learning", asyncHandler(async (_req, res) => {
  const records = storageMode === "memory" ? [...memoryLearning.values()]
    : await LearningModel.find({ _id: { $in: learningReferences }, nextReviewAt: { $ne: null } }).select("_id nextReviewAt").lean();
  const summaries = Object.fromEntries(records.flatMap(({ _id, nextReviewAt }) => nextReviewAt ? [[_id, nextReviewAt]] : []));
  res.set("Cache-Control", "private, no-store").json({ summaries });
}));

app.get("/api/learning/:ref", asyncHandler(async (req, res) => {
  const ref = req.params.ref;
  if (!isLearningReference(ref)) { res.status(404).json({ message: "Unknown lesson version." }); return; }
  if (req.query.summary === "1") {
    const summary = storageMode === "memory" ? memoryLearning.get(ref)
      : await LearningModel.findById(ref).select("nextReviewAt version").lean();
    res.json({ summary: summary ? { nextReviewAt: summary.nextReviewAt, version: summary.version } : null });
    return;
  }
  res.json(lessonResponse(ref, await learningRecord(ref)));
}));
app.post("/api/learning/:ref/:action", asyncHandler(async (req, res) => {
  const { ref, action } = req.params;
  if (!isLearningReference(ref) || (action !== "attempt" && action !== "review")) {
    res.status(404).json({ message: "Unknown lesson action or version." }); return;
  }
  const input: unknown = req.body;
  if (action === "attempt" ? !validAttemptInput(input, ref) : !validReviewInput(input)) {
    res.status(400).json({ message: "Check the exercise answer or review selection." }); return;
  }
  const now = new Date();
  try {
    for (let retry = 0; retry < 6; retry++) {
      const current = storageMode === "memory" ? memoryLearning.get(ref) ?? null : await learningRecord(ref);
      const next = recordLearning(current, action, input as Parameters<typeof recordLearning>[2], now, res.locals.studyTimeZone, ref);
      if (next === current) { res.json(lessonResponse(ref, current)); return; }
      if (storageMode === "memory") {
        memoryLearning.set(ref, next);
        res.json(lessonResponse(ref, next)); return;
      }
      const saved = current
        ? await LearningModel.findOneAndUpdate({ _id: ref, version: current.version }, {
          $set: { version: next.version, attempts: next.attempts, reviews: next.reviews, nextReviewAt: next.nextReviewAt,
            nextReviewAttemptId: next.nextReviewAttemptId },
        }, { returnDocument: "after" }).lean()
        : await LearningModel.create(next).catch((error: unknown) => {
          if ((error as { code?: number }).code === 11000) return null;
          throw error;
        });
      if (saved) { res.json(lessonResponse(ref, saved)); return; }
    }
    throw new LearningError("Study evidence changed in another session. Retry the same submission.", 409);
  } catch (error) {
    if (!(error instanceof LearningError)) throw error;
    res.status(error.status).json({ message: error.message });
  }
}));

app.use("/api/interviews", interviewRoutes(() => storageMode === "memory"));
app.use("/api/dsa-evidence/mixed",mixedRoutes(()=>storageMode==="memory"));
app.use("/api/engineering",engineeringRoutes(()=>storageMode==="memory"));
app.use("/api/theory", theoryRoutes(() => storageMode === "memory"));

async function workspaceEvidence(withNotes = false){
 const mem=storageMode==="memory";
 const [problems,java,theory,interviews,preferences]=await Promise.all([
   loadDsaEvidence(withNotes), mem?[...memoryLearning.values()]:LearningModel.find().select("-attempts.answer -keyWork.text -keyWork.log").lean<LearningRecord[]>(),
   mem?[...memoryTheory.values()]:TheoryProgress.find().lean().then(rows=>rows.map(withTheoryMaps)),
   mem?[...memoryInterviews.values()]:InterviewModel.find().select("-writes.answer").lean<InterviewRecord[]>(),loadStudyPreferences(),
 ]);
 return {problems,java,theory,interviews,preferences};
}

async function loadCareerState() {
  const journal = storageMode === "memory" ? memoryCareer.get("career@1") : await Career.findById("career@1").lean<Journal>();
  return journal ? replayCareer(journal) : undefined;
}

async function tutorEvidence(loadedCareer?: Promise<CareerState>, withNotes = false) {
  const since=new Date(Date.now()-8*86400000);
  const mem=storageMode==="memory";
 const [position,hub,input, career, recent, events] = await Promise.all([loadPosition(mem),
    mem?memoryHub.get("bank")??null:HubModel.findById("bank").select("sql.id sql.at sql.operation marks.id marks.mistake run code postgres").lean<Hub>(),workspaceEvidence(withNotes),
    loadedCareer ?? loadCareerState(),
    storageMode==="memory"?memoryActivities.filter(a=>a.occurredAt>=since).map(a=>({problem:a.problemId,kind:a.kind,occurredAt:a.occurredAt})):
    Activity.find({ occurredAt: { $gte: since } })
      .select("-_id problem kind occurredAt").batchSize(evidenceBatchSize)
      .lean<{ problem: unknown; kind: string; occurredAt: Date }[]>(),
    storageMode === "memory"
    ? memoryActivities.map(event => ({ _id: event.problemId, at: event.occurredAt }))
    : Activity.aggregate<{ _id: unknown; at: Date }>([
      { $sort: { problem: 1, occurredAt: -1 } },
      { $group: { _id: "$problem", at: { $first: "$occurredAt" } } },
    ]).option({ batchSize: evidenceBatchSize })]);
  const historicalActivity = events.map(event => ({ id: String(event._id), at: new Date(event.at).toISOString() }))
    .sort((a,b) => a.at.localeCompare(b.at));
  const known=new Set(input.problems.map(p=>String(p._id)));
  const weekActivity=recent.filter(a=>a.kind!=="revisit"&&known.has(String(a.problem))).map(a=>({id:String(a.problem),kind:a.kind,at:new Date(a.occurredAt).toISOString()}));
  return { ...input, historicalActivity, weekActivity, sqlWork:dbSignals(hub?.postgres,draftScope),implementations:signals(hub?.code,draftScope),career:career??blankCareer(),daily:{position:positionSnapshot(position).position,hub},cursorSnapshot:positionSnapshot(position) };
}
// A read-only projection over the source engines. Scoped history reads never include open interview packets.
app.use("/api/postgres",postgres(()=>storageMode==="memory",draftScope,!config.hosted&&!config.demo&&(!config.mongoUri||/^mongodb:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//.test(config.mongoUri))));
app.use("/api/code",execution(()=>storageMode==="memory",draftScope,!config.hosted&&!config.demo&&(!config.mongoUri||/^mongodb:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\//.test(config.mongoUri)),async(id,mem)=>{
 const [ref,exercise]=javaPilots.find(p=>p[0]===id)![2].split("/");
 const lesson=id==="build"||id==="solo"?javaEqualityRef:ref;
 if(!isLearningReference(lesson))return false;
 const row=mem?memoryLearning.get(lesson):await LearningModel.findById(lesson).select("attempts.exerciseId keyWork.id keyWork.kind keyWork.help").lean<LearningRecord>();
 return !!row?.keyWork?.some(x=>x.id===id&&(x.kind==="hint"||x.kind==="reveal"||x.kind==="report"||x.help))||!!row?.attempts.some(a=>a.exerciseId===exercise);
},undefined,async topic=>(await loadCareerState())?.rounds.slice().reverse().find(r=>(r.defense?.external||(topic.startsWith("frontend:")&&r.defense))&&r.ids[0]===topic),async()=> (await loadCareerState())?.engagements?.dispatch?.notes.length??0));
function publicHub(state:Hub|null) {
  if(!state) return null;
  const {_id,marks,version,focus,run}=state;
  return {_id,marks,version,focus,run};
}
app.get("/api/practice/sql",asyncHandler(async(req,res)=>{
  const id=req.query.id;
  const card=typeof id==="string" && sqlCard(id,await loadHub(storageMode==="memory"));
  if(!card){res.status(404).json({message:"Unknown practice exercise."});return;}
  res.set("Cache-Control","private, no-store").json(card);
}));
app.get("/api/practice",asyncHandler(async(req,res)=>{
  res.set("Cache-Control","private, no-store");
  const id=req.query.question;
  const selected=typeof id==="string"?inventory.get(id):undefined;
  if(id!==undefined && !selected) {res.status(404).json({message:"Unknown question edition."});return;}
  const mem=storageMode==="memory";
  const engine=selected?.engine;
  const want=(...engines:string[])=>!engine || engines.includes(engine);
  const javaRef=selected?.engine==="key"?javaEqualityRef:selected?.id.split("/")[0];
  const theoryRef=engine==="transfer" || engine==="engineering"?selected?.family:
    engine==="episode"?selected?.id.split("/")[0]:undefined;
  const interviewIds=selected?[selected.id,...(selected.aliases??[])].map(s=>s.split("/")[1]):[];
  const queryStart=performance.now();
  const [java,theory,interviews,career,tutor,state]=await Promise.all([
    !want("lesson","key")?[]:mem?[...memoryLearning.values()]:
      LearningModel.find(selected?{_id:javaRef as LearningReference}:{}).select(selected?"":"-attempts.answer -keyWork.text -keyWork.log").lean<LearningRecord[]>(),
    !want("transfer","visual","episode","engineering")?[]:mem?[...memoryTheory.values()].filter(r=>!r.mixed):
      TheoryProgress.find({mixed:{$exists:false},...(theoryRef?{_id:theoryRef as TheoryRecord["_id"]}:engine==="visual"?{"visual.edition":selected!.id.split("/")[0] as import("./theory/visualRecall.js").RecallEdition}:{})})
        .select(selected?"":"-lab.journal -pilot.repair.first.explanation -pilot.initial.first.explanation -pilot.delayed.first.explanation -pilot.reassessment.first.explanation -pilot.retention.first.explanation")
        .lean().then(rows=>rows.map(withTheoryMaps)),
    !want("interview","lesson")?[]:mem?[...memoryInterviews.values()]:
      InterviewModel.find({completion:{$ne:null},content:{$ne:dsaInterviewRef},...(selected?{questionIds:{$in:interviewIds}}:{})})
        .select(selected?"":"-writes").lean<InterviewRecord[]>(),
    want("career","decision","external")?loadCareerState():undefined,
    !selected?[]:mem?[...memoryTutor.values()]:TutorSession.find({"items.key":{$in:studyKeys(selected)}})
      .select("items").lean<TutorRecord[]>(),
    selected && !javaPilots.some(p=>p[2]===selected.id.replace(/^((?:pattern|ui)-.+)\/debug$/,"$1/write")) && engine!=="sql" && engine!=="orm" && engine!=="spring" && engine!=="systems" && engine!=="frontend" && engine!=="delivery" && engine!=="architecture" && engine!=="pattern"?null:loadHub(mem),
  ]);
  const loaded=performance.now();
  res.append("Server-Timing","queries;dur="+(loaded-queryStart).toFixed(1));
  const {history,...summary}=practiceEvidence({java,theory,career,interviews,preferences:null,problems:[]},tutor,new Date(),selected?.id,state?.sql);
  for(const b of dbBooks(state?.postgres)){
    const task=dbTasks.find(t=>t.id===b.id)!;
    if(selected&&task.question!==selected.id)continue;
    for(const a of dbHistory(b,draftScope)){
      const counted=a.mode==="submit"&&!["offline","cancelled"].includes(a.result.status);
      const label="PostgreSQL · "+task.title+" · "+a.mode+(a.assisted?" · assisted":"");
      if(selected)history.push({source:a.op,at:a.at,label,outcome:a.result.status,counted});
      else if(counted){
        const status=summary.status[task.question]??={count:0};status.count++;status.seen=true;
        if(!status.last||a.at>status.last){
          status.last=a.at;status.outcome=a.result.status;
          if(a.result.status!=="passed")status.weak=status.incorrect=true;
        }
      }
    }
  }
  history.sort((a,b)=>(b.at??"").localeCompare(a.at??""));
  const codeBooks=books(state?.code);
  if (!selected) for (const track of practicalTracks) {
    const ranking = practicalTrackProgress(codeBooks,draftScope,track);
    const states = [
      [track.transfer,ranking.original ? undefined : "Pass the original exercise first.",undefined],
      [track.delayed,!ranking.due ? "Pass the changed exercise independently first."
        : ranking.due>Date.now() ? "Available after the scheduled delay." : undefined,ranking.due],
    ] as const;
    for (const [code,lock,due] of states) {
      const id = advancedJavaPilots.find(p=>p[0]===code)![2];
      if (lock || due) {
        const status=summary.status[id]??={count:0};
        if (lock) status.lock=lock;
        if (due && due>Date.now()) status.due=new Date(due).toISOString();
      }
    }
  }
  if(!selected) for(const book of codeBooks){
    const question=javaPilots.find(p=>p[0]===book.id)![2];
    if(!inventory.has(question))continue;
    const status=summary.status[question]??={count:0};
    status.seen=true;
    for(const a of book.history){
      if(a.mode!=="submit"||["cancelled","infrastructure"].includes(a.result.status)||!trusted(draftScope,book.id,a))continue;
      status.count++;
      if(!status.last||a.at>status.last){
        status.last=a.at;
        status.outcome=codeLabels[a.result.status];
        if(a.result.status!=="accepted")status.weak=status.incorrect=true;
      }
    }
  }
  for(const pilot of javaPilots.filter(p=>p[2]===selected?.id.replace(/^((?:pattern|ui)-.+)\/debug$/,"$1/write"))){
    const book=codeBooks.find(b=>b.id===pilot[0]);
    for(const a of book?.history??[]){
      if(trusted(draftScope,pilot[0],a))history.push({source:a.op,at:a.at,label:(pilot[1].startsWith("frontend:")?"Chromium · ":pilot[1].startsWith("spring:")?"Spring Boot · ":pilot[1].startsWith("hibernate:")?"Hibernate · ":"Java 21 · ")+pilot[3]+" · "+a.mode+(a.assisted?" · assisted":""),outcome:codeLabels[a.result.status],counted:a.mode==="submit"&&!["cancelled","infrastructure"].includes(a.result.status)});
    }
    history.sort((a,b)=>(b.at??"").localeCompare(a.at??""));
  }
  res.append("Server-Timing","evidence;dur="+(performance.now()-loaded).toFixed(1));
  if(selected) res.json({history});
  else await privateJson(req,res,{...summary,state:publicHub(state)});
}));
app.post("/api/practice",asyncHandler(async(req,res)=>{
  const mem=storageMode==="memory";
  const state=await loadHub(mem);
  const {expected,command}=req.body??{};
  if(command?.action==="sql") {
    const previous=state?.sql?.find(a=>a.operation===command.operation);
    if(previous && previous.id===command.id && previous.answer===command.answer) {
      res.set("Cache-Control","private, no-store").json(sqlCard(previous.id,state));return;
    }
    if((state?.sql?.length??0)>=500){res.status(409).json({message:"Saved written practice is full. Keep your local copy."});return;}
  }
  const conflict=()=>res.status(409).json({message:"Practice changed on another device. Reload saved work before trying again."});
  if((state?.version??null)!==expected) {conflict();return;}
  const next=changeHub(state,command);
  if(!next) {res.status(400).json({message:"Check the question or current session before continuing."});return;}
  if(!await commitHub(mem,expected,next)) {conflict();return;}
  res.set("Cache-Control","private, no-store").json(command.action==="sql"?sqlCard(command.id,next):publicHub(next));
}));

app.use("/api/career",careerRoutes(()=>storageMode==="memory",tutorEvidence));
app.get("/api/knowledge",asyncHandler(async(req,res)=>{
 res.set("Cache-Control","private, no-store");
 const q=req.query;
 if(Object.entries(q).some(([key,value])=>!["id","subject","q","filter","page","offset","reminders"].includes(key)||typeof value!=="string"||value.length>140||(["page","offset","reminders"].includes(key)&&!/^\d{1,6}$/.test(value)))){
   res.status(400).json({message:"Invalid map selection."});return;
 }
 const mem=storageMode==="memory";
 const [evidence,history]=await Promise.all([tutorEvidence(undefined,true),
 mem?[...memoryTutor.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,50):TutorSession.find().sort({updatedAt:-1}).limit(50).select("items").lean<TutorRecord[]>()]);
 // One shared problem projection avoids a second full scan and topic population.
 const notes = evidence.problems as (NoteSource & {_id:unknown})[];
 // Seed explanations are supplied by the curriculum. Compare locally and pass only edited note IDs.
 const noteIds = new Set(notes.filter(({problemKey,title,topic,shortNote,longNote}) =>
   hasUserProblemNotes({problemKey,title,topic,shortNote,longNote})).map(n=>String(n._id)));
 const result=mapView({...evidence,noteIds},history,new Date(),res.locals.studyTimeZone,q as Record<string,string>);
 if(!result){res.status(404).json({message:"Unknown concept. Browse the map to find another."});return}
 res.json(result);
}));
app.use("/api/tutor",tutorRoutes(()=>storageMode==="memory",tutorEvidence));

function memoryRows():Rows {
  return {...(memoryHub.size?{practice:[...memoryHub.values()]}:{}),...(memoryPositions.size ? {positions:[...memoryPositions.values()]} : {}),career:[...memoryCareer.values()],tutor:[...memoryTutor.values()],topics:memoryTopics,problems:memoryProblems.map(p=>({...p,topic:p.topic._id})),
    activities:memoryActivities.map(a=>({_id:a._id,problem:a.problemId,topic:a.topicId,kind:a.kind,occurredAt:a.occurredAt})),
    notes:memoryGeneralNotes,archives:memoryArchives,
    preferences: memoryStudyPreferences ? [memoryStudyPreferences] : [],
    learning: [...memoryLearning.values()], interviews: [...memoryInterviews.values()], theory: [...memoryTheory.values()]};
}
function applyMemoryBackup(add:Rows){
  const topics=[...memoryTopics,...add.topics as MemoryTopic[]];
  const byId=new Map(topics.map(t=>[t._id,t]));
  const problems=add.problems.map(p=>({...p,topic:byId.get(p.topic)!} as MemoryProblem));
  const activities=add.activities.map(a=>({_id:a._id,problemId:a.problem,topicId:a.topic,kind:a.kind,occurredAt:a.occurredAt}));
  // All validation and allocation completes before synchronously publishing the staged additions.
  const nextProblems=[...memoryProblems,...problems],nextActivities=[...memoryActivities,...activities];
  const nextNotes=[...memoryGeneralNotes,...add.notes as GeneralNote[]];
  for(const t of add.topics as MemoryTopic[]){memoryTopics.push(t);memoryTopicsById.set(t._id,t);memoryTopicsBySlug.set(t.slug,t);}
  memoryProblems=nextProblems;memoryActivities=nextActivities;memoryGeneralNotes=nextNotes;memoryArchives.push(...add.archives);
  for (const entry of (add.practice??[]) as Hub[]) memoryHub.set(entry._id,entry);
  for (const entry of (add.positions??[]) as SavedPosition[]) memoryPositions.set(entry._id,entry);
  if (add.preferences[0]) memoryStudyPreferences = add.preferences[0] as StoredStudyPreferences;
  for (const entry of add.learning as LearningRecord[]) memoryLearning.set(entry._id, entry);
  for (const entry of add.interviews as InterviewRecord[]) memoryInterviews.set(entry._id, entry);
  for(const j of (add.career??[]) as Journal[])memoryCareer.set(j._id,j);
  for(const entry of add.tutor as TutorRecord[])memoryTutor.set(entry._id,entry);
  for (const entry of add.theory as TheoryRecord[]) memoryTheory.set(entry._id, entry);
}
const backupStore=():Store=>storageMode==="mongo"?"mongo":config.demo?"demo":"memory";
const exportBackup: RequestHandler = asyncHandler(async (req, res) => {
  const version = req.query.version;
  if (version !== undefined && version !== "1" && version !== "2" && version !== "3" && version !== "4" && version !== "5") {
    throw new BackupError("Unsupported backup export version.");
  }
  const devicePreferences = req.method === "POST" ? req.body?.devicePreferences : undefined;
  if (devicePreferences !== undefined && !validBackupPreferences(devicePreferences)) {
    throw new BackupError("Invalid device preferences.");
  }
  if (storageMode === "mongo") await replayActivity();
  const snapshot = storageMode === "mongo" ? await inSnapshot((session) => mongoRows(session)) : memoryRows();
  res.json(makeBackup(snapshot, backupStore(), {
    version: version === "1" ? 1 : version === "2" ? 2 : version === "3" ? 3 : version === "4" ? 4 : currentBackupVersion,
    devicePreferences,
  }));
});
app.get("/api/backup", exportBackup);
app.post("/api/backup/export", exportBackup);
app.post("/api/backup/:action", asyncHandler(async (req, res) => {
  const action = req.params.action;
  if (action !== "preview" && action !== "apply") { res.sendStatus(404); return; }
  const incoming = decodeBackup(req.body?.backup, backupStore());
  const token = req.body?.token;
  if (action === "apply" && (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token))) {
    throw new BackupError("Restore requires a valid preview token.", 409);
  }
  if (storageMode === "mongo") {
    res.json(await planMongoRestore(incoming, browserBackupBytes, action === "apply" ? token : undefined));
    return;
  }
  const current = memoryRows();
  const plan = compareBackup(current, incoming);
  checkRestoreCapacity(current,plan,backupStore(),browserBackupBytes);
  if (action === "apply") {
    requireMatchingPreview(plan, token);
    applyMemoryBackup(plan.additions);
  }
  res.json({ report: plan.report, token: plan.token });
}));
app.get("/api/health", async (_req, res) => {
  const started = performance.now();
  await ensureStorage();
  res.set("Server-Timing", "storage;dur=" + (performance.now()-started).toFixed(1));
  const ready = databaseReady && (storageMode === "memory" || mongoose.connection.readyState === 1);
  res.status(ready ? 200 : 503).json({
    ok: ready,
    storageMode,
    databaseReady: ready,

  });
});

app.use("/api", (_req, res) => res.status(404).json({ message: "API route not found." }));

if (existsSync(clientDist)) {
  // Fingerprinted assets only. HTML, account data and API responses keep
  // their own revalidation policy. Older builds can still serve plain assets.
  const assets = path.join(clientDist, "assets");
  const compressed = new Set(existsSync(assets) ? readdirSync(assets).filter(f => f.endsWith(".br")) : []);
  app.get("/assets/:file", (req, res, next) => {
    const file = req.params.file;
    if (!/^[\w.-]+-[\w-]{8,}\.(js|css)$/.test(file)) return next();
    res.vary("Accept-Encoding");
    if (!compressed.has(file + ".br") || req.headers.range || !req.acceptsEncodings("br")) return next();
    res.type(file.endsWith(".css") ? "css" : "js").set("Content-Encoding", "br");
    res.sendFile(file + ".br", {root: assets, immutable: true, maxAge: "1y"});
  });
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (err instanceof BackupError || err instanceof InterviewError) { res.status(err.status).json({message:err.message});return; }
    const failure = err as { name?: string; status?: number; code?: number };
    if (failure.name === "VersionError" || failure.code === 11000) {
      res.status(409).json({ message: "The record changed. Refresh and try again." }); return;
    }
    if (failure.name === "CastError" || failure.name === "ValidationError" || failure.status === 400) {
      res.status(400).json({ message: "Invalid request. Check the fields and try again." }); return;
    }
    if (failure.status === 415) { res.status(415).json({ message: "Unsupported request encoding." }); return; }
    if (failure.status === 413) { res.status(413).json({ message: "Request is too large." }); return; }
    if (config.mongoUri && (mongoose.connection.readyState !== 1 || [
      "MongoServerSelectionError", "MongoNetworkError", "MongoNetworkTimeoutError", "PoolClearedError",
    ].includes(failure.name ?? ""))) {
      res.status(503).json({ message: "Workspace storage is temporarily unavailable. Try again." });
      return;
    }
    console.error("Workspace API request failed",failure.name??"Error", typeof failure.code==="number"?failure.code:"");
    res.status(500).json({ message: "Could not complete the request. Try again." });
  }
);

const isStandalone = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
async function startStandalone() {
  const existing = process.argv.includes("--workspace");
  if (existing && (config.hosted || process.env.DSA_RESTORE_EMPTY === "1")) {
    console.error("Use the existing-workspace launcher locally with DSA_RESTORE_EMPTY unset.");
    process.exitCode = 1;
    return;
  }
  if (!config.hosted && (existing || !config.temporary) && config.missingPrivateSettings.length) {
    console.error("Private workspace requires " + config.missingPrivateSettings.join(", ") +
      ". Restore the original values in the ignored .env and restart, or use npm run dev:demo for temporary practice.");
    process.exitCode = 1;
    return;
  }
  if (existing) {
    try {
      await checkExistingWorkspace(config.mongoUri, allTopicSeeds.map(topic => topic.slug));
    } catch (error) {
      // Driver errors can include the connection target. Only expose our diagnostics.
      console.error(error instanceof WorkspaceStartError ? error.message : "Existing workspace check failed. Check connectivity and retry.");
      process.exitCode = 1;
      return;
    }
    // Preflight has already read this database. Initialize models on authenticated use
    // so merely launching the existing workspace cannot create indexes or replay writes.
  }
  const host = config.hosted ? undefined : "127.0.0.1";
  const listener = app.listen({ port, host }, (error?: Error) => {
    if (error) { console.error("Could not start the API listener. Check PORT and close any previous instance."); void mongoose.disconnect(); process.exitCode = 1; return; }
    const address = listener.address();
    if (address && typeof address === "object") console.log(`API running on port ${address.port}`);
  });
  if (existing) {
    let draining = false;
    const shutdown = () => {
      if (draining) return;
      draining = true;
      listener.close(async () => {
        try { await mongoose.disconnect(); } catch { process.exitCode = 1; }
      });
    };
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  }
}
if (isStandalone && !config.vercel && process.env.NODE_ENV !== "test") {
  void startStandalone().catch(() => { console.error("Workspace startup failed."); process.exitCode = 1; });
}

export default app;
