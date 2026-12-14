import favicon from "../assets/favicon.svg";
import { useDialog } from "../hooks/useDialog";
import { topicSubCategories } from "../data/categories";
import type { Status, Topic } from "../appTypes";

type TopicStats = {
  solved: number;
  revisit: number;
  total: number;
};

type AppSidebarProps = {
  hasLegacySet: boolean;
  isOpen: boolean;
  selectedTopic: string;
  selectedProblemSet: string;
  topics: Topic[];
  problemCount: number;
  generalNotesCount: number;
  dueRevisionCount: number;
  topicStatsMap: Map<string, TopicStats>;
  onOpen: () => void;
  onClose: () => void;
  onRefresh: () => void;
  onProblemSetChange: (problemSet: string) => void;
  onFocusTopic: (topicId: string, nextStatus: Status | "all" | "revisit") => void;
  onOpenRevision: () => void;
  onOpenGeneralNotes: () => void;
  onOpenTheory: () => void;
  javaActive: boolean;
  onOpenJava: () => void;
  coreJavaActive: boolean;
  onOpenCoreJava: () => void;
};

export function AppSidebar({
  hasLegacySet,
  isOpen,
  selectedTopic,
  selectedProblemSet,
  topics,
  problemCount,
  generalNotesCount,
  dueRevisionCount,
  topicStatsMap,
  onOpen,
  onClose,
  onRefresh,
  onProblemSetChange,
  onFocusTopic,
  onOpenRevision,
  onOpenGeneralNotes,
  onOpenTheory,
  javaActive,
  onOpenJava,
  coreJavaActive,
  onOpenCoreJava,
}: AppSidebarProps) {
  const dialog = useDialog<HTMLElement>(isOpen, onClose);
  return (
    <>
      <header className="mobile-header">
        <button className="menu-btn" onClick={onOpen} aria-label="Open menu">
          <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
        <span className="mobile-title">CareerOS</span>
        <div className="mobile-header-actions">
          <button className="icon-btn" onClick={onRefresh} title="Refresh">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 4v6h-6M1 20v-6h6"></path>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
          </button>
        </div>
      </header>

      {isOpen ? <div className="sidebar-backdrop" onClick={onClose} /> : null}

      <aside ref={dialog} role={isOpen ? "dialog" : undefined} aria-modal={isOpen || undefined} aria-label="Workspace navigation" className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-header-mobile">
          <span className="sidebar-mobile-title">Topics</span>
          <button className="close-btn" onClick={onClose} aria-label="Close menu">
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="wordmark"><img src={favicon} alt="" />CareerOS</div>
        <button className={"topic-card "+(selectedTopic==="home"?"active":"")} onClick={()=>onFocusTopic("home","all")}><span className="topic-name">Home</span></button>
        <button className={`topic-card all-topics ${selectedTopic === "all" ? "active" : ""}`} onClick={() => onFocusTopic("all", "all")}>
          <div>
            <span className="topic-name">DSA Intelligence</span><span className="topic-subtitle">Study overview</span>

          </div>
          <span className="topic-count">{problemCount}</span>
        </button>

        <button type="button" className={`topic-card ${selectedTopic === "theory" ? "active" : ""}`}
          aria-current={selectedTopic === "theory" ? "page" : undefined} onClick={onOpenTheory}>
          <div className="topic-copy"><span className="topic-name">Theory Studio</span>
            <span className="topic-subtitle">Interactive episodes</span></div>
        </button>
        {[["knowledge","Knowledge map"],["engineering","Engineering lab"],["career_projects","Project Studio"],["career_interviews","Interview Lab"],["career_planner","Study planner"],["settings","Settings"]].map(([id,label])=><button key={id} className={"topic-card "+(selectedTopic===id?"active":"")} onClick={()=>onFocusTopic(id,"all")}><span className="topic-name">{label}</span></button>)}
        <button className={`topic-card ${selectedTopic==="career_mission"?"active":""}`} onClick={()=>onFocusTopic("career_mission","all")}><div className="topic-copy"><span className="topic-name">Career mission control</span><span className="topic-subtitle">Goals, applications and projects</span></div></button>
        <button className={`topic-card ${selectedTopic === "tutor" ? "active" : ""}`} aria-current={selectedTopic==="tutor"?"page":undefined} onClick={() => onFocusTopic("tutor","all")}>
          <div className="topic-copy"><span className="topic-name">Study tutor</span><span className="topic-subtitle">Plan your next session</span></div>
        </button>

        <button className={`topic-card ${selectedTopic === "revision" ? "active" : ""}`} onClick={onOpenRevision}>
          <div className="topic-dot revision-dot" />
          <div className="topic-copy">
            <span className="topic-name">Revision</span>
            <span className="topic-subtitle">{dueRevisionCount} due today</span>
          </div>
          <span className="topic-count">{dueRevisionCount}</span>
        </button>

        <button
          className={`topic-card ${selectedTopic === "general_notes" ? "active" : ""}`}
          onClick={onOpenGeneralNotes}
        >
          <div className="topic-dot" style={{ background: "#38bdf8" }} />
          <div className="topic-copy">
            <span className="topic-name">Study notes</span>
            <span className="topic-subtitle">Personal reference</span>
          </div>
          <span className="topic-count">
            {generalNotesCount}
          </span>
        </button>

        <button type="button" className={`topic-card ${javaActive ? "active" : ""}`}
          aria-current={javaActive ? "page" : undefined} onClick={onOpenJava}>
          <div className="topic-copy"><span className="topic-name">Java Collections</span>
            <span className="topic-subtitle">Learning path</span></div>
        </button>
        <button type="button" className={`topic-card ${coreJavaActive ? "active" : ""}`}
          aria-current={coreJavaActive ? "page" : undefined} onClick={onOpenCoreJava}>
          <div className="topic-copy"><span className="topic-name">Core Java</span>
            <span className="topic-subtitle">Language foundations</span></div>
        </button>

        <p className="nav-label">DSA curriculum</p>
        <div className="problem-set-picker">
          <select aria-label="Curriculum" value={selectedProblemSet} onChange={(event) => onProblemSetChange(event.target.value)}>
            <option value="set1">Core roadmap · Set 1</option>
            <option value="set2">Topic drills · Set 2</option>
            <option value="set3">Mixed practice · Set 3</option>
            {hasLegacySet && <option value="set4">Historical curriculum · Set 4</option>}
          </select>
        </div>

        <p className="nav-label">Topics</p>
        <div className="topic-list">
          {topics.map((topic) => {
            const active = selectedTopic === topic._id;
            const liveStats = topicStatsMap.get(topic._id) ?? { solved: 0, revisit: 0, total: 0 };
            const subCategories = topicSubCategories[topic.slug] ?? [];

            return (
              <div key={topic._id} className="sidebar-topic-group">
                <button className={`topic-card ${active ? "active" : ""}`} onClick={() => onFocusTopic(topic._id, "all")}>
                  <div className="topic-dot" style={{ background: topic.accent }} />
                  <div className="topic-copy">
                    <span className="topic-name">{topic.name}</span>
                    <span className="topic-subtitle">
                      {liveStats.solved}/{liveStats.total} done
                    </span>
                  </div>
                  <span className="topic-count">{liveStats.total}</span>
                </button>
                {active && subCategories.length > 0 ? (
                  <div className="topic-subcategory-list" aria-label={`${topic.name} subtopics`}>
                    {subCategories.map((sub) => (
                      <div key={sub.id} className="topic-subcategory-item">
                        {sub.label}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
