import { readDraft, rememberChanges, acknowledgeDraft } from "./utils/workspaceDraft";
import { safeWebUrl } from "./api/webUrl";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { GeneralNote, RecallConfidence } from "./api/types";
import { GeneralNotesView } from "./components/GeneralNotesView";
import { GeneralNoteModal } from "./components/GeneralNoteModal";
import { SRS_PRESETS, type SrsPresetKey } from "./revision";

import type {
  Difficulty,
  Status,
  SortByOption,
  Topic,
  Problem,
  ProblemFormState,
  RevisionState,
  ActivityKind,
  ActivityRecord,
  ActivityProblemSnapshot,
  ActivityTopicSnapshot,
  RatingFilterOption,
  PersistedViewState,
  WorkspaceSaveState,
} from "./appTypes";

import {
  toDateKey,
  buildActivityInsights,
} from "./utils/activityUtils";

import {
  composeMistakeLog,
  splitMistakeLog,
  getRevisionState,
  getRevisionQueueMeta,
  getProblemCategories,
  hasNoteContent,
} from "./utils/problemUtils";

import {
  APP_VIEW_STATE_KEY,
  readPersistedViewState,
  readLocalProgress,
  getSavedProgressForProblem,
  applySavedProgress,
  getProblemProgressSnapshot,
  removeLocalProgressItem,
  deduplicateProblems,
  mergeActivityRecords,
  isRevisionActionable,
  readLocalActivities,
  api,
} from "./utils/storageUtils";

import { NotesPreviewModal } from "./components/NotesPreviewModal";
import { ActivityInsightsPanel } from "./components/ActivityInsightsPanel";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { ProblemWorkspaceView } from "./components/ProblemWorkspaceView";
import { ProblemDrawer } from "./components/ProblemDrawer";
import { StudyPlan } from "./components/StudyPlan";
import { DashboardStats } from "./components/DashboardStats";
import { AppSidebar } from "./components/AppSidebar";
import { AppHero } from "./components/AppHero";
import { ProblemListView, type ProblemTopicGroup } from "./components/ProblemListView";
import { RevisionDashboard } from "./components/RevisionDashboard";
import { useProblemKeyboardNavigation } from "./hooks/useProblemKeyboardNavigation";

const emptyForm: ProblemFormState = {
  title: "",
  topicId: "",
  roadmapSection: "",
  platformName: "",
  platformUrl: "",
  difficulty: "Easy",
  status: "unsolved",
  pattern: "",
  invariant: "",
  compareBruteForce: "",
  compareOptimized: "",
  compareWhyBetter: "",
  prerequisites: [],
  rating: 0,
  shortNote: "",
  longNote: "",
  codeSnippet: "",
  codeSnippetLang: "cpp",
  mistakeLog: "",
  mistakeTrigger: "",
  mistakeReason: "",
  mistakeFix: "",
  tags: "",
  priority: 0,
  isPinned: false,
};

