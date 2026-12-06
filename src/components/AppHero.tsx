import { ThemeSwitch } from "./ThemeSwitch";

type Props = {
  heading: string;
  editMode: boolean;
  exportingData: boolean;
  onAdd: () => void;
  onToggleEditMode: () => void;
  onRefresh: () => void;
  onExport: () => void;
  onLogout: () => void;
};
export function AppHero({
  heading,
  editMode,
  exportingData,
  onAdd,
  onToggleEditMode,
  onRefresh,
  onExport,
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
            <button onClick={onToggleEditMode}>
              {editMode ? "Finish editing" : "Edit problem list"}
            </button>
            <button onClick={onRefresh}>Refresh data</button>
            <button onClick={onExport} disabled={exportingData}>
              {exportingData ? "Exporting…" : "Export set as JSON"}
            </button>
            <button onClick={onLogout}>Sign out</button>
          </div>
        </details>
        <button className="primary-btn" onClick={onAdd}>
          + Add problem
        </button>
      </div>
    </header>
  );
}
