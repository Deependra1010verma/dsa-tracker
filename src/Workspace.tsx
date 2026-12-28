import { splitView, allowPreload } from "./utils/splitView";
import { beginPositionSync, usePositionReady } from "./theory/positionSync";
import { PositionNotice } from "./theory/PositionNotice";
import { continueConcept, lessonPosition, interviewPosition } from "./theory/continuation";
import { unpackProblemList, type CompactProblemList } from "./api/problemList";
import { streakFromDays, unpackActivityPage, type ActivityPage, type CompactActivityPage } from "./api/activityView";
import PersonalPractice from "./components/PersonalPractice";
import LearningHome from "./components/LearningHome";
import { companyAssociations } from "./utils/problemCompanies";
import type { LibraryFilters } from "./appTypes";
import type {Card as TutorCard} from "./api/tutor/contract";
import { useStudyPreferences } from "./hooks/useStudyPreferences";
import { rankDueReviews } from "./utils/studyRecommendations";
import type { StudyEvidence } from "./api/studyEvidence";
import {draftSlot,readLocal,writeLocal,localKey} from "./utils/drafts";
import { recoveryScopeHeader } from "./api/legacyProgress";
import { hasUnclaimedDeviceRecovery, scopedRecoveryExport } from "./utils/legacyRecovery";
const BackupDialog = splitView(()=>import("./components/BackupDialog").then(m=>({default:m.BackupDialog})));
import { interviewFocus } from "./utils/interviewFocus";
import { readDraft, rebaseDraft, draftBase, rememberChanges, acknowledgeDraft } from "./utils/workspaceDraft";
import { safeWebUrl } from "./api/webUrl";
import {  Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { GeneralNote, RecallConfidence } from "./api/types";
import type { ReviewOutcomeSubmission } from "./api/reviewOutcome";
import { GeneralNotesView } from "./components/GeneralNotesView";
import type { Section as JavaSection } from "./components/JavaLearningView";
import { capstoneRef, coreCapstoneRef, dsaInterviewRef, interviewCurricula, type InterviewSuggestion } from "./api/interview/contract";
import { coreLessonCatalog, coreLessonEntries, type CoreLessonReference } from "./api/learning/coreCatalog";
import { javaCollectionsRef, javaEqualityRef, javaOrderingRef, javaGenericsRef, javaViewsRef, javaIterationRef, javaStreamsRef, javaCollectorsRef, javaParallelRef, javaCustomCollectorsRef, javaInternalsRef, javaConcurrentCollectionsRef, type LearningReference } from "./api/learning/identity";
const GeneralNoteModal = splitView(()=>import("./components/GeneralNoteModal").then(m=>({default:m.GeneralNoteModal})));
import { deriveRevisionState, type RevisionScheduleShape, SRS_PRESETS, type SrsPresetKey } from "./revision";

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
  ApiError, persistViewState,
  readPersistedViewState,
  deduplicateProblems,
  mergeActivityRecords,
  isRevisionActionable,
  api,
} from "./utils/storageUtils";

const NotesPreviewModal = splitView(()=>import("./components/NotesPreviewModal").then(m=>({default:m.NotesPreviewModal})));
const ActivityInsightsPanel = splitView(()=>import("./components/ActivityInsightsPanel").then(m=>({default:m.ActivityInsightsPanel})));
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { ProblemWorkspaceView } from "./components/ProblemWorkspaceView";
import { ProblemDrawer } from "./components/ProblemDrawer";
import { StudyPlan } from "./components/StudyPlan";
import { DashboardStats } from "./components/DashboardStats";
import { AppSidebar } from "./components/AppSidebar";
import { navigationAliases, workspaceCommands, workspaceLocation } from "./workspaceNavigation";
import { AppHero } from "./components/AppHero";
import { ProblemListView, type ProblemTopicGroup } from "./components/ProblemListView";
const RevisionDashboard = splitView(()=>import("./components/RevisionDashboard").then(m=>({default:m.RevisionDashboard})));
import { useProblemKeyboardNavigation } from "./hooks/useProblemKeyboardNavigation";

const coreViews = Object.fromEntries(coreLessonEntries.map(({ ref, title }) => [ref, {
  topic: ref, title, action: "Review " + title,
}])) as Record<CoreLessonReference, { topic: string; title: string; action: string }>;
const javaViews = {
  [javaCollectionsRef]: { topic: "java_collections", title: "Java Collections", action: "Open Java review" },
  [javaEqualityRef]: { topic: "java_equality", title: "Equality and hash keys", action: "Open equality review" },
  [javaOrderingRef]: { topic: "java_ordering", title: "Ordering and comparators", action: "Open ordering review" },
  [javaGenericsRef]: { topic: "java_generics", title: "Generics for collection APIs", action: "Open generics review" },
  [javaViewsRef]: { topic: "java_views", title: "Collection Views and Copies", action: "Open views and copies review" },
  [javaIterationRef]: { topic: "java_iteration", title: "Iteration and Mutation", action: "Open iteration review" },
  [javaStreamsRef]: { topic: "java_streams", title: "Transforming Collections with Streams", action: "Open streams review" },
  [javaCollectorsRef]: { topic: "java_collectors", title: "Aggregating with Collectors", action: "Open collectors review" },
  [javaParallelRef]: { topic: "java_parallel", title: "Parallel Execution and Safe Reductions", action: "Open reductions review" },
  [javaCustomCollectorsRef]: { topic: "java_custom_collectors", title: "Custom Collectors and Split-and-Combine Testing", action: "Open custom collectors review" },
  [javaInternalsRef]: { topic: "java_internals", title: "Collection Internals and Performance", action: "Open collection internals review" },
  [javaConcurrentCollectionsRef]: { topic: "java_concurrent_collections", title: "Concurrent Collections and Work Handoffs", action: "Open concurrent collections review" },
  ...coreViews,
} as const;
const javaReferences = Object.keys(javaViews) as LearningReference[];

type CalendarData = { schedules: (RevisionScheduleShape & Pick<Problem, "_id" | "status" | "solvedAt">)[]; revised: string[] };

