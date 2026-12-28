import { useEffect, useState } from "react";
import favicon from "../assets/favicon.svg";
import { useDialog } from "../hooks/useDialog";
import { topicSubCategories } from "../data/categories";
import type { Topic } from "../appTypes";
import { workspaces, workspaceCommands, type WorkspaceId } from "../workspaceNavigation";
import "./context-navigation.css";

const paths: Record<WorkspaceId | "menu" | "close" | "panel", string> = {
  today: "M3 10 12 3l9 7v10H3z M9 20v-6h6v6",
  dsa: "M8 6 2 12l6 6m8-12 6 6-6 6m-2-15-4 18",
  theory: "M12 6v15m0-15C9 4 6 4 3 4v14c3 0 6 0 9 3 3-3 6-3 9-3V4c-3 0-6 0-9 2Z",
  practice: "M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z M8 12l3 3 5-6",
  career: "M3 8h18v12H3z M8 8V4h8v4 M3 13h18m-10 0v2h2v-2",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  panel: "M3 5h18v14H3z M9 5v14",
};

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}

type Props = {
  workspace: WorkspaceId;
  page: string;
  isOpen: boolean;
  collapsed: boolean;
  pins: string[];
  hasLegacySet: boolean;
  selectedTopic: string;
  selectedProblemSet: string;
  topics: Topic[];
  dueRevisionCount: number;
  topicStatsMap: Map<string, { solved: number; total: number }>;
  onBrowse: (section: string) => void;
  onOpen: () => void;
  onClose: () => void;
  onCollapse: () => void;
  onIntent?: (href:string) => void;
  onNavigate: (href: string) => void;
  onProblemSetChange: (set: string) => void;
  onFocusTopic: (topic: string) => void;
};

