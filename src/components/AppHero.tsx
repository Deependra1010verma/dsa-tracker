import { ThemeSwitch } from "./ThemeSwitch";

type Props = {
  heading: string;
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
  heading,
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
      <div>
        <p className="overline">Practice workspace</p>
        <h1>{heading}</h1>
      </div>
      <div className="head-actions">
        <ThemeSwitch />
        <details className="workspace-menu">
          <summary aria-label="Workspace actions">•••</summary>
          <div>
            {showProblemActions && <button onClick={onToggleEditMode}>
              {editMode ? "Finish editing" : "Edit problem list"}
            </button>}
            <button onClick={onRefresh}>Refresh data</button>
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