const Finder=splitView(()=>import("./components/WorkspaceFinder"));
const CareerHub=splitView(()=>import("./components/career/CareerHub"));
function topicFromHash(hash: string) {
  const lesson = lessonPosition(hash);
  if (lesson) return javaViews[lesson.ref].topic;
  const interview=interviewPosition(hash);
  if (interview) return interview.content===capstoneRef ? interviewTopic : coreInterviewTopic;
  if (hash === "#learn/interview/" + coreCapstoneRef) return coreInterviewTopic;
  if (hash === "#learn/interview/" + capstoneRef) return interviewTopic;
  if (Object.hasOwn(navigationAliases, hash)) return navigationAliases[hash];
  if (["#home", "#settings", "#revision", "#tutor"].includes(hash)) return hash.slice(1);
  if (hash.startsWith("#engineering")) return "engineering";
  if (hash.startsWith("#knowledge")) return "knowledge";
  if (hash.startsWith("#dsa/mixed")) return "mixed_practice";
  if (hash.startsWith("#tutor?skill=")) return "tutor";
  if (hash.startsWith("#tutor/challenge/")) return "tutor_challenge";
  if (hash === "#dsa/interview") return "dsa_interview";
  if (hash==="#practice" || hash.startsWith("#practice?")) return "practice";
  if (hash === "#dsa") return "all";
  if (hash === "#learn" || /^#learn\/(topic|subject|lesson|interview)\//.test(hash)) return "theory";
  if (hash === "#theory" || hash.startsWith("#theory/")) return "theory";
  const career = /^#career\/(mission|projects)(?:\/|$)/.exec(hash)?.[1] ??
    /^#career\/(planner)(?:\?|$)/.exec(hash)?.[1] ??
    /^#career\/(interviews|assessments)$/.exec(hash)?.[1] ??
    (/^#career\/interviews\/(?:(?:decision|external)\/[a-z]+:[a-z-]+|decision\/project:(?:tradeoff|ownership)\/[a-f0-9-]{36}|round\/[a-f0-9-]+\/\d+)$/.test(hash) ? "interviews" : undefined) ??
    (/^#career\/interviews\/practice\/[a-z]+:[a-z-]+$/.test(hash) ? "interviews" : undefined);
  return career ? "career_" + career : undefined;
}

const PracticeHub=splitView(()=>import("./components/PracticeHub"));
const EngineeringLab=splitView(()=>import("./components/EngineeringLab"));
const KnowledgeMap=splitView(()=>import("./components/KnowledgeMap"));
const StudyTutor = splitView(() => import("./components/StudyTutor"));
const MixedPractice=splitView(()=>import("./components/MixedPractice"));
const TutorChallenge = splitView(() => import("./components/DsaChallengeLab").then(m => ({default:m.DsaChallengeLab})));
const Course = splitView(() => import("./theory/Course"));
const TheoryStudio = splitView(() => import("./theory/WorkspaceStudio"));
const JavaLearningView = splitView(() => import("./components/JavaLearningView").then(({ JavaLearningView }) => ({ default: JavaLearningView })));
const InterviewLab = splitView(() => import("./components/InterviewLab").then(({ InterviewLab }) => ({ default: InterviewLab })));
// Intent only loads public UI chunks. No learner data or exercise requests.
const destinations = new Map([
  ["#learn", Course.preload], ["#practice", PracticeHub.preload],
  ["#tutor", StudyTutor.preload], ["#knowledge", KnowledgeMap.preload],
  ["#revision", RevisionDashboard.preload], ["#dsa/revision",RevisionDashboard.preload],
  ["#career/planner",CareerHub.preload], ["#career/interviews",CareerHub.preload],
]);
function prepareDestination(href: string) {
  if (!allowPreload()) return;
  void destinations.get(href)?.().catch(()=>{ /* Retry on demand. */ });
}
const interviewTopic = "java_interview";
const coreInterviewTopic = "core_java_interview";
const PilotEvidenceOverview = splitView(() => import("./components/PilotEvidenceOverview").then(({ PilotEvidenceOverview }) => ({ default: PilotEvidenceOverview })));
function PilotEvidencePanel({ mode, onOpen, onInterview }: { mode?: "patterns" | "mistakes"; onInterview:()=>void; onOpen: (id: string, attempt?: string) => void }) {
  const [open, setOpen] = useState(location.hash === "#dsa");
  useEffect(()=>{
    const enter=()=>{if(location.hash==="#dsa")setOpen(true);};
    window.addEventListener("hashchange",enter);
    return ()=>window.removeEventListener("hashchange",enter);
  },[]);
  if (mode) return <section className="practice-strip pilot-overview">
    <Suspense fallback={<p role="status">Opening evidence summary…</p>}>
      <PilotEvidenceOverview mode={mode} onInterview={onInterview} onOpen={onOpen} />
    </Suspense>
  </section>;
  return <details id="dsa" open={open} className="practice-strip pilot-overview" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>DSA Intelligence</summary>
    {open && <Suspense fallback={<p role="status">Opening evidence summary…</p>}>
      <PilotEvidenceOverview onInterview={onInterview} onOpen={onOpen} />
    </Suspense>}
  </details>;
}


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

const emptyFilters: LibraryFilters = {company:"",pattern:"",due:false,notes:false,bookmarked:false,revisit:false};

function isOlderProblem(incoming: Problem, current: Problem) {
  if (incoming.__v !== undefined && current.__v !== undefined && incoming.__v !== current.__v) {
    return incoming.__v < current.__v;
  }
  return Date.parse(incoming.updatedAt) < Date.parse(current.updatedAt);
}

export default function Workspace({ onLogout, temporary, demo, draftScope }: { onLogout: () => void; temporary: boolean; demo: boolean; draftScope: string }) {
  const studyPreferences = useStudyPreferences();
  const [javaSection, setJavaSection] = useState<JavaSection>(() => lessonPosition(location.hash)?.section ?? "Learn");
  const persistedViewState = useMemo(() => readPersistedViewState(), []);
  const [backupOpen,setBackupOpen]=useState(false);
  const [deviceRecovery, setDeviceRecovery] = useState(() => hasUnclaimedDeviceRecovery(draftScope));
  const [exportingData, setExportingData] = useState(false);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [confirmedProblems, setProblems] = useState<Problem[]>([]);
  const pinQueue = useRef(new Map<string,boolean>());
  const [pendingPins,setPendingPins] = useState(new Map<string,boolean>());
  const problems = useMemo(()=>confirmedProblems.map(p=>pendingPins.has(p._id) ? {...p,isPinned:pendingPins.get(p._id)!,bookmarkSaving:true} : p),[confirmedProblems,pendingPins]);
  const [filters,setFilters]=useState({...emptyFilters,...persistedViewState.filters, ...(location.hash === "#dsa/bookmarks" ? {bookmarked: true} : {})});
  const [notesOpen,setNotesOpen]=useState(!!persistedViewState.notesOpen);
  const companyNamesByProblem = useMemo(() => new Map(problems.map(problem => [
    problem._id, companyAssociations(problem).map(company => company.name),
  ])), [problems]);
  const companies = useMemo(() => Array.from(new Map([...companyNamesByProblem.values()].flat()
    .map(name => [name.toLowerCase(), name] as const)).values()).sort(), [companyNamesByProblem]);
  const patterns=useMemo(()=>Array.from(new Set(problems.map(p=>p.pattern).filter((p):p is string=>!!p))).sort(),[problems]);
  const [hasLegacySet, setHasLegacySet] = useState(false);
  type HistoricalActivity = { _id: string; problemId: string; topic: { _id: string; name: string }; kind: string; occurredAt: string };
  const [historicalActivities, setHistoricalActivities] = useState<HistoricalActivity[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(persistedViewState.search ?? "");
  const [statusFilter, setStatusFilter] = useState<Status | "all" | "revisit">(persistedViewState.statusFilter ?? "all");
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | "all">(persistedViewState.difficultyFilter ?? "all");
  const [ratingFilter, setRatingFilter] = useState<RatingFilterOption>(persistedViewState.ratingFilter ?? "all");
  const [focusFilter,setFocusFilter]=useState(persistedViewState.focusFilter??"");
  const [sortByFilter, setSortByFilter] = useState<SortByOption>(persistedViewState.sortByFilter??"optimal");
  const [finding,setFinding]=useState(false);
  const [interviewPreset,setInterviewPreset]=useState<{content:string;minutes:number}>();
  const [returnToSession,setReturnToSession]=useState(()=>readLocal<boolean>(localKey("session-return"))??false);
  useEffect(()=>{const keys=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setFinding(v=>!v);}};window.addEventListener("keydown",keys);return()=>window.removeEventListener("keydown",keys);},[]);
  // Start reusable metadata alongside its route chunk, only on actual entry.
  useEffect(() => {
    if (finding) void api("/api/discovery").catch(() => {});
  }, [finding]);
  const [selectedTopic, setSelectedTopic] = useState(() => topicFromHash(location.hash) ?? persistedViewState.selectedTopic ?? "home");
  useEffect(() => {
    if (selectedTopic === "practice") void api("/api/practice/catalog").catch(() => {});
  }, [selectedTopic]);
  useState(()=>{beginPositionSync(draftScope);return null;});
  const positionReady=usePositionReady();
  const [navigationHash, setNavigationHash] = useState(location.hash);
  const [collapsed, setCollapsed] = useState(() => readLocal(localKey("sidebar-collapsed")) === true);
  const [pins, setPins] = useState(() => {
    const saved = readLocal<unknown>(localKey("navigation-pins"));
    return Array.isArray(saved) ? workspaceCommands.filter(item => saved.includes(item.href)).map(item => item.href).slice(0, 4) : [];
  });

  const theoryActive = selectedTopic === "theory";
  const [theoryRefresh, setTheoryRefresh] = useState(0);
  const interviewContent = selectedTopic === interviewTopic ? capstoneRef
    : selectedTopic === coreInterviewTopic ? coreCapstoneRef : selectedTopic==="dsa_interview" ? dsaInterviewRef : null;
  const interviewActive = interviewContent !== null;
  useEffect(()=>{if(!interviewActive)setInterviewPreset(undefined);},[interviewActive]);
  const [interviewRefresh, setInterviewRefresh] = useState(0);
  const [interviewSuggestion, setInterviewSuggestion] = useState<InterviewSuggestion | null>(null);
  useEffect(() => {
    if (selectedTopic !== "all") return;
    const controller = new AbortController();
    void api<{ suggestion: InterviewSuggestion | null }>("/api/interviews/recommendation", { signal: controller.signal })
      .then(({ suggestion }) => setInterviewSuggestion(suggestion)).catch(() => { if (!controller.signal.aborted) setInterviewSuggestion(null); });
    return () => controller.abort();
  }, [selectedTopic, interviewRefresh]);
  const [learningRefresh, setLearningRefresh] = useState(0);
  const [learningSummaries, setLearningSummaries] = useState<Partial<Record<LearningReference, string>>>({});
  const [learningSummaryError, setLearningSummaryError] = useState(false);
  useEffect(() => {
    if (selectedTopic !== "all") return;
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      const request = controller = new AbortController();
      void api<{ summaries: Partial<Record<LearningReference, string>> }>("/api/learning", { signal: request.signal })
        .then(({ summaries }) => { if (!request.signal.aborted) { setLearningSummaries(summaries); setLearningSummaryError(false); } })
        .catch(() => { if (!request.signal.aborted) setLearningSummaryError(true); });
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { controller?.abort(); window.removeEventListener("focus", refresh); };
  }, [selectedTopic, learningRefresh]);
  const currentLesson = javaReferences.find((ref) => javaViews[ref].topic === selectedTopic);
  const javaActive = currentLesson !== undefined;
  const lessonRef = currentLesson ?? javaCollectionsRef;
  const coreActive = coreLessonEntries.some(({ ref }) => ref === lessonRef);
  const [selectedProblemSet, setSelectedProblemSet] = useState<string>(persistedViewState.selectedProblemSet ?? "set1");
  const currentSetRef = useRef(selectedProblemSet);
  const [drawerOpen, setDrawerOpen] = useState(Boolean(persistedViewState.activeProblemId && persistedViewState.drawerOpen));
  const [activeProblem, setActiveProblem] = useState<Problem | null>(null);
  const [comparison,setComparison]=useState<Problem|null>(null);
  const [evidenceAttemptId, setEvidenceAttemptId] = useState<string>();
  const [previewNoteProblem, setPreviewNoteProblem] = useState<Problem | null>(null);
  const [generalNotes, setGeneralNotes] = useState<GeneralNote[]>([]);
  const [generalNoteModalOpen, setGeneralNoteModalOpen] = useState(false);
  const [noteLearningItem, setNoteLearningItem] = useState<string>();
  const [editingGeneralNote, setEditingGeneralNote] = useState<GeneralNote | null>(null);

  const { workspace, page } = workspaceLocation(selectedTopic, navigationHash, javaActive);
  const [drawerSection, setDrawerSection] = useState("");
  const [practiceOpen, setPracticeOpen] = useState(false);
  // Read the committed selection. location.hash can already describe a future render.
  const routeWorkspace = workspaceLocation(selectedTopic, "", javaActive).workspace;
  const needsList = routeWorkspace === "dsa" || selectedTopic === "revision" ||
    (selectedTopic === "home" && practiceOpen) || drawerSection === "dsa";
  const needsCalendar = !needsList && (routeWorkspace === "today" || drawerSection === "today");
  const needsNotes = javaActive || selectedTopic === "general_notes";
  const noteRead = useRef<AbortController | undefined>(undefined);
  const cancelNotes = useCallback(() => noteRead.current?.abort(), []);
  const loadGeneralNotes = useCallback(async () => {
    cancelNotes();
    const controller = noteRead.current = new AbortController();
    try {
      const { notes } = await api<{ notes: GeneralNote[] }>("/api/general-notes", { signal: controller.signal });
      if (!controller.signal.aborted) setGeneralNotes(notes);
    } catch (error) {
      if (!controller.signal.aborted) throw error;
    }
  }, [cancelNotes]);
  useEffect(() => {
    if (!needsNotes) return;
    void loadGeneralNotes().catch(err => setError(err instanceof Error ? err.message : "Could not load notes."));
    return cancelNotes;
  }, [needsNotes, loadGeneralNotes, cancelNotes]);

  const handleDeleteGeneralNote = async (noteId: string) => {
    if (!window.confirm("Archive this study note? A workspace backup includes archived notes.")) return;
    try {
      await api(`/api/general-notes/${noteId}`, { method: "DELETE" });
      cancelNotes();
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
        cancelNotes();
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
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(() => new Set(persistedViewState.expandedTopics));
  type DrawerDraft = {form:ProblemFormState; version?:string; revision?:number; clientId:string};
  const drawerIdentity=useRef("");
  const drawerRevision=useRef<number|undefined>(undefined);
  const drawerVersion=useRef<string|undefined>(undefined);
  const drawerSlot=(id?:string)=>draftSlot("drawer:"+(id??"new:"+currentSetRef.current));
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
  const [revisitSubTab, setRevisitSubTab] = useState<"queue" | "heatmap" | "all">(location.hash === "#activity" ? "heatmap" : "queue");
  const [revisionSearch, setRevisionSearch] = useState("");
  const [revisionDifficulty, setRevisionDifficulty] = useState<Difficulty | "all">("all");
  const [srsPresetKey, setSrsPresetKey] = useState<SrsPresetKey>(() => {
    try {
      const saved = localStorage.getItem(localKey("dsa_srs_preset")) ?? (!demo ? localStorage.getItem("dsa_srs_preset") : null);
      if (saved && Object.hasOwn(SRS_PRESETS, saved)) return saved as SrsPresetKey;
    } catch { /* Use the default schedule when browser storage is unavailable. */ }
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
      await loadData({ silent: true });
      try {
        localStorage.setItem(localKey("dsa_srs_preset"), newKey);
      } catch {
        setError("The schedule was updated. This browser could not retain your preset preference.");
      }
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
  const listRead = useRef<AbortController | null>(null);
  const freshSet = useRef({ set: "", until: 0 });
  const needsActivityHistory = selectedTopic === "revision" && revisitSubTab !== "queue";
  const activityKey = selectedProblemSet + (needsActivityHistory ? ":history" : ":study");
  const freshActivity = useRef({ key: "", until: 0 });
  const [activitySource, setActivitySource] = useState({
    key: "", earlierRun: undefined as ActivityPage["earlierRun"], hasMore: false,
  });
  const activityReady = activitySource.key === activityKey;
  const currentStreak = useMemo(() => {
    if (!activityReady) return 0;
    if (!activitySource.earlierRun) return activityInsights.currentStreak;
    const days = new Set(activities.map(event => toDateKey(new Date(event.occurredAt))));
    return streakFromDays(days, nowDate, undefined, activitySource.earlierRun);
  }, [activities, activityInsights.currentStreak, activityReady, activitySource.earlierRun, nowDate]);
  const [calendar, setCalendar] = useState<CalendarData>();
  const [readError, setReadError] = useState("");
  const [retryRead, setRetryRead] = useState(0);
  const refreshFailCountRef = useRef(0);
  const loadData = useCallback(async (options?: { silent?: boolean; staleOnly?: boolean }) => {
    if (options?.silent && listRead.current) return;
    listRead.current?.abort();
    const controller = listRead.current = new AbortController();
    const { signal } = controller;
    const id = ++refreshId.current;
    const current = () => !signal.aborted && id === refreshId.current && currentSetRef.current === selectedProblemSet;
    const readList = !options?.staleOnly || freshSet.current.set !== selectedProblemSet || Date.now() >= freshSet.current.until;
    const readActivity = !options?.staleOnly || freshActivity.current.key !== activityKey || Date.now() >= freshActivity.current.until;
    async function loadList() {
      if (freshSet.current.set !== selectedProblemSet) setLoading(true);
      const topicsRead = api<{ topics: Topic[]; hasLegacySet?: boolean }>(`/api/topics?set=${selectedProblemSet}`, { signal })
        .then(({ topics, hasLegacySet }) => {
          if (!current()) return;
          setTopics(topics);
          setHasLegacySet(Boolean(hasLegacySet));
        });
      const list = api<CompactProblemList<Problem, Topic> | { problems: Problem[] }>(
        `/api/problems?brief=1&set=${selectedProblemSet}&view=list`, { signal },
      ).then(response => {
        if (!current()) return;
        const problems = unpackProblemList(response);
        setProblems(previous => {
          const byId = new Map(previous.map(problem => [problem._id, problem]));
          return deduplicateProblems(problems.map(incoming => {
            const prior = byId.get(incoming._id);
            return prior && isOlderProblem(incoming, prior) ? prior : incoming;
          }));
        });
        setLoading(false);
      });
      await Promise.all([topicsRead, list]);
      if (current()) freshSet.current = { set: selectedProblemSet, until: Date.now() + 30_000 };
    }
    async function loadActivity() {
      const response = await api<ActivityPage | CompactActivityPage>(
        `/api/activity?limit=5000&set=${selectedProblemSet}&view=${needsActivityHistory ? "history" : "study"}`, { signal },
      );
      if (!current()) return;
      const page = unpackActivityPage(response);
      freshActivity.current = { key: activityKey, until: Date.now() + 30_000 };
      setActivities(mergeActivityRecords(page.activities));
      setHistoricalActivities(page.historicalActivities ?? []);
      setActivitySource({ key: activityKey, earlierRun: page.earlierRun, hasMore: Boolean(page.nextCursor) });
    }
    try {
      const reads = await Promise.allSettled([readList && loadList(), readActivity && loadActivity()]);
      if (!current()) return;
      const failure = reads.find(read => read.status === "rejected");
      if (failure) throw failure.reason;
      setNow(Date.now());
      setReadError("");
      refreshFailCountRef.current = 0;
    } catch (err) {
      if (!current()) return;
      controller.abort();
      refreshFailCountRef.current++;
      setReadError(err instanceof Error ? err.message : "Could not refresh problems.");
    } finally {
      if (listRead.current === controller) listRead.current = null;
      if (id === refreshId.current) setLoading(false);
    }
  }, [activityKey, needsActivityHistory, selectedProblemSet]);

  useEffect(() => {
    function invalidate() {
      freshSet.current.until = 0;
      freshActivity.current.until = 0;
      if (listRead.current) {
        refreshId.current++;
        listRead.current.abort();
        listRead.current = null;
        if (needsList) void loadData();
      }
      if (needsCalendar) setRetryRead(value => value + 1);
    }
    window.addEventListener("dsa-progress-changed", invalidate);
    return () => window.removeEventListener("dsa-progress-changed", invalidate);
  }, [needsList, needsCalendar, loadData]);

  useEffect(() => {
    setReadError("");
    if (!needsList && !needsCalendar) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let calendarRead: AbortController | undefined;
    let calendarUntil = 0;
    const until = () => needsCalendar ? calendarUntil :
      freshSet.current.set === selectedProblemSet && freshActivity.current.key === activityKey
        ? Math.min(freshSet.current.until, freshActivity.current.until) : 0;
    async function refresh(force = false) {
      if (stopped || document.hidden || calendarRead) return;
      if (listRead.current) {
        clearTimeout(timer);
        timer = setTimeout(() => void refresh(), 30_000);
        return;
      }
      clearTimeout(timer);
      if (force || Date.now() >= until()) {
        if (needsList) await loadData({ silent: true, staleOnly: !force });
        else {
          const controller = calendarRead = new AbortController();
          try {
            const data = await api<CalendarData>(
              `/api/study-calendar?set=${selectedProblemSet}`, { signal: controller.signal });
            if (stopped) return;
            setCalendar(data);
            setNow(Date.now());
            setReadError("");
            calendarUntil = Date.now() + 30_000;
          } catch {
            if (!stopped) setReadError("Could not refresh revision and monthly totals.");
          } finally { calendarRead = undefined; }
        }
      }
      if (!stopped) {
        const remaining = until() - Date.now();
        timer = setTimeout(() => void refresh(), remaining > 0 ? remaining :
          Math.min(30_000 * 2 ** refreshFailCountRef.current, 300_000));
      }
    }
    const resume = () => { if (!document.hidden) void refresh(); };
    const reconnect = () => void refresh(true);
    void refresh();
    window.addEventListener("online", reconnect);
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      stopped = true;
      clearTimeout(timer);
      calendarRead?.abort();
      refreshId.current++;
      listRead.current?.abort();
      listRead.current = null;
      window.removeEventListener("online", reconnect);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [activityKey, loadData, needsList, needsCalendar, selectedProblemSet, retryRead]);

  const handleExportData = useCallback(async () => {
    setExportingData(true);
    try {
      const device = scopedRecoveryExport(draftScope, selectedProblemSet);
      const options = device.deviceRecoveryArchive ? { headers: { [recoveryScopeHeader]: draftScope } } : undefined;
      async function exportActivities() {
        const all: ActivityRecord[] = [];
        const historical: HistoricalActivity[] = [];
        let cursor = "";
        while (true) {
          const page = await api<{ activities: ActivityRecord[]; historicalActivities?: HistoricalActivity[]; nextCursor?: string | null }>(`/api/activity?set=${selectedProblemSet}&limit=1000&cursor=${encodeURIComponent(cursor)}`, options);
          all.push(...page.activities);
          historical.push(...page.historicalActivities ?? []);
          if (!page.nextCursor) return { activities: all, historicalActivities: historical };
          cursor = page.nextCursor;
        }
      }
      const [problemsRes, history, notesRes] = await Promise.all([
        api<{ problems: Problem[] }>(`/api/problems?set=${selectedProblemSet}&limit=9999`, options),
        exportActivities(),
        api<{ notes: GeneralNote[] }>("/api/general-notes", options),
      ]);
      const exportPayload = {
        exportedAt: new Date().toISOString(),
        ...device,
        problemSet: selectedProblemSet,
        problems: problemsRes.problems ?? [],
        ...history,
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
  }, [draftScope, selectedProblemSet, setError]);

  const upsertProblem = useCallback((updatedProblem: Problem) => {
    setProblems((current) =>
      deduplicateProblems(
        current.map((problem) => {
          if (problem._id !== updatedProblem._id) {
            return problem;
          }

          return isOlderProblem(updatedProblem, problem) ? problem : updatedProblem;
        })
      )
    );
  }, []);

  async function syncRecordedAttempt(problemId: string, studyEvidence?: StudyEvidence) {
    const version = viewVersion.current;
    const set = currentSetRef.current;
    if (studyEvidence) {
      setProblems(current => current.map(problem =>
        problem._id === problemId ? { ...problem, studyEvidence } : problem));
    }
    setNow(Date.now());
    try {
      // Appending an attempt advances the problem revision. Read the confirmed
      // detail before the next status change, while preserving the form draft.
      const { problem } = await api<{ problem: Problem }>(`/api/problems/${problemId}`);
      if (set !== currentSetRef.current || version !== viewVersion.current) return;
      upsertProblem(problem);
      setActiveProblem(current =>
        current?._id === problemId && !isOlderProblem(problem, current) ? problem : current);
    } catch { /* The attempt is saved. A later status edit still uses its server precondition. */ }
  }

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

  const hydrateProblemDetails = useCallback(async (problem: Pick<Problem, "_id">, signal?: AbortSignal) => {
    // Reopen from the server so attempt history and edits from other tabs are current.

    const response = await api<{ problem: Problem }>(`/api/problems/${problem._id}`, { signal });
    signal?.throwIfAborted();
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
    setLastSavedAt(null);
    setWorkspaceSaveState("idle");
  }, []);

  useEffect(() => {
    if (!activeProblem || drawerOpen) return;
    const id=activeProblem._id, version=viewVersion.current;
    const controller=new AbortController();
    const clean=()=>!controller.signal.aborted && version===viewVersion.current &&
      !savesInFlight.current.has(id) && !Object.keys(readDraft(id)).length;
    let refreshing = false;
    async function refreshDetail() {
      if (refreshing || document.hidden || !clean()) return;
      refreshing = true;
      try {
        const {problem}=await api<{problem:Problem}>("/api/problems/"+id,{signal:controller.signal});
        if (clean() && (problem.__v??0)>=(activeProblem?.__v??0) &&
            (problem.updatedAt!==activeProblem?.updatedAt || problem.__v!==activeProblem?.__v)) {
          upsertProblem(problem);setActiveProblem(problem);syncFormFromProblem(problem);
        }
      } catch { /* Keep the confirmed view and any draft. Reopening retries the read. */ }
      finally { refreshing = false; }
    }
    window.addEventListener("focus",refreshDetail);
    document.addEventListener("visibilitychange",refreshDetail);
    return ()=>{controller.abort();window.removeEventListener("focus",refreshDetail);document.removeEventListener("visibilitychange",refreshDetail);};
  },[activeProblem,drawerOpen,syncFormFromProblem,upsertProblem]);

  const detailRequest = useRef<AbortController | null>(null);
  const retryDetail = useRef<(() => void) | null>(null);
  useEffect(() => () => {
    detailRequest.current?.abort();
    restoredViewRef.current = false;
    viewVersion.current++;
  }, []);
  useEffect(() => {
    const retry = () => retryDetail.current?.();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, []);
  const [planRestore, setPlanRestore] = useState(0);
  const [collectionIds, setCollectionIds] = useState<string[]>();
  const listPosition=useRef(0);
  const openDetails = useCallback(async (problem: Pick<Problem, "_id">, edit: boolean, attempt?: string, notes = false, collection?: string[]) => {
    if (document.querySelector(".library-table")) listPosition.current=window.scrollY;
    setCollectionIds(collection);
    setNotesOpen(notes);
    if (topicFromHash(location.hash) === "all" || topicFromHash(location.hash) === "revision") {
      history.replaceState(null, "", location.pathname + location.search);
      setNavigationHash("");
    }
    detailRequest.current?.abort();
    const controller = detailRequest.current = new AbortController();
    retryDetail.current = null;
    const version = ++viewVersion.current;
    setComparison(null);setDetailLoading(true); setError(""); setPreviewNoteProblem(null); setDrawerOpen(false); setActiveProblem(null);
    try {
      const detail = await hydrateProblemDetails(problem, controller.signal);
      if (version !== viewVersion.current) return;
      const set=detail.topic?.problemSet;
      if(set && set!==currentSetRef.current){
        freshSet.current.set = ""; setCalendar(undefined); currentSetRef.current=set; refreshId.current++; setProblems([]);setTopics([]);setActivities([]);setHistoricalActivities([]);freshActivity.current.key = "";setActivitySource({ key: "", earlierRun: undefined, hasMore: false });setSelectedProblemSet(set);setSearch("");setSelectedTopic("all");
      }
      setEvidenceAttemptId(attempt); setActiveProblem(detail); syncFormFromProblem(detail);
      if (edit) {
        const recovered=readLocal<DrawerDraft>(drawerSlot(detail._id));
        drawerVersion.current=recovered?.version??detail.updatedAt;
        drawerRevision.current=recovered?.revision??detail.__v;
        if(recovered)setForm(recovered.form);
        setDrawerMode("edit");setDrawerOpen(true);
      }
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (version === viewVersion.current) {
        retryDetail.current = () => void openDetails(problem, edit, attempt, notes, collection);
        setError(err instanceof Error ? err.message : "Could not open problem.");
      }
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

  // Invoked by a current-render control. Memoizing this handler retains
  // previous Workspace render scopes and their derived problem maps.
  async function openProblemById(problemId: string) {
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
  }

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
      search, filters,notesOpen,focusFilter,sortByFilter,expandedTopics:[...expandedTopics],
      statusFilter,
      difficultyFilter,
      ratingFilter,
      selectedTopic,
      selectedProblemSet,
      activeProblemId: activeProblem?._id ?? null,
      drawerOpen,
      drawerMode,
    };

    if (!detailLoading && !retryDetail.current && (activeProblem || !persistedViewState.activeProblemId || restoredViewRef.current)) persistViewState(nextState);
  }, [detailLoading,filters,notesOpen,focusFilter,sortByFilter,expandedTopics,activeProblem?._id, difficultyFilter, drawerMode, drawerOpen, ratingFilter, search, selectedTopic, selectedProblemSet, statusFilter]);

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
          problem.title, problem._id, problem.problemKey,problem.topic.name, ...(companyNamesByProblem.get(problem._id) ?? []),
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

      const focus = focusFilter ? interviewFocus(problem) : [];
      const matchesFocus = !focusFilter || (focusFilter==="Unclassified" ? !focus.length : focus.some(f=>f.label===focusFilter));
      if (filters.company && !companyNamesByProblem.get(problem._id)?.some(name => name.toLowerCase() === filters.company.toLowerCase())) return false;
      if (filters.pattern && problem.pattern!==filters.pattern || filters.notes && !hasNoteContent(problem) ||
          filters.bookmarked && !problem.isPinned || filters.revisit && problem.status!=="revisit" ||
          filters.due && !revisionStateMap.get(problem._id)?.isDue) return false;
      return matchesFocus && matchesTopic && matchesStatus && matchesDifficulty && matchesRating && matchesSearch;
    });
  }, [companyNamesByProblem, filters, revisionStateMap, focusFilter, deferredSearch, difficultyFilter, problemCategoryMap, problems, ratingFilter, selectedTopic, statusFilter]);

  const sortedFilteredProblems = useMemo(() => {
    return [...filteredProblems].sort((left, right) => {
      const effectiveSortBy = sortByFilter;

      if (effectiveSortBy === "status") {
        const statusMap: Record<Status, number> = { unsolved: 1, revisit: 2, solved: 3, skipped: 4, shaky: 5 };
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

  const workspaceProblems = useMemo(() => {
    if (!collectionIds) return sortedFilteredProblems;
    const byId = new Map(problems.map(p => [p._id, p]));
    return collectionIds.map(id => byId.get(id)).filter(p => p !== undefined);
  }, [collectionIds, problems, sortedFilteredProblems]);

  const workspaceProblemIds = useMemo(
    () => workspaceProblems.map((problem) => problem._id),
    [workspaceProblems]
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

    return workspaceProblems[activeWorkspaceIndex - 1] ?? null;
  }, [activeWorkspaceIndex, workspaceProblems]);

  const nextWorkspaceProblem = useMemo(() => {
    if (activeWorkspaceIndex < 0 || activeWorkspaceIndex >= workspaceProblems.length - 1) {
      return null;
    }

    return workspaceProblems[activeWorkspaceIndex + 1] ?? null;
  }, [activeWorkspaceIndex, workspaceProblems]);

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

  const studyTimeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const dueRevisionProblems = useMemo(() => rankDueReviews(
    revisionProblems.filter((problem) => !revisedTodayIds.has(problem._id)).map((problem) => ({
      problem, state: revisionStateMap.get(problem._id) ?? getRevisionState(problem, nowDate),
    })),
    { now: nowDate, timeZone: studyTimeZone },
  ), [nowDate, revisedTodayIds, revisionProblems, revisionStateMap, studyTimeZone]);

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

  const focusTopicList = useCallback((topicId: string, nextStatus: Status | "all" | "revisit", fromHash = false) => {
    detailRequest.current?.abort();
    if (retryDetail.current) setError("");
    retryDetail.current = null;
    if (topicId !== "home") setPracticeOpen(false);
    viewVersion.current++;
    setDetailLoading(false);
    setActiveProblem(null);
    setDrawerOpen(false);
    setSelectedTopic(topicId);
    if (!fromHash && topicFromHash(location.hash) !== topicId) {
      const next = ["home", "settings", "revision", "engineering", "knowledge", "tutor", "theory"].includes(topicId)
        ? "#" + topicId
        : topicId.startsWith("career_") ? "#career/" + topicId.slice(7) : "";
      if (next) location.hash = next;
      else if (topicFromHash(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    }
    setNavigationHash(location.hash);
    setStatusFilter(nextStatus);
    setMobileSidebarOpen(false);
  }, []);

  const applyNavigation = useCallback((hash: string, topic: string) => {
    const lesson = lessonPosition(hash);
    if (lesson) setJavaSection(lesson.section);
    if (hash === "#learn/collections" || hash === "#learn/java") setJavaSection("Learn");
    if (topic === "revision") setRevisitSubTab(hash === "#activity" ? "heatmap" : "queue");
    if (hash === "#dsa/bookmarks") {
      setFilters({ ...emptyFilters, bookmarked: true });
      setSearch("");
    } else if (hash === "#dsa/problems") {
      setFilters(previous => previous.bookmarked ? { ...previous, bookmarked: false } : previous);
    }
    focusTopicList(topic, "all", true);
  }, [focusTopicList]);

  useEffect(() => {
    function followHash() {
      const hash = location.hash;
      const topic = topicFromHash(hash);
      if (topic) applyNavigation(hash, topic);
      else if (!hash) applyNavigation(hash, history.state?.careerTopic ?? "home");
    }
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [applyNavigation]);

  function navigate(href: string) {
    if (!location.hash) history.replaceState({ ...history.state, careerTopic: selectedTopic }, "");
    if (location.hash === href) {
      const topic = topicFromHash(href);
      if (topic) applyNavigation(href, topic);
    } else location.hash = href;
    setMobileSidebarOpen(false);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document.getElementById("workspace-content")?.focus({ preventScroll: true });
    });
  }

  function openAddDrawer(topicId?: string) {
    viewVersion.current++; setDetailLoading(false); setError("");
    setActiveProblem(null);
    setDrawerMode("edit");
    const recovered=readLocal<DrawerDraft>(drawerSlot());
    drawerIdentity.current=recovered?.clientId??crypto.randomUUID().replaceAll("-","").slice(0,24);
    setForm(recovered?.form??{
      ...emptyForm,
      topicId: topicId ?? selectedTopicData?._id ?? topics[0]?._id ?? "",
      roadmapSection: selectedTopicData?.name ?? "",
    });
    setDrawerOpen(true);
  }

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
    if (activeProblem && !drawerOpen && !Object.keys(draft).length) {savesInFlight.current.delete(saveId);return;}
    const submittedDrawerSlot=drawerOpen?drawerSlot(activeProblem?._id):undefined;
    const clearSubmittedDrawer=()=>{if(submittedDrawerSlot && JSON.stringify(readLocal<DrawerDraft>(submittedDrawerSlot)?.form)===JSON.stringify(form))writeLocal(submittedDrawerSlot);};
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
        ...(form.status === "shaky" ? {} : { status: form.status }),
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
            expectedFields: draftBase(activeProblem._id), ...draft, ...(Object.keys(draft).some(key => key.startsWith("mistake")) ? { mistakeLog: payload.mistakeLog } : {})
          } : { ...payload, expectedVersion:drawerRevision.current, expectedUpdatedAt: drawerVersion.current ?? activeProblem.updatedAt }),
        });
        clearSubmittedDrawer();
        if (!drawerOpen) acknowledgeDraft(activeProblem._id, draft);
        upsertProblem(response.problem);
        if (version !== viewVersion.current) return;
        setActiveProblem(response.problem);
        if (!options?.keepWorkspaceOpen) {
          syncFormFromProblem(response.problem);
        }
      } else {
        const response = await api<{ problem: Problem }>("/api/problems", {
          method: "POST",
          body: JSON.stringify({...payload,clientId:drawerIdentity.current}),
        });
        clearSubmittedDrawer();
        if (version !== viewVersion.current) return;
        appendProblem(response.problem);
        setActiveProblem(response.problem);
        syncFormFromProblem(response.problem);
      }
      if (drawerOpen) setDrawerOpen(false);
      // Only do a full silent refresh on manual saves (drawer/form), not on every workspace autosave
      if (!options?.keepWorkspaceOpen) {
        void loadData({ silent: true });
      }
      setWorkspaceSaveState(activeProblem && Object.keys(readDraft(activeProblem._id)).length ? "dirty" : "saved");
      setLastSavedAt(new Date());
    } catch (err) {
      if (version !== viewVersion.current) return;
      setError(err instanceof Error ? err.message : "Could not save problem");
      setWorkspaceSaveState(!navigator.onLine ? "offline" : err instanceof ApiError && err.status===409 ? "conflict" : "error");
    } finally {
      savesInFlight.current.delete(saveId);
      setSaving(savesInFlight.current.size>0);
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

    const hasWorkspaceChanges = Object.keys(readDraft(activeProblem._id)).length > 0;
    if (!hasWorkspaceChanges || ["error","conflict","offline"].includes(workspaceSaveState)) {
      setWorkspaceSaveState((current) => (current === "saving" || ["error","conflict","offline","saved"].includes(current) ? current : "idle"));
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
    if (restoredViewRef.current) return;
    restoredViewRef.current = true;
    const id = persistedViewState.activeProblemId;
    if (id && !topicFromHash(location.hash)) {
      void openDetails({ _id: id }, !!persistedViewState.drawerOpen, undefined, !!persistedViewState.notesOpen);
    }
  }, [openDetails, persistedViewState]);

  const pendingMutations = useRef(new Set<string>());
  const commitProgress = useCallback(async (problem: Problem, path: string, method: string, body: object) => {
    if (pendingMutations.current.has(problem._id)) return;
    const setAtStart = currentSetRef.current;
    pendingMutations.current.add(problem._id);
    try {
      const { problem: saved } = await api<{ problem: Problem }>(path, { method, body: JSON.stringify(body) });
      if (setAtStart !== currentSetRef.current) return;
      upsertProblem(saved);
      setActiveProblem(current => current?._id === saved._id && !isOlderProblem(saved, current) ? saved : current);
      setNow(Date.now());
      return saved;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && "expectedVersion" in body && setAtStart === currentSetRef.current) {
        try {
          const { problem: latest } = await api<{ problem: Problem }>(`/api/problems/${problem._id}`);
          if (setAtStart === currentSetRef.current) {
            upsertProblem(latest);
            setActiveProblem(current => current?._id === latest._id && !isOlderProblem(latest, current) ? latest : current);
          }
        } catch { /* Keep the original conflict visible if the refresh also fails. */ }
      }
      setError(err instanceof Error ? err.message : "Could not save progress.");
    } finally {
      pendingMutations.current.delete(problem._id);
    }
  }, [upsertProblem]);
  const updateConfidence = useCallback(async (problem: Problem, confidence: RecallConfidence | null) => {
    await commitProgress(problem, `/api/problems/${problem._id}`, "PATCH", { confidence });
  }, [commitProgress]);

  const updateStatus = useCallback(async (problem: Problem, status: Status) => {
    const saved = await commitProgress(problem, `/api/problems/${problem._id}`, "PATCH", {
      status, srsIntervals: activeSrsPreset.intervals,
      expectedVersion: problem.__v ?? 0, expectedUpdatedAt: problem.updatedAt,
    });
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

  const completeRevision = useCallback(async (problem: Problem, submission?: ReviewOutcomeSubmission) => {
    if (pendingMutations.current.has(problem._id)) return false;
    setCompletingRevisionIds(prev => new Set(prev).add(problem._id));
    try {
      const saved = await commitProgress(problem, `/api/problems/${problem._id}/revision`, "POST", {
        srsIntervals: activeSrsPreset.intervals,
        ...submission,
      });
      if (!saved) return false;
      const recorded = submission && saved.reviewOutcomes?.find((entry) => entry.operationId === submission.operationId);
      if (submission && recorded?.outcome !== submission.outcome) {
        setError("The server did not confirm this recall outcome.");
        return false;
      }
      appendActivityRecord("revision", saved, saved.topic, new Date(recorded?.reviewedAt || saved.lastRevisionAt || saved.updatedAt));
      return true;
    } finally {
      setCompletingRevisionIds(prev => { const next = new Set(prev); next.delete(problem._id); return next; });
    }
  }, [activeSrsPreset.intervals, appendActivityRecord, commitProgress]);

  const snoozeRevision = useCallback(async (problem: Problem, days = 1) => {
    if (pendingMutations.current.has(problem._id)) return;
    setSnoozingRevisionIds(prev => new Set(prev).add(problem._id));
    await commitProgress(problem, `/api/problems/${problem._id}/snooze`, "POST", { days, expectedNextRevisionAt:problem.nextRevisionAt });
    setSnoozingRevisionIds(prev => { const next = new Set(prev); next.delete(problem._id); return next; });
  }, [commitProgress]);

  const deleteProblem = useCallback(async (problemId: string) => {
    try {
      await api(`/api/problems/${problemId}`, { method: "DELETE" });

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
    setError("");
    const queue = pinQueue.current;
    const id = problem._id;
    const path = "/api/problems/" + id;
    const running = queue.has(id);
    queue.set(id, !(queue.get(id) ?? problem.isPinned));
    setPendingPins(new Map(queue));
    if (running) return;

    let confirmed = problem;
    const accept = (saved: Problem) => {
      confirmed = saved;
      upsertProblem(saved);
      setActiveProblem(current => current?._id === id && !isOlderProblem(saved, current) ? saved : current);
    };
    const reconcile = async () => {
      const { problem: latest } = await api<{ problem: Problem }>(path);
      accept(latest);
    };

    try {
      // Older API processes omit the revision from brief list responses.
      if (confirmed.__v === undefined) await reconcile();
      let conflicts = 0;
      while (queue.get(id) !== Boolean(confirmed.isPinned)) {
        const isPinned = queue.get(id)!;
        try {
          const { problem: saved } = await api<{ problem: Problem }>(path, {
            method: "PATCH",
            body: JSON.stringify({
              isPinned,
              expectedVersion: confirmed.__v ?? 0,
              expectedUpdatedAt: confirmed.updatedAt,
            }),
          });
          accept(saved);
          conflicts = 0;
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 409 || ++conflicts >= 3) throw error;
          await reconcile();
        }
      }
    } catch (error) {
      try {
        await reconcile();
      } catch { /* Retain the last confirmed value when the server cannot be reached. */ }
      if (queue.get(id) !== Boolean(confirmed.isPinned)) {
        setError(error instanceof ApiError && error.status === 409
          ? "This bookmark changed while saving. Check the star and try again."
          : error instanceof Error ? error.message : "Bookmark save failed.");
      }
    } finally {
      queue.delete(id);
      setPendingPins(new Map(queue));
    }
  }, [upsertProblem]);

  function openTutorCard({destination:d, key}:Pick<TutorCard,"destination"> & {key?: string}){
          if(d.kind==="career"){location.hash="career/mission/"+d.id;focusTopicList("career_mission","all");}
          if(d.kind==="project"){location.hash="career/projects/"+d.project+"/"+d.stage;focusTopicList("career_projects","all");}
          if(d.kind==="engineering"){location.hash="engineering/"+d.id+(d.stage==="return"?"/return":"");focusTopicList("engineering","all");}
          if(d.kind==="knowledge"){location.hash="knowledge/"+d.id;focusTopicList("knowledge","all");}
          if(d.kind==="problem"){focusTopicList("all","all");void openDetails({_id:d.id},false);}
          if(d.kind==="mixed"){location.hash="dsa/mixed"+(d.review===undefined?"":"?review="+d.review);focusTopicList("mixed_practice","all");}
          if(d.kind==="challenge"){location.hash="tutor/challenge/"+encodeURIComponent(d.id);focusTopicList("tutor_challenge","all");}
          if(d.kind==="theory"&&d.hash.startsWith("#learn/")){navigate(d.hash);return;}
          if(d.kind==="theory"){location.hash=key?.startsWith("bookmark/") ? continueConcept(key.slice(9)) : d.hash;focusTopicList("theory","all");}
          if(d.kind==="java"){setJavaSection(d.section);focusTopicList(javaViews[d.ref].topic,"all");}
          if(d.kind==="question"){
            if(d.round)writeLocal(localKey("career-round"),d.round);
            location.hash=d.round?"career/interviews":"career/interviews/practice/"+d.question;
            focusTopicList("career_interviews","all");
          }
          if(d.kind==="interview"){
            setInterviewPreset(d.timer?{content:d.ref,minutes:d.timer}:undefined);
            writeLocal(localKey(d.ref===capstoneRef?"interview-active":"interview-active:"+d.ref),d.session);
            focusTopicList(d.ref===dsaInterviewRef?"dsa_interview":d.ref===capstoneRef?interviewTopic:coreInterviewTopic,"all");
          }
  }
  const visibleProgress =
    visibleStats && visibleStats.totalProblems > 0
      ? Math.round((visibleStats.solvedProblems / visibleStats.totalProblems) * 100)
      : 0;


  const calendarDue = useMemo(() => {
    if (!calendar || !needsCalendar) return 0;
    const revised = new Set(calendar.revised);
    const today = toDateKey(nowDate);
    return calendar.schedules.filter(row => {
      if (revised.has(row._id)) return false;
      const state = deriveRevisionState(row, nowDate, activeSrsPreset.intervals);
      const reviewed = (row.revisionCount ?? 0) > 0 && row.lastRevisionAt &&
        toDateKey(new Date(String(row.lastRevisionAt))) === today;
      return state.isScheduled && !state.isComplete && state.isDue && !reviewed;
    }).length;
  }, [calendar, needsCalendar, nowDate, activeSrsPreset]);
  const pinned = pins.includes(page);
  const overviewOpen = location.hash === "#dsa";
  const bookmarkPage = location.hash === "#dsa/bookmarks";
  const focusedEvidence = selectedTopic === "dsa_patterns" || selectedTopic === "dsa_mistakes";
  const pageHeadings: Readonly<Record<string, string>> = {
    practice:"Practice",
    mixed_practice: "Mixed practice",
    dsa_patterns: "Pattern Intelligence",
    dsa_mistakes: "Mistake Intelligence",
    engineering: page === "#engineering?path=investigation" ? "Company Assessment Lab" : "Software Engineering Lab",
    knowledge: "Knowledge map",
    home: "Today",
    settings: "Workspace settings",
    career_assessments: "Assessment sessions",
    career_projects: "Project Studio",
    career_mission: "Career mission control",
    career_planner: "Working professional planner",
    career_interviews: "Interview Lab",
    tutor: "Personalized study tutor",
    tutor_challenge: "Pattern practice",
    theory: "Theory Studio",
    general_notes: "Study notes",
    revision: location.hash === "#activity" ? "Activity" : "Revision",
  };
  const heading = overviewOpen ? "DSA overview" :
    bookmarkPage ? "Bookmarks" :
    location.hash === "#dsa/collections" ? "Collections and targets" :
    interviewContent ? interviewCurricula[interviewContent].title + " Interview Lab" :
    javaActive ? javaViews[lessonRef].title :
    Object.hasOwn(pageHeadings, selectedTopic) ? pageHeadings[selectedTopic] :
    activeProblem ? (notesOpen ? "Problem notes" : "Problem workspace") :
    selectedTopicData?.name ?? "Problems";
  const evidencePanel = (mode?: "patterns" | "mistakes") =>
    <PilotEvidencePanel key={mode ?? "overview"} mode={mode}
      onInterview={() => navigate("#dsa/interview")}
      onOpen={(id, attempt) => {
        if (mode) focusTopicList("all", "all");
        void openDetails({ _id: id }, false, attempt);
      }} />;

  const learningRoute=theoryActive || javaActive || (interviewActive && selectedTopic!=="dsa_interview");
  const unavailable=theoryActive && /^#learn\/(lesson|interview)\//.test(navigationHash);
  const course = (theoryActive || javaActive) &&
    (navigationHash === "#learn" || /^#learn\/(topic|subject)\//.test(navigationHash));
  const visualLesson = <TheoryStudio refresh={theoryRefresh}
            onPathStudy={(ref, section) => { setJavaSection(section); focusTopicList(javaViews[ref].topic, "all"); }}
            onPathInterview={(ref) => focusTopicList(coreLessonEntries.some(lesson => lesson.ref === ref) ? coreInterviewTopic : interviewTopic, "all")}
            onCoreLesson={(ref) => { setJavaSection("Visual"); focusTopicList(ref, "all"); }} onWritten={subject => {
            setJavaSection("Learn");
            focusTopicList(subject === "core" ? coreLessonCatalog.values.ref : "java_collections", "all");
          }} />;
  const writtenLesson = javaActive && <JavaLearningView
          key={lessonRef + navigationHash} lessonRef={lessonRef}
          onOpenInterview={() => focusTopicList(coreActive ? coreInterviewTopic : interviewTopic, "all")}
          onOpenLesson={(ref: LearningReference) => {
            setJavaSection("Learn");
            focusTopicList(javaViews[ref].topic, "all");
          }}
          refreshKey={learningRefresh} section={javaSection} setSection={setJavaSection}
          notes={generalNotes.filter((note) => note.learningItem === lessonRef)}
          onCreateNote={() => { setNoteLearningItem(lessonRef); setEditingGeneralNote(null); setGeneralNoteModalOpen(true); }}
          onEditNote={(note) => { setEditingGeneralNote(note); setGeneralNoteModalOpen(true); }}
          short={studyPreferences.values.sessionSize === "short"} now={nowDate} timeZone={studyTimeZone}
        />;
  const dashboardView = (
    <div className={`app-shell focus-mode context-shell${course ? " course-shell" : ""}${collapsed ? " context-collapsed" : ""}`}>
      <a className="skip-link" href="#workspace-content" onClick={event => {
        event.preventDefault();
        document.getElementById("workspace-content")?.focus();
      }}>Skip to workspace</a>
      <AppSidebar onIntent={prepareDestination} hasLegacySet={hasLegacySet}
        workspace={workspace}
        page={page}
        collapsed={collapsed}
        pins={pins}
        isOpen={mobileSidebarOpen}
        selectedTopic={selectedTopic}
        selectedProblemSet={selectedProblemSet}
        topics={topics}
        dueRevisionCount={needsCalendar ? calendarDue : dueRevisionProblems.length}
        onBrowse={setDrawerSection}
        topicStatsMap={topicStatsMap}
        onOpen={() => setMobileSidebarOpen(true)}
        onClose={() => setMobileSidebarOpen(false)}
        onCollapse={() => {
          writeLocal(localKey("sidebar-collapsed"), !collapsed);
          setCollapsed(!collapsed);
        }}
        onNavigate={navigate}
        onProblemSetChange={(set) => {
          freshSet.current.set = ""; setCalendar(undefined); currentSetRef.current = set; refreshId.current++; setProblems([]); setTopics([]); setActivities([]); setHistoricalActivities([]); freshActivity.current.key = ""; setActivitySource({ key: "", earlierRun: undefined, hasMore: false }); setLoading(true); setSelectedProblemSet(set); setSearch("");
          navigate("#dsa/problems");
        }}
        onFocusTopic={topic => focusTopicList(topic, "all")}
      />

      <main className="content" id="workspace-content" tabIndex={-1}>
        {backupOpen&&<Suspense fallback={<p role="status">Opening…</p>}><BackupDialog onClose={()=>setBackupOpen(false)} onRestored={()=>{
          setPlanRestore(n=>n+1);
          setLearningRefresh((value) => value + 1);setInterviewRefresh((value) => value + 1);setTheoryRefresh((value) => value + 1);
          void studyPreferences.refresh(); if (needsList) void loadData(); if (needsNotes) void loadGeneralNotes().catch(e=>setError(e.message));
        }}/></Suspense>}
        {deviceRecovery && selectedTopic !== "settings" && <p className="banner" role="status">
          Older device data is available. <a href="#settings">Review saved progress</a>
        </p>}
        <AppHero workspace={workspace} onSettings={() => navigate("#settings")} onTutor={() => navigate("#tutor")}
          onPin={!page || (!pinned && pins.length >= 4) ? undefined : () => {
            const next = pinned ? pins.filter(href => href !== page) : [...pins, page];
            writeLocal(localKey("navigation-pins"), next);
            setPins(next);
          }} pinned={pinned} onFind={()=>setFinding(true)} showProblemActions={!focusedEvidence && selectedTopic !== "mixed_practice" && !activeProblem && !(["practice","settings","home","knowledge","engineering","general_notes"].includes(selectedTopic)) && !selectedTopic.startsWith("career_") && !selectedTopic.startsWith("tutor") && !javaActive && !interviewActive && !theoryActive} onBackup={()=>setBackupOpen(true)}
          heading={course ? "Learn" : heading}
          editMode={editMode}
          exportingData={exportingData}
          onAdd={() => openAddDrawer()}
          onToggleEditMode={() => setEditMode((value) => !value)}
          onRefresh={() => {
            if (course && javaActive) setTheoryRefresh(value=>value+1);
            if (selectedTopic==="tutor"||selectedTopic==="engineering"||selectedTopic==="knowledge") setLearningRefresh(value=>value+1);
            else if (theoryActive) setTheoryRefresh((value) => value + 1);
            else if (interviewActive) setInterviewRefresh((value) => value + 1);
            else if (javaActive) { setLearningRefresh((value) => value + 1); void loadGeneralNotes().catch(e => setError(e.message)); }
            else {
              setLearningRefresh(value => value + 1);
              if (needsList) void loadData();
              if (needsNotes) void loadGeneralNotes().catch(e => setError(e.message));
              if (needsCalendar) setRetryRead(value => value + 1);
            }
          }}
          onExport={() => void handleExportData()}
          onLogout={onLogout}
        />

        <PositionNotice hash={navigationHash} learning={learningRoute} home={selectedTopic==="home"} />
        {detailLoading && <p className="loading-state" role="status">Opening problem…</p>}
        {temporary && <p className="demo-notice">{demo ? "Demo workspace with sample progress" : "Temporary practice workspace"} · Changes last until the server restarts.</p>}
        {readError && <div role="alert" className="banner error">{readError} <button onClick={() => setRetryRead(value => value + 1)}>Retry</button></div>}
        {error && <div role="alert" className="banner error">{error} <button onClick={() => {
          if (retryDetail.current) return retryDetail.current();
          setError("");
          if (needsList) void loadData();
          if (needsNotes) void loadGeneralNotes().catch(err => setError(err.message));
        }}>Retry</button></div>}

        {returnToSession&&selectedTopic!=="tutor"&&<div className="session-return"><a href="#tutor">← Return to study session</a></div>}
        {finding&&<Suspense fallback={<p role="status">Opening search…</p>}><Finder navigate={navigate} close={()=>setFinding(false)} openProblem={id=>openTutorCard({destination:{kind:"problem",id}})}/></Suspense>}
        {selectedTopic==="practice" ? <Suspense fallback={<p role="status">Opening practice…</p>}>
          <PracticeHub key={navigationHash+":"+learningRefresh}/>
        </Suspense> : unavailable ? <p role="alert">This edition is unavailable. Your saved work is unchanged. <a href="#learn">Return to Learn</a></p> : learningRoute && !positionReady ? <p role="status">Finding your place…</p> : selectedTopic==="mixed_practice"?<Suspense fallback={<p role="status">Opening practice…</p>}><MixedPractice onOpen={id=>{focusTopicList("all","all");void openDetails({_id:id},false);}}/></Suspense>
        :focusedEvidence ? evidencePanel(selectedTopic==="dsa_patterns" ? "patterns" : "mistakes")
        :selectedTopic==="engineering"?<Suspense fallback={<p role="status">Opening engineering lab…</p>}><EngineeringLab refresh={learningRefresh}/></Suspense>:selectedTopic==="knowledge"?<Suspense fallback={<p role="status">Opening knowledge map…</p>}><KnowledgeMap open={openTutorCard} refresh={learningRefresh}/></Suspense>:["home","settings"].includes(selectedTopic)?<Suspense fallback={<p role="status">Loading your workspace…</p>}><LearningHome practice={<PersonalPractice onExpand={setPracticeOpen} ready={practiceOpen && freshSet.current.set === selectedProblemSet} calendar={calendar?.schedules} key={selectedProblemSet+":"+planRestore} set={selectedProblemSet} problems={problems} now={nowDate} open={(p,ids)=>{focusTopicList("all","all");void openDetails(p,false,undefined,false,ids);}}/>} onSessionState={setReturnToSession} open={openTutorCard} settings={selectedTopic==="settings"} draftScope={draftScope} onDeviceRecoveryChange={setDeviceRecovery} onProgressRecovered={() => setNow(Date.now())} backup={()=>setBackupOpen(true)}/></Suspense>:selectedTopic.startsWith("career_")?<Suspense fallback={<p role="status">Opening career workspace…</p>}><CareerHub openActivity={openTutorCard} section={selectedTopic.slice(7)} native={(k,id)=>{if(id)writeLocal(localKey(k==="collections"?"interview-active":"interview-active:"+(k==="core"?coreCapstoneRef:dsaInterviewRef)),id);focusTopicList(k==="dsa"?"dsa_interview":k==="core"?coreInterviewTopic:interviewTopic,"all");}}/></Suspense>:selectedTopic==="tutor" ? <Suspense fallback={<p role="status">Opening study tutor…</p>}><StudyTutor preferences={studyPreferences} refreshVersion={learningRefresh} onSessionState={setReturnToSession} onOpen={openTutorCard}/></Suspense> : selectedTopic==="tutor_challenge" ? <Suspense fallback={<p role="status">Opening challenge…</p>}><TutorChallenge preferred={location.hash.split("/")[2]} onEvidenceChange={()=>{}} onOpenProblem={id=>{focusTopicList("all","all");void openDetails({_id:id},false);}}/></Suspense> : course ? <Suspense fallback={<p role="status">Opening your course…</p>}>
          <Course hash={navigationHash} refresh={theoryRefresh}>{javaActive ? writtenLesson : visualLesson}</Course>
        </Suspense> : theoryActive ? <Suspense fallback={<p role="status">Opening Theory Studio…</p>}>
          {visualLesson}
        </Suspense> : interviewContent ? <Suspense fallback={<p role="status">Opening interview lab…</p>}><InterviewLab
          key={interviewContent} initialMinutes={interviewPreset?.content===interviewContent?interviewPreset.minutes:undefined} content={interviewContent} refreshKey={interviewRefresh} onLesson={(ref, section) => { setJavaSection(section); focusTopicList(javaViews[ref].topic, "all"); }}
        /></Suspense> : javaActive ? <Suspense fallback={<p role="status">Opening Java lesson…</p>}>{writtenLesson}</Suspense> : selectedTopic === "general_notes" ? (
          <GeneralNotesView
            notes={generalNotes}
            onOpenCreate={() => {
              setNoteLearningItem(undefined);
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
            {overviewOpen && !loading && !readError && !error && !activeProblem && evidencePanel()}
            {!loading && !readError && selectedTopic !== "revision" && !activeProblem && <DashboardStats
              selectedTopic={selectedTopic}
              visibleStats={visibleStats}
              visibleProgress={visibleProgress}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
            />}

        {!activeProblem&&selectedTopic==="revision"&&<p><a href="#knowledge?filter=revision" style={{color:"var(--accent)"}}>Review concepts and scheduled checks</a> · <a href="#engineering?resume=due" style={{color:"var(--accent)"}}>Engineering returns</a></p>}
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
                {currentStreak > 0 ? (
                  <span className="revisit-streak-badge">🔥 {currentStreak}d</span>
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
            {revisitSubTab === "queue" && currentStreak > 0 ? (
              <div className="revision-streak-inline">
                🔥 {currentStreak} day streak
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

        {!activeProblem && selectedTopic === "revision" && !activityReady && !readError &&
          <p className="loading-state" role="status">Loading activity…</p>}
        {!activeProblem && selectedTopic === "revision" && needsActivityHistory && activityReady && activitySource.hasMore &&
          <p>Showing the latest 5,000 events. Export data to retrieve the complete history.</p>}
        {!activeProblem && selectedTopic === "revision" && activityReady && revisitSubTab === "heatmap" ? (
          <>
          {historicalActivities.length > 0 && (
            <details className="panel">
              <summary>Historical activity with unavailable problems</summary>
              <ul>{historicalActivities.map(a =>
                <li key={a._id}><time dateTime={a.occurredAt}>{new Date(a.occurredAt).toLocaleString()}</time>
                  {" · "}{a.topic.name} · {a.kind} · Original problem <code>{a.problemId}</code></li>)}</ul>
            </details>
          )}
          <Suspense fallback={<p role="status">Opening…</p>}><ActivityInsightsPanel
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
          /></Suspense>
          </>
        ) : null}

        {!activeProblem && selectedTopic === "revision" && activityReady && revisitSubTab === "all" ? (
          <AnalyticsDashboard
            problems={problems}
            activities={activities}
            nowDate={nowDate}
            onTopic={id => focusTopicList(id, "all")}
          />
        ) : null}

        {!activeProblem && selectedTopic === "revision" && activityReady && revisitSubTab === "queue" ? (
          <Suspense fallback={<p role="status">Opening…</p>}><RevisionDashboard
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
            currentStreak={currentStreak}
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
          /></Suspense>
        ) : null}

        {activeProblem && !drawerOpen ? (
          <ProblemWorkspaceView notesOpen={notesOpen} onNotesOpen={setNotesOpen}
            onSaveCompanies={async tags=>{
              const {problem:saved}=await api<{problem:Problem}>("/api/problems/"+activeProblem._id,{method:"PATCH",body:JSON.stringify({tags,expectedFields:{tags:activeProblem.tags}})});
              upsertProblem(saved);setActiveProblem(current=>current?._id===saved._id?saved:current);
            }} key={activeProblem._id} onStatus={status=>void updateStatus(activeProblem,status)}
            comparison={comparison?._id===activeProblem._id?comparison:null}
            draftFields={Object.keys(readDraft(activeProblem._id))}
            onChooseVersion={keepDraft=>{
              if(!comparison || comparison._id!==activeProblem._id)return;
              if(!keepDraft && !confirm("Discard this local draft and use the displayed server version?"))return;
              if(keepDraft)rebaseDraft(comparison._id,comparison);
              else acknowledgeDraft(comparison._id,readDraft(comparison._id));
              setActiveProblem(comparison);syncFormFromProblem(comparison);
              skipWorkspaceAutosaveRef.current=true;setWorkspaceSaveState(keepDraft?"dirty":"idle");
              setComparison(null);setError("");
            }}
            onResolve={async()=>{
              const version=viewVersion.current;
              try {const {problem}=await api<{problem:Problem}>("/api/problems/"+activeProblem._id);
                if(version===viewVersion.current)setComparison(problem);
              }catch(e){setError(e instanceof Error?e.message:"Could not reload problem.");}
            }}
            onBookmark={()=>void togglePin(activeProblem)}
            activeProblem={pendingPins.has(activeProblem._id)?{...activeProblem,isPinned:pendingPins.get(activeProblem._id)!}:activeProblem}
            activeRevisionState={activeRevisionState}
            form={form}
            setForm={update => {
              const next = typeof update === "function" ? update(form) : update;
              if (!rememberChanges(activeProblem._id, form, next)) setError("Browser storage is unavailable. Keep this page open until the server confirms the save.");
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
            onOpenStudyView={p=>void openDetails(p,false,undefined,notesOpen,collectionIds)}
            onBackToList={() => { viewVersion.current++; setActiveProblem(null); requestAnimationFrame(()=>window.scrollTo(0,listPosition.current)); }}
            onOpenProblemLink={openProblemLink}
            onCompleteRevision={completeRevision}
            evidenceAttemptId={evidenceAttemptId}
            onAttemptRecorded={syncRecordedAttempt}
            onConfidenceChange={updateConfidence}
            onOpenEditDrawer={openEditDrawer}
            onSaveProblem={() => void saveProblem()}
          />
        ) : selectedTopic !== "revision" ? (
          <>
            <Suspense fallback={null}><PersonalPractice expanded={location.hash === "#dsa/collections"} key={selectedProblemSet+":"+planRestore} set={selectedProblemSet} problems={problems} now={nowDate} open={(p,ids)=>void openDetails(p,false,undefined,false,ids)}/></Suspense>
            <ProblemListView sortedProblems={sortedFilteredProblems} filters={filters} companies={companies} patterns={patterns} onFilter={part=>{
                setFilters(previous => ({ ...previous, ...part }));
                if (bookmarkPage && part.bookmarked === false) navigate("#dsa/problems");
              }}
              setStatusFilter={setStatusFilter} onClear={()=>{setFilters(bookmarkPage ? { ...emptyFilters, bookmarked: true } : emptyFilters);setSearch("");setStatusFilter("all");setRatingFilter("all");setDifficultyFilter("all");setFocusFilter("");setSortByFilter("optimal");setSelectedTopic("all");}} focusFilter={focusFilter} setFocusFilter={setFocusFilter}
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
              onOpenStudy={openStudyView}
              onToggleStatus={updateStatus}
              onOpenEdit={p=>void openDetails(p,false,undefined,true)}
              onTogglePin={togglePin}
              onDelete={deleteProblem}
            />
          </>
        ) : null}
          </>
        )}
        {activityReady && !loading && !readError && !error && selectedTopic === "all" && !activeProblem && <StudyPlan preferences={studyPreferences} streak={currentStreak} problems={problems} activities={activities} now={nowDate}
          due={dueRevisionProblems} timeZone={studyTimeZone} onStudy={openStudyView} onRevision={() => focusTopicList("revision", "revisit")} />}
        {!overviewOpen && !loading && !readError && !error && selectedTopic === "all" && !activeProblem && evidencePanel()}
        {!loading && selectedTopic === "all" && !activeProblem && interviewSuggestion && (
          <section className="java-due" aria-label="Collections interview follow-up">
            <div><strong>{interviewSuggestion.label}</strong><p>{interviewSuggestion.reason}</p></div>
            <button type="button" className="secondary-btn" onClick={() => {
              setJavaSection("Practice"); focusTopicList(javaViews[interviewSuggestion.topic].topic, "all");
            }}>Practice interview follow-up</button>
          </section>
        )}
        {!loading && selectedTopic === "all" && !activeProblem && learningSummaryError && <div className="banner error" role="alert">
          Java review dates are unavailable. <button type="button" onClick={() => setLearningRefresh((value) => value + 1)}>Retry Java review dates</button>
        </div>}
        {!loading && selectedTopic === "all" && !activeProblem && !learningSummaryError && javaReferences.map((ref) => {
          const { topic, title, action } = javaViews[ref];
          const dueAt = learningSummaries[ref];
          return dueAt && new Date(dueAt) <= nowDate ? (
            <section key={topic} className="java-due" aria-label={title + " review due"}>
              <div><strong>{title} review is due</strong><p>Revisit the reasoning from your saved practice.</p></div>
              <button className="secondary-btn" onClick={() => { setJavaSection("Review"); focusTopicList(topic, "all"); }}>{action}</button>
            </section>
          ) : null;
        })}
      </main>

      <ProblemDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        activeProblem={activeProblem}
        activeRevisionState={activeRevisionState}
        form={form}
        setForm={update=>{
          const next=typeof update==="function"?update(form):update;
          if(!writeLocal(drawerSlot(activeProblem?._id),{form:next,version:drawerVersion.current,revision:drawerRevision.current,clientId:drawerIdentity.current}))setError("Browser storage unavailable. Keep the editor open until saved.");
          setForm(next);
        }}
        saving={saving}
        topics={topics}
        error={error}
        onClose={() => { viewVersion.current++; setDrawerOpen(false); }}
        onSave={() => void saveProblem()}
        onOpenLink={openProblemLink}
      />

      {previewNoteProblem ? (
        <Suspense fallback={<p role="status">Opening…</p>}><NotesPreviewModal
          problem={previewNoteProblem}
          onClose={() => setPreviewNoteProblem(null)}
          onOpenWorkspace={(prob) => openStudyView(prob)}
          onOpenEdit={(prob) => openEditDrawer(prob)}
          onOpenLink={(prob) => openProblemLink(prob)}
        /></Suspense>
      ) : null}

      {generalNoteModalOpen && <Suspense fallback={<p role="status">Opening…</p>}><GeneralNoteModal key={editingGeneralNote?._id ?? noteLearningItem ?? "new"}
        note={editingGeneralNote}
        learningItem={noteLearningItem}
        onClose={() => setGeneralNoteModalOpen(false)}
        onSaved={note => { cancelNotes(); setGeneralNotes(prev => [note, ...prev.filter(n => n._id !== note._id)]); }}
      /></Suspense>}
    </div>
  );

  return dashboardView;
}