export function AppSidebar({
  workspace, page, isOpen, collapsed, pins, hasLegacySet, selectedTopic, onBrowse,
  selectedProblemSet, topics, dueRevisionCount, topicStatsMap, onOpen, onClose,
  onCollapse, onIntent, onNavigate, onProblemSetChange, onFocusTopic,
}: Props) {
  const [drawerWorkspace, browse] = useState(workspace);
  useEffect(() => { onBrowse(isOpen ? drawerWorkspace : ""); }, [isOpen, drawerWorkspace, onBrowse]);
  const dialog = useDialog<HTMLDivElement>(isOpen, onClose);
  useEffect(() => {
    const mode = matchMedia("(min-width: 1181px)");
    const change = () => { if (mode.matches) onClose(); };
    if (isOpen) mode.addEventListener("change", change);
    return () => mode.removeEventListener("change", change);
  }, [isOpen, onClose]);

  const current = workspaces.find(item => item.id === workspace)!;
  const menu = workspaces.find(item => item.id === (isOpen ? drawerWorkspace : workspace))!;
  const chosenTopic = topics.some(topic => topic._id === selectedTopic);

  return <>
    <header className="context-mobile">
      <button onClick={() => { browse(workspace); onOpen(); }} className="context-icon"
        aria-label="Open menu" aria-expanded={isOpen} aria-controls="context-sidebar">
        <Icon name="menu" />
      </button>
      <div className="context-mobile-title"><strong>CareerOS</strong><span>{current.label}</span></div>
      <button className="context-quick-dsa" onClick={() => onNavigate("#dsa/problems")}>
        <Icon name="dsa" /> DSA
      </button>
    </header>
    <nav className="context-rail" aria-label="Workspaces">
      <img className="context-mark" src={favicon} alt="CareerOS" />
      {workspaces.map(item => <button className="context-workspace" type="button"
        key={item.id} onPointerEnter={e=>{if(e.pointerType==="mouse")onIntent?.(item.destinations[0].href);}}
        onFocus={()=>onIntent?.(item.destinations[0].href)} aria-current={workspace === item.id || undefined}
        onClick={() => {
          if (workspace !== item.id || item.id === "theory") onNavigate(item.destinations[0].href);
          else if (collapsed) onCollapse();
          else onNavigate(item.destinations[0].href);
        }}>
        <Icon name={item.id}/><span>{item.label}</span>
      </button>)}
      <button className="context-icon context-collapse" type="button" onClick={onCollapse}
        aria-expanded={!collapsed} aria-controls="context-sidebar"
        aria-label={collapsed ? "Show sidebar" : "Hide sidebar"} title={collapsed ? "Show sidebar" : "Hide sidebar"}>
        <Icon name="panel"/>
      </button>
    </nav>
    {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}
    <div ref={dialog} id="context-sidebar" className={`context-sidebar sidebar${isOpen ? " open" : ""}`}
      role={isOpen ? "dialog" : "complementary"} aria-modal={isOpen || undefined}
      aria-label="Workspace navigation">
      <div className="context-drawer-head">
        <strong>CareerOS</strong>
        <button className="context-icon" type="button" aria-label="Close menu" onClick={onClose}><Icon name="close"/></button>
      </div>
      <nav className="context-drawer-workspaces" aria-label="Workspaces">
        {workspaces.map(item => <button key={item.id} type="button" className="context-workspace"
          aria-pressed={menu.id === item.id} aria-current={workspace === item.id || undefined}
          onClick={() => item.id === "theory" ? onNavigate("#learn") : browse(item.id)}><Icon name={item.id}/><span>{item.label}</span></button>)}
      </nav>
      <nav className="context-destinations" aria-label={menu.label + " destinations"}>
        <p className="context-section-label" aria-hidden="true">{menu.label}</p>
        {menu.id === "theory" && <button className="context-link" onClick={() => onNavigate("#learn")}>Learn</button>}
        {menu.id === "theory" && <details className="context-tools"><summary>Study tools</summary>
          {menu.destinations.slice(1).map(item => <button key={item.href} className="context-link"
            aria-current={item.href === page ? "page" : undefined} onClick={() => onNavigate(item.href)}>{item.label}</button>)}
        </details>}
        {menu.id !== "theory" && menu.destinations.map(destination => (
          <button key={destination.href} className="context-link" type="button"
            aria-current={page === destination.href && !(chosenTopic && destination.href === "#dsa/problems") ? "page" : undefined}
            onPointerEnter={e=>{if(e.pointerType==="mouse")onIntent?.(destination.href);}}
            onFocus={()=>onIntent?.(destination.href)}
            onClick={() => onNavigate(destination.href)}>
            {destination.label}
            {destination.href.endsWith("revision") && dueRevisionCount > 0 &&
              <span className="context-count" aria-label={dueRevisionCount + " due today"}>{dueRevisionCount}</span>}
          </button>
        ))}
      </nav>
      {menu.id === "dsa" && <section className="context-topics" aria-label="DSA curriculum">
        <label className="context-field">Curriculum
          <select aria-label="Curriculum" value={selectedProblemSet} onChange={event => onProblemSetChange(event.target.value)}>
            <option value="set1">Core roadmap · Set 1</option>
            <option value="set2">Topic drills · Set 2</option>
            <option value="set3">Mixed practice · Set 3</option>
            {hasLegacySet && <option value="set4">Historical curriculum · Set 4</option>}
          </select>
        </label>
        <details open={chosenTopic || undefined}>
          <summary>Roadmap topics</summary>
          {topics.map(topic => {
            const stats = topicStatsMap.get(topic._id);
            const active = selectedTopic === topic._id;
            const subtopics = topicSubCategories[topic.slug] ?? [];
            return <div key={topic._id}>
              <button className="context-link" type="button" aria-current={active ? "page" : undefined}
                onClick={() => onFocusTopic(topic._id)}>
                <span>{topic.name}</span><span className="context-count">{stats?.solved ?? 0}/{stats?.total ?? 0}</span>
              </button>
              {active && subtopics.length > 0 && <ul className="context-subtopics">
                {subtopics.map(sub => <li key={sub.id}>{sub.label}</li>)}
              </ul>}
            </div>;
          })}
        </details>
      </section>}
      {pins.length > 0 && <nav className="context-pins" aria-label="Pinned destinations">
        <h2>Pinned</h2>
        {pins.map(href => {
          const destination = workspaceCommands.find(item => item.href === href);
          return destination && <button key={href} type="button" className="context-link"
            onClick={() => onNavigate(href)}>{destination.label}</button>;
        })}
      </nav>}
    </div>
  </>;
}
