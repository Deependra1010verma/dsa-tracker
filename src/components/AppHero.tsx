import { ThemeSwitch } from "./ThemeSwitch";
import { workspaces, type WorkspaceId } from "../workspaceNavigation";

type Props = {
  heading: string;onFind:()=>void;
  workspace: WorkspaceId;
  onSettings: () => void;
  onTutor: () => void;
  onPin?: () => void;
  pinned: boolean;
  showProblemActions?: boolean;
  editMode: boolean;
  exportingData: boolean;
  onAdd: () => void;
  onToggleEditMode: () => void;
  onRefresh: () => void;
  onExport: () => void;
  onBackup: () => void;
  onLogout: () => void;
};
export function AppHero({
  heading,onFind,workspace,onSettings,onTutor,onPin,pinned,
  showProblemActions = true,
  editMode,
  exportingData,
  onAdd,
  onToggleEditMode,
  onRefresh,
  onExport,onBackup,
  onLogout,
}: Props) {
  return (
    <header className="workspace-head">
      {heading === "Learn" ? <a href="#learn" className="course-brand">Learn</a> : <div>
        {heading !== "Today" && heading !== "Practice" && <p className="overline">{workspaces.find(item => item.id === workspace)?.label}</p>}
        <h1>{heading}</h1>
      </div>}
      <div className="head-actions">
        <button className="finder-launch" onClick={onFind}>Search <span className="search-scope">workspace</span> <kbd aria-hidden="true">⌘/Ctrl K</kbd></button>
        <button className="finder-launch" onClick={onTutor} aria-label="Open Study Tutor">Tutor</button>
        <ThemeSwitch />
        <details className="workspace-menu">
          <summary aria-label="Workspace actions">•••</summary>
          <div>
            {showProblemActions && <button onClick={onToggleEditMode}>
              {editMode ? "Finish editing" : "Edit problem list"}
            </button>}
            <button onClick={onRefresh}>Refresh data</button>
            <button onClick={onSettings}>Settings</button>
            {onPin && <button onClick={onPin}>{pinned ? "Unpin this destination" : "Pin this destination"}</button>}
            {showProblemActions && <button onClick={onExport} disabled={exportingData}>
              {exportingData ? "Exporting…" : "Export set as JSON"}
            </button>}
            <button onClick={onBackup}>Backup and restore</button>
            <button onClick={onLogout}>Sign out</button>
          </div>
        </details>
        {showProblemActions && <button className="primary-btn" onClick={onAdd}>
          + Add problem
        </button>}
      </div>
    </header>
  );
}