export default function Workspace({ onLogout, temporary, demo }: { onLogout: () => void; temporary: boolean; demo: boolean }) {
  const persistedViewState = useMemo(() => readPersistedViewState(), []);
  const [exportingData, setExportingData] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(persistedViewState.search ?? "");
  const [statusFilter, setStatusFilter] = useState<Status | "all" | "revisit">(persistedViewState.statusFilter ?? "all");
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "all">(persistedViewState.difficultyFilter ?? "all");
  const [ratingFilter, setRatingFilter] = useState<RatingFilterOption>(persistedViewState.ratingFilter ?? "all");
  const [sortByFilter, setSortByFilter] = useState<SortByOption>("optimal");
  const [selectedTopic, setSelectedTopic] = useState<string>(persistedViewState.selectedTopic ?? "all");
  const [selectedProblemSet, setSelectedProblemSet] = useState<string>(persistedViewState.selectedProblemSet ?? "set1");
  const currentSetRef = useRef(selectedProblemSet);
  const [drawerOpen, setDrawerOpen] = useState(Boolean(persistedViewState.activeProblemId && persistedViewState.drawerOpen));
  const [activeProblem, setActiveProblem] = useState<Problem | null>(null);
  const [previewNoteProblem, setPreviewNoteProblem] = useState<Problem | null>(null);
  const [generalNotes, setGeneralNotes] = useState<GeneralNote[]>([]);
  const [generalNoteModalOpen, setGeneralNoteModalOpen] = useState(false);
  const [editingGeneralNote, setEditingGeneralNote] = useState<GeneralNote | null>(null);

  const loadGeneralNotes = useCallback(async () => {
    const { notes } = await api<{ notes: GeneralNote[] }>("/api/general-notes");
    setGeneralNotes(notes);
  }, []);
  useEffect(() => {
    void loadGeneralNotes().catch(err => setError(err instanceof Error ? err.message : "Could not load notes."));
  }, [loadGeneralNotes]);

  const handleSaveGeneralNote = useCallback(async (data: Partial<GeneralNote>) => {
    const { note } = await api<{ note: GeneralNote }>(editingGeneralNote ? `/api/general-notes/${editingGeneralNote._id}` : "/api/general-notes", {
      method: editingGeneralNote ? "PATCH" : "POST", body: JSON.stringify(data),
    });
    setGeneralNotes(prev => editingGeneralNote ? prev.map(n => n._id === note._id ? note : n) : [note, ...prev]);
  }, [editingGeneralNote]);

  const handleDeleteGeneralNote = async (noteId: string) => {
    try {
      await api(`/api/general-notes/${noteId}`, { method: "DELETE" });
      setGeneralNotes((prev) => prev.filter((n) => n._id !== noteId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete note");
    }
  };

  const handleTogglePinGeneralNote = useCallback(async (note: GeneralNote) => {
    const nextPinned = !note.isPinned;
    try {
      const res = await api<{ note: GeneralNote }>(`/api/general-notes/${note._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPinned: nextPinned }),
      });
      if (res.note) {
        setGeneralNotes((prev) => prev.map((n) => (n._id === res.note._id ? res.note : n)));
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the bookmark.");
    }
  }, []);

  useEffect(() => {
    if (!previewNoteProblem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPreviewNoteProblem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewNoteProblem]);

  const [drawerMode, setDrawerMode] = useState<"edit" | "notes">(persistedViewState.drawerMode ?? "notes");
  const [editMode, setEditMode] = useState(false);
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(() => new Set());
  const [form, setForm] = useState<ProblemFormState>(emptyForm);
  const viewVersion = useRef(0);
  const savesInFlight = useRef(new Set<string>());
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [workspaceSaveState, setWorkspaceSaveState] = useState<WorkspaceSaveState>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  // justSolvedIds: IDs of problems that just turned "solved" — triggers flash animation, auto-clears after 1.8s
  const [justSolvedIds, setJustSolvedIds] = useState<Set<string>>(() => new Set());
  // kbFocusedId: problem ID currently focused via keyboard (j/k navigation)
  const [kbFocusedId, setKbFocusedId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [completingRevisionIds, setCompletingRevisionIds] = useState<Set<string>>(() => new Set());
  const [snoozingRevisionIds, setSnoozingRevisionIds] = useState<Set<string>>(() => new Set());
  const [now, setNow] = useState(() => Date.now());
  const [revisitSubTab, setRevisitSubTab] = useState<"queue" | "heatmap" | "all">("queue");
  const [revisionSearch, setRevisionSearch] = useState("");
  const [revisionDifficulty, setRevisionDifficulty] = useState<Difficulty | "all">("all");
  const [srsPresetKey, setSrsPresetKey] = useState<SrsPresetKey>(() => {
    if (typeof window === "undefined") return "standard";
    const saved = localStorage.getItem("dsa_srs_preset");
    if (saved && saved in SRS_PRESETS) return saved as SrsPresetKey;
    return "standard";
  });
  const [dueLaneExpanded, setDueLaneExpanded] = useState(false);
  const [comingUpLaneExpanded, setComingUpLaneExpanded] = useState(false);
  const [revisedTodayLaneExpanded, setRevisedTodayLaneExpanded] = useState(false);

  const activeSrsPreset = SRS_PRESETS[srsPresetKey] ?? SRS_PRESETS.standard;

  const [rescheduling, setRescheduling] = useState(false);
  const handleSrsPresetChange = async (newKey: SrsPresetKey) => {
    setRescheduling(true);
    try {
      await api("/api/problems/reschedule-all", { method: "POST", body: JSON.stringify({ srsIntervals: SRS_PRESETS[newKey].intervals }) });
      setSrsPresetKey(newKey);
      localStorage.setItem("dsa_srs_preset", newKey);
      await loadData({ silent: true });
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update the review schedule."); }
    finally { setRescheduling(false); }
  };
  const [sectionRowLimit, setSectionRowLimit] = useState(20);

  // Warn user before closing tab if there are unsaved workspace changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (workspaceSaveTimerRef.current !== null) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  const restoredViewRef = useRef(false);
  const skipWorkspaceAutosaveRef = useRef(false);
  const workspaceSaveTimerRef = useRef<number | null>(null);
  const deferredSearch = useDeferredValue(search);
  const nowDate = useMemo(() => new Date(now), [now]);

  const selectedTopicData = useMemo(
    () => topics.find((topic) => topic._id === selectedTopic) ?? null,
    [selectedTopic, topics]
  );
  const activeRevisionState = useMemo(
    () => (activeProblem ? getRevisionState(activeProblem, nowDate, activeSrsPreset.intervals) : null),
    [activeProblem, activeSrsPreset.intervals, nowDate]
  );

  const stats = useMemo(() => {
    const totalProblems = problems.length;
    const solvedProblems = problems.filter((problem) => problem.status === "solved").length;
    // revisitProblems = isPinned (starred) problems. Shown in "Revision" stat card.
    // Star click → isPinned toggles → this count updates instantly.
    const revisitProblems = problems.filter((problem) => problem.isPinned).length;
    // revisitStatusCount = problems explicitly set to status "revisit".
    // Shown in sidebar "Revisit" button — separate concept from starred/revision.
    const revisitStatusCount = problems.filter((problem) => problem.status === "revisit").length;
    const unsolvedProblems = problems.filter((problem) => problem.status === "unsolved").length;
    const skippedProblems = problems.filter((problem) => problem.status === "skipped").length;

    return {
      totalProblems,
      solvedProblems,
      revisitProblems,
      revisitStatusCount,
      unsolvedProblems,
      skippedProblems,
    };
  }, [problems]);

  const visibleStats = useMemo(() => {
    if (selectedTopic === "all") {
      return stats;
    }

    const topicProblems = problems.filter((problem) => problem.topic._id === selectedTopic);
    return {
      totalProblems: topicProblems.length,
      solvedProblems: topicProblems.filter((problem) => problem.status === "solved").length,
      revisitProblems: topicProblems.filter((problem) => problem.isPinned).length,
      unsolvedProblems: topicProblems.filter((problem) => problem.status === "unsolved").length,
      skippedProblems: topicProblems.filter((problem) => problem.status === "skipped").length,
    };
  }, [problems, selectedTopic, stats]);

  const activityScopeRecords = useMemo(() => {
    if (selectedTopic === "all" || selectedTopic === "revision") {
      return activities;
    }

    return activities.filter((activity) => activity.topic._id === selectedTopic);
  }, [activities, selectedTopic]);

  const activityInsights = useMemo(
    () => buildActivityInsights(activityScopeRecords, nowDate),
    [activityScopeRecords, nowDate]
  );

  const problemCategoryMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const problem of problems) {
      map.set(problem._id, getProblemCategories(problem));
    }
    return map;
  }, [problems]);

  // Stable O(1) lookup map — memoized to prevent re-renders in child components
  // that receive it as a prop (e.g. ActivityInsightsPanel).
  const problemLookup = useMemo(
    () => new Map(problems.map((problem) => [problem._id, problem])),
    [problems]
  );

  // Compute per-topic solved/revisit/total counts directly from the live problems state.
  // This is the ONLY source of truth for sidebar counts — using topic.solvedCount
  // from the server aggregation causes inconsistency because local-progress overrides
  // are applied to problems[] but not reflected in the stale topics[] from the API.
  const topicStatsMap = useMemo(() => {
    const map = new Map<string, { solved: number; revisit: number; total: number }>();
    for (const problem of problems) {
      const topicId = problem.topic._id;
      const entry = map.get(topicId) ?? { solved: 0, revisit: 0, total: 0 };
      entry.total += 1;
      if (problem.status === "solved") entry.solved += 1;
      // Use isPinned (starred) for revisit count — matches what the Revisit filter shows.
      if (problem.isPinned) entry.revisit += 1;
      map.set(topicId, entry);
    }
    return map;
  }, [problems]);

  const revisionStateMap = useMemo(() => {
    const map = new Map<string, RevisionState>();
    for (const problem of problems) {
      map.set(problem._id, getRevisionState(problem, nowDate, activeSrsPreset.intervals));
    }
    return map;
  }, [activeSrsPreset.intervals, nowDate, problems]);

  const refreshId = useRef(0);
  const handleSilentRefresh = useCallback(async (id: number) => {
      const [topicsRes, problemsRes, activitiesRes] = await Promise.all([
        api<{ topics: Topic[] }>(`/api/topics?set=${selectedProblemSet}`),
        api<{ problems: Problem[] }>(`/api/problems?brief=1&set=${selectedProblemSet}`),
        api<{ activities: ActivityRecord[] }>(`/api/activity?limit=5000&set=${selectedProblemSet}`),
      ]);

      if (id !== refreshId.current) return;
      const localProgress = demo ? {} : readLocalProgress();
      const patchedProblems = problemsRes.problems.map((problem) => {
        const saved = getSavedProgressForProblem(problem, localProgress);
        if (!saved) return problem;

        const serverUpdatedAt = problem.updatedAt ? new Date(problem.updatedAt).getTime() : 0;
        const localUpdatedAt = saved.updatedAt ?? 0;

        // If server version is newer or equal, remove stale local progress override.
        // Safe to remove immediately — server is the ground truth here.
        if (serverUpdatedAt >= localUpdatedAt) {
          
          removeLocalProgressItem(problem._id);
          return problem;
        }

        const patchedProblem = applySavedProgress(problem, saved);
        const modified =
          patchedProblem.status !== problem.status ||
          patchedProblem.isPinned !== problem.isPinned ||
          patchedProblem.solvedAt !== problem.solvedAt ||
          patchedProblem.revisitAt !== problem.revisitAt ||
          patchedProblem.lastRevisionAt !== problem.lastRevisionAt ||
          patchedProblem.nextRevisionAt !== problem.nextRevisionAt ||
          patchedProblem.revisionCompletedAt !== problem.revisionCompletedAt ||
          patchedProblem.revisionCount !== problem.revisionCount ||
          patchedProblem.revisionStage !== problem.revisionStage;

        if (modified) {
          // Only remove local override AFTER the server confirms — if the network
          // is down, keep the local override so progress isn't silently lost.
          void api(`/api/problems/${problem._id}`, {
            method: "PATCH",
            body: JSON.stringify(getProblemProgressSnapshot(patchedProblem)),
          }).then(() => {
            
            removeLocalProgressItem(problem._id);
          }).catch(() => {
            setError("Earlier progress is saved on this device. Refresh to retry syncing.");
          });
          return patchedProblem;
        }

        return problem;
      });

      const confirmedActivities = mergeActivityRecords(activitiesRes.activities);
      setTopics(topicsRes.topics);
      setProblems(deduplicateProblems(patchedProblems));
      setActivities(confirmedActivities);
      setNow(Date.now());
  }, [demo, selectedProblemSet]);

  const loadData = useCallback(async (options?: { silent?: boolean }) => {
    const id = ++refreshId.current;
    try {
      if (!options?.silent) {
        setLoading(true);
      }
      setError("");
      await handleSilentRefresh(id);
      // Reset backoff counter on success
      refreshFailCountRef.current = 0;
    } catch (err) {
      if (id !== refreshId.current) return;
      refreshFailCountRef.current += 1;
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      if (id === refreshId.current) setLoading(false);
    }
  }, [handleSilentRefresh]);

  // Exponential backoff for automatic silent refresh
  const refreshFailCountRef = useRef(0);
  useEffect(() => {
    const BASE_MS = 30_000; // 30s
    const MAX_MS = 5 * 60_000; // 5 min cap
    let timeoutId: ReturnType<typeof setTimeout>;

    let cancelled = false;
    function scheduleNext() {
      if (cancelled) return;
      const failures = refreshFailCountRef.current;
      const delay = Math.min(BASE_MS * Math.pow(2, failures), MAX_MS);
      timeoutId = setTimeout(async () => {
        if (!document.hidden) await loadData({ silent: true });
        scheduleNext();
      }, delay);
    }

    scheduleNext();
    return () => { cancelled = true; clearTimeout(timeoutId); };
  }, [loadData]);

  const handleExportData = useCallback(async () => {
    setExportingData(true);
    try {
      async function exportActivities() {
        const all: ActivityRecord[] = [];
        let cursor = "";
        while (true) {
          const page = await api<{ activities: ActivityRecord[]; nextCursor?: string | null }>(`/api/activity?set=${selectedProblemSet}&limit=1000&cursor=${encodeURIComponent(cursor)}`);
          all.push(...page.activities);
          if (!page.nextCursor) return all;
          cursor = page.nextCursor;
        }
      }
      const [problemsRes, history, notesRes] = await Promise.all([
        api<{ problems: Problem[] }>(`/api/problems?set=${selectedProblemSet}&limit=9999`),
        exportActivities(),
        api<{ notes: GeneralNote[] }>("/api/general-notes"),
      ]);
      const exportPayload = {
        exportedAt: new Date().toISOString(),
        ...(demo ? {} : {
          deviceProgressRecovery: readLocalProgress(),
          deviceActivityRecovery: readLocalActivities(selectedProblemSet),
        }),
        problemSet: selectedProblemSet,
        problems: problemsRes.problems ?? [],
        activities: history,
        generalNotes: notesRes.notes ?? [],
      };
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dsa-tracker-backup-${selectedProblemSet}-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExportingData(false);
    }
  }, [demo, selectedProblemSet, setError]);

  const upsertProblem = useCallback((updatedProblem: Problem) => {
    setProblems((current) =>
      deduplicateProblems(
        current.map((problem) => {
          if (problem._id !== updatedProblem._id) {
            return problem;
          }

          const saved = getSavedProgressForProblem(updatedProblem);
          if (!saved) {
            return updatedProblem;
          }

          const serverUpdatedAt = updatedProblem.updatedAt ? new Date(updatedProblem.updatedAt).getTime() : 0;
          return serverUpdatedAt >= saved.updatedAt ? updatedProblem : applySavedProgress(updatedProblem, saved);
        })
      )
    );
  }, []);

  const appendProblem = useCallback((updatedProblem: Problem) => {
    setProblems((current) => deduplicateProblems([updatedProblem, ...current.filter((problem) => problem._id !== updatedProblem._id)]));
  }, []);

  const removeProblem = useCallback((problemId: string) => {
    setProblems((current) => current.filter((problem) => problem._id !== problemId));
  }, []);

  const appendActivityRecord = useCallback(
    (
      kind: ActivityKind,
      problem: ActivityProblemSnapshot,
      topic: ActivityTopicSnapshot,
      occurredAt = new Date()
    ) => {
      setActivities((current) => {
        const nextActivity: ActivityRecord = {
          _id: `local-${problem._id}-${kind}-${occurredAt.getTime()}`,
          kind,
          occurredAt: occurredAt.toISOString(),
          problem: { _id: problem._id, title: problem.title, platformName: problem.platformName, difficulty: problem.difficulty },
          topic: { _id: topic._id, name: topic.name },
        };
        const nextActivities = mergeActivityRecords(current, [nextActivity]);

        return nextActivities;
      });
    },
    [selectedProblemSet]
  );

  const openProblemLink = useCallback((problem: Problem) => {
    const url = safeWebUrl(problem.platformUrl);
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else setError("This problem needs a valid web link.");
  }, []);

  const hydrateProblemDetails = useCallback(async (problem: Problem) => {
    if (problem.longNote !== undefined && problem.codeSnippet !== undefined) {
      return problem;
    }

    const response = await api<{ problem: Problem }>(`/api/problems/${problem._id}`);
    upsertProblem(response.problem);
    return response.problem;
  }, [upsertProblem]);

  const syncFormFromProblem = useCallback((problem: Problem) => {
    const draft = readDraft(problem._id);
    skipWorkspaceAutosaveRef.current = !Object.keys(draft).length;
    setForm({
      title: problem.title,
      topicId: problem.topic._id,
      roadmapSection: problem.roadmapSection ?? "",
      platformName: problem.platformName,
      platformUrl: problem.platformUrl,
      difficulty: problem.difficulty,
      status: problem.status,
      pattern: problem.pattern ?? "",
      invariant: problem.invariant ?? "",
      compareBruteForce: problem.compareBruteForce ?? "",
      compareOptimized: problem.compareOptimized ?? "",
      compareWhyBetter: problem.compareWhyBetter ?? "",
      prerequisites: problem.prerequisites ? [...problem.prerequisites] : [],
      rating: problem.rating ?? 0,
      shortNote: problem.shortNote,
      longNote: problem.longNote ?? "",
      codeSnippet: problem.codeSnippet ?? "",
      codeSnippetLang: problem.codeSnippetLang ?? "cpp",
      mistakeLog: problem.mistakeLog ?? composeMistakeLog(problem.mistakeTrigger ?? "", problem.mistakeReason ?? "", problem.mistakeFix ?? ""),
      mistakeTrigger: problem.mistakeTrigger ?? splitMistakeLog(problem.mistakeLog).trigger,
      mistakeReason: problem.mistakeReason ?? splitMistakeLog(problem.mistakeLog).reason,
      mistakeFix: problem.mistakeFix ?? splitMistakeLog(problem.mistakeLog).fix,
      tags: problem.tags.join(", "),
      priority: problem.priority,
      isPinned: problem.isPinned,
      ...draft,
    });
    setWorkspaceSaveState("idle");
  }, []);

  const openDetails = useCallback(async (problem: Problem, edit: boolean) => {
    const version = ++viewVersion.current;
    setDetailLoading(true); setError(""); setPreviewNoteProblem(null); setDrawerOpen(false); setActiveProblem(null);
    try {
      const detail = await hydrateProblemDetails(problem);
      if (version !== viewVersion.current) return;
      setActiveProblem(detail); syncFormFromProblem(detail);
      if (edit) { setDrawerMode("edit"); setDrawerOpen(true); }
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (version === viewVersion.current) setError(err instanceof Error ? err.message : "Could not open problem.");
    } finally {
      if (version === viewVersion.current) setDetailLoading(false);
    }
  }, [hydrateProblemDetails, syncFormFromProblem]);
  const openStudyView = useCallback((p: Problem) => { void openDetails(p, false); }, [openDetails]);
  const openEditDrawer = useCallback((p: Problem) => { void openDetails(p, true); }, [openDetails]);

  const handleWorkspaceClick = useCallback((problem: Problem) => {
    if (hasNoteContent(problem)) {
      setPreviewNoteProblem(problem);
      void hydrateProblemDetails(problem).then((nextProblem) => {
        if (hasNoteContent(nextProblem)) {
          // Only update if the preview is still open.
          // If the user clicked "Open Full Workspace" before hydration finished,
          // previewNoteProblem will already be null — don't re-open it.
          setPreviewNoteProblem((current) => (current?._id === nextProblem._id ? nextProblem : current));
        }
      }).catch(() => {});
    } else {
      openStudyView(problem);
    }
  }, [hydrateProblemDetails, openStudyView]);

  const openProblemById = useCallback(async (problemId: string) => {
    let matchedProblem = problems.find(
      (problem) => problem._id === problemId || problem.title.toLowerCase() === problemId.toLowerCase()
    );
    if (!matchedProblem) {
      try {
        const response = await api<{ problem: Problem }>(`/api/problems/${problemId}`);
        upsertProblem(response.problem);
        matchedProblem = response.problem;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not open problem details");
        return;
      }
    }

    if (matchedProblem && matchedProblem.platformUrl) {
      openProblemLink(matchedProblem);
    }
  }, [openProblemLink, problems, setError, upsertProblem]);

  useEffect(() => {
    void loadData();
    return () => { refreshId.current++; };
  }, [loadData]);
  useEffect(() => {
    let timer: number | undefined;

    const scheduleNextUpdate = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(() => {
        setNow(Date.now());
        scheduleNextUpdate();
      }, nextMidnight.getTime() - now.getTime());
    };

    scheduleNextUpdate();

    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const nextState: PersistedViewState = {
      search,
      statusFilter,
      difficultyFilter,
      ratingFilter,
      selectedTopic,
      selectedProblemSet,
      activeProblemId: activeProblem?._id ?? null,
      drawerOpen,
      drawerMode,
    };

    window.localStorage.setItem(APP_VIEW_STATE_KEY, JSON.stringify(nextState));
  }, [activeProblem?._id, difficultyFilter, drawerMode, drawerOpen, ratingFilter, search, selectedTopic, selectedProblemSet, statusFilter]);

  const filteredProblems = useMemo(() => {
    const needle = deferredSearch.trim().toLowerCase();
    return problems.filter((problem) => {
      const categories = problemCategoryMap.get(problem._id) ?? getProblemCategories(problem);
      const matchesTopic = selectedTopic === "all" || problem.topic._id === selectedTopic;
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "revisit"
          ? problem.isPinned
          : problem.status === statusFilter;
      const matchesDifficulty =
        difficultyFilter === "all" || problem.difficulty === difficultyFilter;
      const ratingVal = problem.rating ?? 0;
      const matchesRating =
        ratingFilter === "all"
          ? true
          : ratingFilter === "10"
          ? ratingVal === 10
          : ratingFilter === "8-9"
          ? ratingVal >= 8 && ratingVal <= 9
          : ratingFilter === "5-7"
          ? ratingVal >= 5 && ratingVal <= 7
          : true;
      const matchesSearch =
        !needle ||
        [
          problem.title,
          problem.platformName,
          problem.roadmapSection,
          problem.pattern,
          problem.shortNote,
          problem.longNote,
          // Full-text: search inside code snippets and mistake log fields
          problem.codeSnippet,
          problem.mistakeTrigger,
          problem.mistakeReason,
          problem.mistakeFix,
          ...problem.tags,
          ...categories,
        ]
          .join(" ")
          .toLowerCase()
          .includes(needle);

      return matchesTopic && matchesStatus && matchesDifficulty && matchesRating && matchesSearch;
    });
  }, [deferredSearch, difficultyFilter, problemCategoryMap, problems, ratingFilter, selectedTopic, statusFilter]);

  const sortedFilteredProblems = useMemo(() => {
    return [...filteredProblems].sort((left, right) => {
      const effectiveSortBy = statusFilter === "revisit" && sortByFilter === "status" ? "optimal" : sortByFilter;

      if (effectiveSortBy === "status") {
        const statusMap: Record<Status, number> = { unsolved: 1, revisit: 2, solved: 3, skipped: 4 };
        const statusDelta = statusMap[left.status] - statusMap[right.status];
        if (statusDelta !== 0) return statusDelta;
      } else if (effectiveSortBy === "difficulty") {
        const diffMap: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
        const diffDelta = diffMap[left.difficulty] - diffMap[right.difficulty];
        if (diffDelta !== 0) return diffDelta;
      } else if (effectiveSortBy === "rating") {
        const ratingDelta = (right.rating ?? 0) - (left.rating ?? 0);
        if (ratingDelta !== 0) return ratingDelta;
      } else if (effectiveSortBy === "title") {
        const titleDelta = left.title.localeCompare(right.title);
        if (titleDelta !== 0) return titleDelta;
      }

      if (selectedTopic === "all") {
        const topicOrderDelta = left.topic.order - right.topic.order;
        if (topicOrderDelta !== 0) {
          return topicOrderDelta;
        }
      }

      const sectionOrderDelta = (left.roadmapSectionOrder ?? 999) - (right.roadmapSectionOrder ?? 999);
      if (sectionOrderDelta !== 0) {
        return sectionOrderDelta;
      }

      const roadmapOrderDelta = (left.roadmapOrder ?? 999) - (right.roadmapOrder ?? 999);
      if (roadmapOrderDelta !== 0) {
        return roadmapOrderDelta;
      }

      const diffMap: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
      const diffDelta = diffMap[left.difficulty] - diffMap[right.difficulty];
      if (diffDelta !== 0) return diffDelta;

      const priorityDelta = right.priority - left.priority;
      if (priorityDelta !== 0) {
        return priorityDelta;
      }

      return left.title.localeCompare(right.title);
    });
  }, [filteredProblems, selectedTopic, sortByFilter, statusFilter]);

  const groupedByTopicAndSection = useMemo(() => {
    const topicGroups: ProblemTopicGroup[] = [];
    const topicGroupsByKey = new Map<string, typeof topicGroups[number]>();
    let displayIndex = 1;

    for (const problem of sortedFilteredProblems) {
      const topicId = problem.topic._id;
      const topicName = problem.topic.name;
      const accent = problem.topic.accent;

      let topicGroup = topicGroupsByKey.get(topicId);
      if (!topicGroup) {
        topicGroup = {
          topicId,
          topicName,
          accent,
          solvedCount: 0,
          totalCount: 0,
          sections: [],
        };
        topicGroups.push(topicGroup);
        topicGroupsByKey.set(topicId, topicGroup);
      }

      const sectionName = problem.roadmapSection?.trim() || "General";
      const sectionOrder = problem.roadmapSectionOrder ?? 999;
      // sectionKey is unique across the app using topicId and section name
      const sectionKey = `${topicId}:${sectionOrder}:${sectionName}`;

      let sectionGroup = topicGroup.sections.find((s) => s.sectionKey === sectionKey);
      if (!sectionGroup) {
        sectionGroup = {
          sectionKey,
          sectionName,
          solvedCount: 0,
          totalCount: 0,
          problems: [],
        };
        topicGroup.sections.push(sectionGroup);
      }

      sectionGroup.problems.push({ problem, displayIndex });
      sectionGroup.totalCount += 1;
      topicGroup.totalCount += 1;
      if (problem.status === "solved") {
        sectionGroup.solvedCount += 1;
        topicGroup.solvedCount += 1;
      }
      displayIndex += 1;
    }

    return topicGroups;
  }, [sortedFilteredProblems]);

  const workspaceProblemIds = useMemo(
    () => sortedFilteredProblems.map((problem) => problem._id),
    [sortedFilteredProblems]
  );

  const activeWorkspaceIndex = useMemo(() => {
    if (!activeProblem) {
      return -1;
    }

    return workspaceProblemIds.indexOf(activeProblem._id);
  }, [activeProblem, workspaceProblemIds]);

  const previousWorkspaceProblem = useMemo(() => {
    if (activeWorkspaceIndex <= 0) {
      return null;
    }

    return sortedFilteredProblems[activeWorkspaceIndex - 1] ?? null;
  }, [activeWorkspaceIndex, sortedFilteredProblems]);

  const nextWorkspaceProblem = useMemo(() => {
    if (activeWorkspaceIndex < 0 || activeWorkspaceIndex >= sortedFilteredProblems.length - 1) {
      return null;
    }

    return sortedFilteredProblems[activeWorkspaceIndex + 1] ?? null;
  }, [activeWorkspaceIndex, sortedFilteredProblems]);

  const revisionProblems = useMemo(() => {
    return problems.filter(p => { const state = revisionStateMap.get(p._id); return state?.isScheduled && !state.isComplete; });
  }, [problems, revisionStateMap]);

  const revisedTodayIds = useMemo(() => {
    const todayKey = toDateKey(nowDate);
    return new Set(
      activities
        .filter((activity) => activity.kind === "revision" && toDateKey(new Date(activity.occurredAt)) === todayKey)
        .map((activity) => activity.problem._id)
    );
  }, [activities, nowDate]);

  // Due lane: problems that are due/overdue, excluding any already revised today
  const dueRevisionProblems = useMemo(() => {
    return [...revisionProblems]
      .map((problem) => ({ problem, state: revisionStateMap.get(problem._id) ?? getRevisionState(problem, nowDate) }))
      .filter(({ state, problem }) => (state.isDue || state.isOverdue) && !revisedTodayIds.has(problem._id))
      .sort((left, right) => {
        const leftMeta = getRevisionQueueMeta(left.problem, left.state);
        const rightMeta = getRevisionQueueMeta(right.problem, right.state);
        if (rightMeta.score !== leftMeta.score) {
          return rightMeta.score - leftMeta.score;
        }

        const leftTime = left.state.dueDate?.getTime() ?? Number.POSITIVE_INFINITY;
        const rightTime = right.state.dueDate?.getTime() ?? Number.POSITIVE_INFINITY;
        return leftTime - rightTime;
      });
  }, [nowDate, revisedTodayIds, revisionProblems, revisionStateMap]);

  // Problems NOT yet due but coming up — excludes anything already revised today
  const sidebarRevisionProblems = useMemo(() => {
    return [...revisionProblems]
      .map((problem) => ({ problem, state: revisionStateMap.get(problem._id) ?? getRevisionState(problem, nowDate) }))
      .filter(({ problem, state }) => !revisedTodayIds.has(problem._id) && !state.isDue && !state.isOverdue && !state.isComplete && state.dueDate)
      .sort((left, right) => {
        const leftMeta = getRevisionQueueMeta(left.problem, left.state);
        const rightMeta = getRevisionQueueMeta(right.problem, right.state);
        if (rightMeta.score !== leftMeta.score) {
          return rightMeta.score - leftMeta.score;
        }

        const leftTime = left.state.dueDate?.getTime() ?? Number.POSITIVE_INFINITY;
        const rightTime = right.state.dueDate?.getTime() ?? Number.POSITIVE_INFINITY;
        return leftTime - rightTime;
      });
  }, [nowDate, revisedTodayIds, revisionProblems, revisionStateMap]);

  const revisedTodayProblems = useMemo(() => {
    const todayKey = toDateKey(nowDate);
    const seenIds = new Set<string>();

    return activities
      .filter((activity) => activity.kind === "revision" && toDateKey(new Date(activity.occurredAt)) === todayKey)
      .sort((left, right) => new Date(right.occurredAt).getTime() - new Date(left.occurredAt).getTime())
      .map((activity) => problemLookup.get(activity.problem._id))
      .filter((problem): problem is Problem => Boolean(problem))
      .filter((problem) => {
        if (seenIds.has(problem._id)) {
          return false;
        }
        seenIds.add(problem._id);
        return true;
      })
      .map((problem) => ({ problem, state: revisionStateMap.get(problem._id) ?? getRevisionState(problem, nowDate) }));
  }, [activities, nowDate, problemLookup, revisionStateMap]);

  const filteredDueRevisionProblems = useMemo(() => {
    const query = revisionSearch.trim().toLowerCase();
    return dueRevisionProblems.filter(({ problem }) => {
      const matchesDiff = revisionDifficulty === "all" || problem.difficulty === revisionDifficulty;
      const matchesQuery =
        !query ||
        problem.title.toLowerCase().includes(query) ||
        problem.topic.name.toLowerCase().includes(query) ||
        problem.platformName.toLowerCase().includes(query);
      return matchesDiff && matchesQuery;
    });
  }, [dueRevisionProblems, revisionDifficulty, revisionSearch]);

  const filteredSidebarRevisionProblems = useMemo(() => {
    const query = revisionSearch.trim().toLowerCase();
    return sidebarRevisionProblems.filter(({ problem }) => {
      const matchesDiff = revisionDifficulty === "all" || problem.difficulty === revisionDifficulty;
      const matchesQuery =
        !query ||
        problem.title.toLowerCase().includes(query) ||
        problem.topic.name.toLowerCase().includes(query) ||
        problem.platformName.toLowerCase().includes(query);
      return matchesDiff && matchesQuery;
    });
  }, [revisionDifficulty, revisionSearch, sidebarRevisionProblems]);

  const filteredRevisedTodayProblems = useMemo(() => {
    const query = revisionSearch.trim().toLowerCase();
    return revisedTodayProblems.filter(({ problem }) => {
      const matchesDiff = revisionDifficulty === "all" || problem.difficulty === revisionDifficulty;
      const matchesQuery =
        !query ||
        problem.title.toLowerCase().includes(query) ||
        problem.topic.name.toLowerCase().includes(query) ||
        problem.platformName.toLowerCase().includes(query);
      return matchesDiff && matchesQuery;
    });
  }, [revisedTodayProblems, revisionDifficulty, revisionSearch]);

  const nextRevisionCandidate = filteredDueRevisionProblems[0]?.problem ?? filteredSidebarRevisionProblems[0]?.problem ?? null;
  // Always show dashboard when on revision tab — empty states inside each lane handle the zero case

  const toggleTopicExpanded = useCallback((topicId: string) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topicId)) {
        next.delete(topicId);
      } else {
        next.add(topicId);
      }
      return next;
    });
  }, []);

  const focusTopicList = useCallback((topicId: string, nextStatus: Status | "all" | "revisit") => {
    viewVersion.current++; setDetailLoading(false);
    setActiveProblem(null);
    setDrawerOpen(false);
    setSelectedTopic(topicId);
    setStatusFilter(nextStatus);
    setMobileSidebarOpen(false);
  }, []);

  const openAddDrawer = useCallback((topicId?: string) => {
    viewVersion.current++; setDetailLoading(false); setError("");
    setActiveProblem(null);
    setDrawerMode("edit");
    setForm({
      ...emptyForm,
      topicId: topicId ?? selectedTopicData?._id ?? topics[0]?._id ?? "",
      roadmapSection: selectedTopicData?.name ?? "",
    });
    setDrawerOpen(true);
  }, [selectedTopic, selectedTopicData?.name, topics]);

  const startRevisionPractice = useCallback((problem: Problem) => {
    // Open the study workspace so the user can see their notes and recall prompts
    openStudyView(problem);
  }, [openStudyView]);

  const saveProblem = useCallback(async (options?: { keepWorkspaceOpen?: boolean }) => {
    if (!form.title.trim() || !form.topicId || !form.platformName.trim() || !form.platformUrl.trim()) {
      setError("Title, topic, platform name, and platform link are required.");
      setWorkspaceSaveState("error");
      return;
    }

    const version = viewVersion.current;
    const saveId = activeProblem?._id ?? "new";
    if (savesInFlight.current.has(saveId)) return;
    savesInFlight.current.add(saveId);
    const draft = activeProblem ? readDraft(activeProblem._id) : {};
    try {
      setSaving(true);
      setWorkspaceSaveState("saving");
      setError("");
      const payload = {
        srsIntervals: activeSrsPreset.intervals,
        title: form.title.trim(),
        topicId: form.topicId,
        roadmapSection: form.roadmapSection.trim(),
        platformName: form.platformName.trim(),
        platformUrl: form.platformUrl.trim(),
        difficulty: form.difficulty,
        status: form.status,
        pattern: form.pattern,
        invariant: form.invariant,
        compareBruteForce: form.compareBruteForce,
        compareOptimized: form.compareOptimized,
        compareWhyBetter: form.compareWhyBetter,
        prerequisites: form.prerequisites,
        rating: form.rating,
        shortNote: form.shortNote,
        longNote: form.longNote,
        codeSnippet: form.codeSnippet,
        codeSnippetLang: form.codeSnippetLang,
        mistakeTrigger: form.mistakeTrigger,
        mistakeReason: form.mistakeReason,
        mistakeFix: form.mistakeFix,
        mistakeLog: composeMistakeLog(form.mistakeTrigger, form.mistakeReason, form.mistakeFix),
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        priority: form.priority,
        isPinned: form.isPinned,
      };

      if (activeProblem) {
        const response = await api<{ problem: Problem }>(`/api/problems/${activeProblem._id}`, {
          method: "PATCH",
          body: JSON.stringify(!drawerOpen ? {
            ...draft, ...(Object.keys(draft).some(key => key.startsWith("mistake")) ? { mistakeLog: payload.mistakeLog } : {})
          } : payload),
        });
        acknowledgeDraft(activeProblem._id, draft);
        upsertProblem(response.problem);
        if (version !== viewVersion.current) return;
        setActiveProblem(response.problem);
        if (!options?.keepWorkspaceOpen) {
          syncFormFromProblem(response.problem);
        }
      } else {
        const response = await api<{ problem: Problem }>("/api/problems", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        appendProblem(response.problem);
        if (version !== viewVersion.current) return;
        setActiveProblem(response.problem);
        syncFormFromProblem(response.problem);
      }
      if (drawerOpen) setDrawerOpen(false);
      // Only do a full silent refresh on manual saves (drawer/form), not on every workspace autosave
      if (!options?.keepWorkspaceOpen) {
        void loadData({ silent: true });
      }
      setWorkspaceSaveState("saved");
      setLastSavedAt(new Date());
    } catch (err) {
      if (version !== viewVersion.current) return;
      setError(err instanceof Error ? err.message : "Could not save problem");
      setWorkspaceSaveState("error");
    } finally {
      savesInFlight.current.delete(saveId);
      setSaving(false);
    }
  }, [activeProblem, activeSrsPreset.intervals, appendProblem, drawerOpen, form, loadData, setError, setSaving, setDrawerOpen, setActiveProblem, setForm, syncFormFromProblem, upsertProblem]);

  useEffect(() => {
    if (!activeProblem || drawerOpen || saving) {
      if (workspaceSaveTimerRef.current !== null) {
        window.clearTimeout(workspaceSaveTimerRef.current);
        workspaceSaveTimerRef.current = null;
      }
      return;
    }

    if (skipWorkspaceAutosaveRef.current) {
      skipWorkspaceAutosaveRef.current = false;
      return;
    }

    const baselineShortNote = activeProblem.shortNote ?? "";
    const baselineLongNote = activeProblem.longNote ?? "";
    const baselineTrigger = activeProblem.mistakeTrigger ?? splitMistakeLog(activeProblem.mistakeLog).trigger;
    const baselineReason = activeProblem.mistakeReason ?? splitMistakeLog(activeProblem.mistakeLog).reason;
    const baselineFix = activeProblem.mistakeFix ?? splitMistakeLog(activeProblem.mistakeLog).fix;

    const hasWorkspaceChanges =
      form.pattern !== (activeProblem.pattern ?? "") ||
      form.compareOptimized !== (activeProblem.compareOptimized ?? "") ||
      form.compareWhyBetter !== (activeProblem.compareWhyBetter ?? "") ||
      form.shortNote !== baselineShortNote ||
      form.longNote !== baselineLongNote ||
      form.codeSnippetLang !== (activeProblem.codeSnippetLang ?? "cpp") ||
      form.codeSnippet !== (activeProblem.codeSnippet ?? "") ||
      form.mistakeTrigger !== baselineTrigger ||
      form.mistakeReason !== baselineReason ||
      form.mistakeFix !== baselineFix ||
      JSON.stringify(form.prerequisites) !== JSON.stringify(activeProblem.prerequisites ?? []);

    if (!hasWorkspaceChanges || workspaceSaveState === "error") {
      setWorkspaceSaveState((current) => (current === "saving" || current === "error" || current === "saved" ? current : "idle"));
      if (workspaceSaveTimerRef.current !== null) {
        window.clearTimeout(workspaceSaveTimerRef.current);
        workspaceSaveTimerRef.current = null;
      }
      return;
    }

    setWorkspaceSaveState("dirty");
    if (workspaceSaveTimerRef.current !== null) {
      window.clearTimeout(workspaceSaveTimerRef.current);
    }

    workspaceSaveTimerRef.current = window.setTimeout(() => {
      void saveProblem({ keepWorkspaceOpen: true });
      workspaceSaveTimerRef.current = null;
    }, 900);

    return () => {
      if (workspaceSaveTimerRef.current !== null) {
        window.clearTimeout(workspaceSaveTimerRef.current);
        workspaceSaveTimerRef.current = null;
      }
    };
  }, [
    activeProblem,
    drawerOpen,
    form.codeSnippet,
    form.codeSnippetLang,
    form.compareOptimized,
    form.compareWhyBetter,
    form.longNote,
    form.mistakeFix,
    form.mistakeReason,
    form.mistakeTrigger,
    form.pattern,
    form.shortNote,
    saveProblem,
    saving,
  ]);

  useEffect(() => {
    if (workspaceSaveState !== "saved") {
      return;
    }

    const timer = window.setTimeout(() => {
      setWorkspaceSaveState("idle");
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [workspaceSaveState]);

  useEffect(() => {
    if (restoredViewRef.current || problems.length === 0) {
      return;
    }

    restoredViewRef.current = true;
    const activeProblemId = persistedViewState.activeProblemId;
    if (!activeProblemId) {
      return;
    }

    const matchedProblem = problems.find((problem) => problem._id === activeProblemId);
    if (!matchedProblem) {
      return;
    }

    if (persistedViewState.drawerOpen) {
      openEditDrawer(matchedProblem);
      return;
    }
    openStudyView(matchedProblem);
  }, [
    hydrateProblemDetails,
    openEditDrawer,
    openStudyView,
    persistedViewState.activeProblemId,
    persistedViewState.drawerMode,
    persistedViewState.drawerOpen,
    problems,
    syncFormFromProblem,
  ]);

  const pendingMutations = useRef(new Set<string>());
  const commitProgress = useCallback(async (problem: Problem, path: string, method: string, body: object) => {
    if (pendingMutations.current.has(problem._id)) return;
    const setAtStart = currentSetRef.current;
    pendingMutations.current.add(problem._id);
    try {
      const { problem: saved } = await api<{ problem: Problem }>(path, { method, body: JSON.stringify(body) });
      if (setAtStart !== currentSetRef.current) return;
      removeLocalProgressItem(saved._id);
      upsertProblem(saved);
      setActiveProblem(current => current?._id === saved._id ? saved : current);
      setNow(Date.now());
      return saved;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save progress.");
    } finally {
      pendingMutations.current.delete(problem._id);
    }
  }, [upsertProblem]);
  const updateConfidence = useCallback(async (problem: Problem, confidence: RecallConfidence | null) => {
    await commitProgress(problem, `/api/problems/${problem._id}`, "PATCH", { confidence });
  }, [commitProgress]);

  const updateStatus = useCallback(async (problem: Problem, status: Status) => {
    const saved = await commitProgress(problem, `/api/problems/${problem._id}`, "PATCH", { status, srsIntervals: activeSrsPreset.intervals });
    if (!saved || problem.status === status) return;
    if (status === "solved" || status === "revisit") {
      appendActivityRecord(status, saved, saved.topic, new Date(saved.updatedAt));
    }
    if (status === "solved") {
      setJustSolvedIds(prev => new Set(prev).add(saved._id));
      setTimeout(() => setJustSolvedIds(prev => { const next = new Set(prev); next.delete(saved._id); return next; }), 1000);
    }
  }, [activeSrsPreset.intervals, appendActivityRecord, commitProgress]);

  useProblemKeyboardNavigation({
    sortedFilteredProblems,
    focusedProblemId: kbFocusedId,
    setFocusedProblemId: setKbFocusedId,
    updateStatus,
    openStudyView,
    openEditDrawer,
    openProblemLink,
  });

  const completeRevision = useCallback(async (problem: Problem) => {
    if (pendingMutations.current.has(problem._id)) return;
    setCompletingRevisionIds(prev => new Set(prev).add(problem._id));
    const saved = await commitProgress(problem, `/api/problems/${problem._id}/revision`, "POST", { srsIntervals: activeSrsPreset.intervals });
    if (saved) appendActivityRecord("revision", saved, saved.topic, new Date(saved.lastRevisionAt || saved.updatedAt));
    setCompletingRevisionIds(prev => { const next = new Set(prev); next.delete(problem._id); return next; });
  }, [activeSrsPreset.intervals, appendActivityRecord, commitProgress]);

  const snoozeRevision = useCallback(async (problem: Problem, days = 1) => {
    if (pendingMutations.current.has(problem._id)) return;
    setSnoozingRevisionIds(prev => new Set(prev).add(problem._id));
    await commitProgress(problem, `/api/problems/${problem._id}/snooze`, "POST", { days });
    setSnoozingRevisionIds(prev => { const next = new Set(prev); next.delete(problem._id); return next; });
  }, [commitProgress]);

  const deleteProblem = useCallback(async (problemId: string) => {
    try {
      await api(`/api/problems/${problemId}`, { method: "DELETE" });
      removeLocalProgressItem(problemId);

      // Only remove from UI after confirmed server deletion.
      // Removing before the await would permanently lose the problem on network failure.
      removeProblem(problemId);
      if (activeProblem?._id === problemId) {
        setDrawerOpen(false);
        setActiveProblem(null);
      }
      void loadData({ silent: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete problem");
    }
  }, [activeProblem, loadData, problems, removeProblem, setDrawerOpen, setActiveProblem, setError]);

  const togglePin = useCallback(async (problem: Problem) => {
    await commitProgress(problem, `/api/problems/${problem._id}`, "PATCH", { isPinned: !problem.isPinned });
  }, [commitProgress]);

  const visibleProgress =
    visibleStats && visibleStats.totalProblems > 0
      ? Math.round((visibleStats.solvedProblems / visibleStats.totalProblems) * 100)
      : 0;

  const dashboardView = (
    <div className="app-shell focus-mode">
      <a className="skip-link" href="#workspace-content">Skip to workspace</a>
      <AppSidebar
        isOpen={mobileSidebarOpen}
        selectedTopic={selectedTopic}
        selectedProblemSet={selectedProblemSet}
        topics={topics}
        problemCount={problems.length}
        generalNotesCount={generalNotes.length}
        dueRevisionCount={dueRevisionProblems.length}
        topicStatsMap={topicStatsMap}
        onOpen={() => setMobileSidebarOpen(true)}
        onClose={() => setMobileSidebarOpen(false)}
        onRefresh={() => void loadData()}
        onProblemSetChange={(set) => {
          currentSetRef.current = set; refreshId.current++; setProblems([]); setTopics([]); setActivities([]); setLoading(true); setSelectedProblemSet(set); focusTopicList("all", "all"); setSearch("");
        }}
        onFocusTopic={focusTopicList}
        onOpenRevision={() => {
          focusTopicList("revision", "revisit");
          setStatusFilter("revisit");
          setMobileSidebarOpen(false);
        }}
        onOpenGeneralNotes={() => {
          focusTopicList("general_notes", "all");
          setStatusFilter("all");
          setMobileSidebarOpen(false);
        }}
      />

      <main className="content" id="workspace-content" tabIndex={-1}>
        <AppHero
          heading={selectedTopic === "general_notes" ? "Study notes" : selectedTopic === "revision" ? "Revision" : activeProblem ? "Problem workspace" : selectedTopicData?.name ?? "Study overview"}
          editMode={editMode}
          exportingData={exportingData}
          onAdd={() => openAddDrawer()}
          onToggleEditMode={() => setEditMode((value) => !value)}
          onRefresh={() => void loadData()}
          onExport={() => void handleExportData()}
          onLogout={onLogout}
        />

        {detailLoading && <p className="loading-state" role="status">Opening problem…</p>}
        {temporary && <p className="demo-notice">{demo ? "Demo workspace with sample progress" : "Temporary practice workspace"} · Changes last until the server restarts.</p>}
        {error && <div role="alert" className="banner error">{error} <button onClick={() => { void loadData(); void loadGeneralNotes().catch(err => setError(err.message)); }}>Retry</button></div>}

        {!loading && !error && selectedTopic === "all" && !activeProblem && <StudyPlan streak={activityInsights.currentStreak} problems={problems} activities={activities} now={nowDate}
          due={dueRevisionProblems.map(item => item.problem)} onStudy={openStudyView} onRevision={() => focusTopicList("revision", "revisit")} />}
        {selectedTopic === "general_notes" ? (
          <GeneralNotesView
            notes={generalNotes}
            onOpenCreate={() => {
              setEditingGeneralNote(null);
              setGeneralNoteModalOpen(true);
            }}
            onOpenEdit={(note) => {
              setEditingGeneralNote(note);
              setGeneralNoteModalOpen(true);
            }}
            onDeleteNote={handleDeleteGeneralNote}
            onTogglePinNote={handleTogglePinGeneralNote}
            isFocusMode={true}
          />
        ) : (
          <>
            {selectedTopic !== "revision" && !activeProblem && <DashboardStats
              selectedTopic={selectedTopic}
              visibleStats={visibleStats}
              visibleProgress={visibleProgress}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
            />}

        {!activeProblem && selectedTopic === "revision" ? (
          <div className="revisit-subtabs-bar">
            <div className="revisit-segmented-control">
              <button
                type="button"
                className={`revisit-tab-btn ${revisitSubTab === "queue" ? "active" : ""}`}
                onClick={() => setRevisitSubTab("queue")}
              >
                <span>Revision queue</span>
                <span className="revisit-tab-count">{dueRevisionProblems.length + sidebarRevisionProblems.length}</span>
              </button>
              <button
                type="button"
                className={`revisit-tab-btn ${revisitSubTab === "heatmap" ? "active" : ""}`}
                onClick={() => setRevisitSubTab("heatmap")}
              >
                <span>Activity</span>
                {activityInsights.currentStreak > 0 ? (
                  <span className="revisit-streak-badge">🔥 {activityInsights.currentStreak}d</span>
                ) : null}
              </button>
              <button
                type="button"
                className={`revisit-tab-btn ${revisitSubTab === "all" ? "active" : ""}`}
                onClick={() => setRevisitSubTab("all")}
              >
                <span>Analytics</span>
              </button>
            </div>
            {/* Inline streak badge on Queue tab too */}
            {revisitSubTab === "queue" && activityInsights.currentStreak > 0 ? (
              <div className="revision-streak-inline">
                🔥 {activityInsights.currentStreak} day streak
              </div>
            ) : null}

            {revisitSubTab === "queue" ? (
              <div className="revisit-toolbar">
                <div className="srs-preset-control" title={activeSrsPreset.desc}>
                  <span className="srs-preset-label">Schedule:</span>
                  <select
                    className="srs-preset-select"
                    aria-label="Revision schedule" disabled={rescheduling} value={srsPresetKey}
                    onChange={(e) => handleSrsPresetChange(e.target.value as SrsPresetKey)}
                  >
                    {Object.values(SRS_PRESETS).map((preset) => (
                      <option key={preset.key} value={preset.key}>
                        {preset.name} ({preset.badge})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="revisit-search-box">
                  <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                  <input
                    type="text"
                    aria-label="Search revisions" placeholder="Search revision…"
                    value={revisionSearch}
                    onChange={(e) => setRevisionSearch(e.target.value)}
                  />
                  {revisionSearch ? (
                    <button type="button" aria-label="Clear revision search" className="clear-search-btn" onClick={() => setRevisionSearch("")}>×</button>
                  ) : null}
                </div>

                <div className="revisit-diff-pills">
                  {(["all", "Easy", "Medium", "Hard"] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      className={`diff-filter-pill ${diff.toLowerCase()} ${revisionDifficulty === diff ? "active" : ""}`}
                      onClick={() => setRevisionDifficulty(diff)}
                    >
                      {diff === "all" ? "All Diff" : diff}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {!activeProblem && selectedTopic === "revision" && revisitSubTab === "heatmap" ? (
          <ActivityInsightsPanel
            insights={activityInsights}
            scopeLabel={selectedTopicData?.name ?? "All topics"}
            problemLookup={problemLookup}
            nowDate={nowDate}
            onOpenProblem={(problemId) => {
              void openProblemById(problemId);
            }}
            onCompleteRevision={(problemId) => {
              const matchedProblem = problemLookup.get(problemId);
              if (matchedProblem && isRevisionActionable(matchedProblem, nowDate)) {
                void completeRevision(matchedProblem);
              }
            }}
            onFilterTopic={(topicId) => focusTopicList(topicId, "all")}
          />
        ) : null}

        {!activeProblem && selectedTopic === "revision" && revisitSubTab === "all" ? (
          <AnalyticsDashboard
            problems={problems}
            activities={activities}
            nowDate={nowDate}
            onTopic={id => focusTopicList(id, "all")}
          />
        ) : null}

        {!activeProblem && selectedTopic === "revision" && revisitSubTab === "queue" ? (
          <RevisionDashboard
            presetName={activeSrsPreset.name}
            presetDesc={activeSrsPreset.desc}
            intervalCount={activeSrsPreset.intervals.length}
            revisionCount={revisionProblems.length}
            dueItems={filteredDueRevisionProblems}
            upcomingItems={filteredSidebarRevisionProblems}
            revisedTodayItems={filteredRevisedTodayProblems}
            allUpcomingItems={sidebarRevisionProblems}
            nextRevisionCandidate={nextRevisionCandidate}
            completingRevisionIds={completingRevisionIds}
            snoozingRevisionIds={snoozingRevisionIds}
            currentStreak={activityInsights.currentStreak}
            dueLaneExpanded={dueLaneExpanded}
            comingUpLaneExpanded={comingUpLaneExpanded}
            revisedTodayLaneExpanded={revisedTodayLaneExpanded}
            setDueLaneExpanded={setDueLaneExpanded}
            setComingUpLaneExpanded={setComingUpLaneExpanded}
            setRevisedTodayLaneExpanded={setRevisedTodayLaneExpanded}
            onStartRevision={startRevisionPractice}
            onOpenWorkspace={handleWorkspaceClick}
            onCompleteRevision={(problem) => void completeRevision(problem)}
            onSnoozeRevision={(problem, days) => void snoozeRevision(problem, days)}
            onOpenLink={openProblemLink}
          />
        ) : null}

        {activeProblem && !drawerOpen ? (
          <ProblemWorkspaceView
            activeProblem={activeProblem}
            activeRevisionState={activeRevisionState}
            form={form}
            setForm={update => {
              const next = typeof update === "function" ? update(form) : update;
              rememberChanges(activeProblem._id, form, next);
              setWorkspaceSaveState("dirty"); setForm(next);
            }}
            workspaceSaveState={workspaceSaveState}
            lastSavedAt={lastSavedAt}
            activeWorkspaceIndex={activeWorkspaceIndex}
            workspaceProblemIds={workspaceProblemIds}
            previousWorkspaceProblem={previousWorkspaceProblem}
            nextWorkspaceProblem={nextWorkspaceProblem}
            saving={saving}
            completingRevisionIds={completingRevisionIds}
            onOpenStudyView={openStudyView}
            onBackToList={() => { viewVersion.current++; setActiveProblem(null); }}
            onOpenProblemLink={openProblemLink}
            onCompleteRevision={(prob) => void completeRevision(prob)}
            onConfidenceChange={updateConfidence}
            onOpenEditDrawer={openEditDrawer}
            onSaveProblem={() => void saveProblem()}
          />
        ) : selectedTopic !== "revision" ? (
          <>
            <ProblemListView
              search={search}
              sortByFilter={sortByFilter}
              difficultyFilter={difficultyFilter}
              ratingFilter={ratingFilter}
              selectedTopic={selectedTopic}
              selectedTopicName={selectedTopicData?.name ?? null}
              statusFilter={statusFilter}
              filteredProblemCount={filteredProblems.length}
              groupedByTopicAndSection={groupedByTopicAndSection}
              loading={loading}
              editMode={editMode}
              expandedTopics={expandedTopics}
              deferredSearch={deferredSearch}
              revisionStateMap={revisionStateMap}
              problemCategoryMap={problemCategoryMap}
              nowDate={nowDate}
              justSolvedIds={justSolvedIds}
              kbFocusedId={kbFocusedId}
              sectionRowLimit={sectionRowLimit}
              setSearch={setSearch}
              setSortByFilter={setSortByFilter}
              setDifficultyFilter={setDifficultyFilter}
              setRatingFilter={setRatingFilter}
              setSectionRowLimit={setSectionRowLimit}
              onQuickAdd={() => openAddDrawer(selectedTopic !== "all" ? selectedTopic : undefined)}
              onToggleTopicExpanded={toggleTopicExpanded}
              onOpenStudy={handleWorkspaceClick}
              onToggleStatus={updateStatus}
              onOpenEdit={openEditDrawer}
              onTogglePin={togglePin}
              onOpenLink={openProblemLink}
              onDelete={deleteProblem}
            />
          </>
        ) : null}
          </>
        )}
      </main>

      <ProblemDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        activeProblem={activeProblem}
        activeRevisionState={activeRevisionState}
        form={form}
        setForm={setForm}
        saving={saving}
        topics={topics}
        error={error}
        onClose={() => { viewVersion.current++; setDrawerOpen(false); }}
        onSave={() => void saveProblem()}
        onOpenLink={openProblemLink}
      />

      {previewNoteProblem ? (
        <NotesPreviewModal
          problem={previewNoteProblem}
          onClose={() => setPreviewNoteProblem(null)}
          onOpenWorkspace={(prob) => openStudyView(prob)}
          onOpenEdit={(prob) => openEditDrawer(prob)}
          onOpenLink={(prob) => openProblemLink(prob)}
        />
      ) : null}

      <GeneralNoteModal
        isOpen={generalNoteModalOpen}
        note={editingGeneralNote}
        onClose={() => setGeneralNoteModalOpen(false)}
        onSave={handleSaveGeneralNote}
      />
    </div>
  );

  return dashboardView;
}
