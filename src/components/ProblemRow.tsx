import { safeWebUrl } from "../api/webUrl";
import { CompanyMarks } from "./ProblemCompanies";
import { memo } from "react";
import type { Problem, RevisionState, Status } from "../appTypes";
import { hasNoteContent } from "../utils/problemUtils";

export type ProblemRowProps = {
  showTopic?: boolean;
  problem: Problem;
  displayIndex: number;
  canEdit: boolean;
  revisionState: RevisionState;
  justSolved?: boolean;
  isFocused?: boolean;
  onOpenStudy: (problem: Problem) => void;
  onToggleStatus: (problem: Problem, nextStatus: Status) => void;
  onOpenEdit: (problem: Problem) => void;
  onTogglePin: (problem: Problem) => void;
  onDelete: (problemId: string) => void;
};

export const ProblemRow = memo(function ProblemRow({
  problem,
  showTopic,
  displayIndex,
  canEdit,
  revisionState,
  onTogglePin,
  justSolved,
  isFocused,
  onOpenStudy,
  onToggleStatus,
  onOpenEdit,
  onDelete,
}: ProblemRowProps) {
  const hasNote = hasNoteContent(problem);

  function nextStatusCycle(current: Status): Status {
    if (current === "unsolved") return "solved";
    if (current === "solved") return "unsolved";
    return "solved";
  }

  return (
    <tr
      className={`table-problem-row${justSolved ? " row-just-solved" : ""}${isFocused ? " row-kb-focused" : ""}`}
      data-pid={problem._id}
    >
      <td className="star-col">
        <button
          className="problem-star"
          type="button"
          aria-pressed={!!problem.isPinned}
          aria-busy={problem.bookmarkSaving || undefined}
          aria-label={"Bookmark " + problem.title}
          title={
            problem.bookmarkSaving
              ? "Saving bookmark…"
              : problem.isPinned
                ? "Remove bookmark"
                : "Bookmark problem"
          }
          onClick={() => onTogglePin(problem)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.44 1.08 6.28L12 17.16l-5.63 2.96 1.08-6.28L2.9 9.4l6.3-.9z" />
          </svg>
        </button>
      </td>
      <td className="status-col">
        <div className="status-cell-content">
          {problem.status === "shaky" && (
            <small title="Historical confidence flag">Shaky</small>
          )}
          <span className="row-index-num">{displayIndex}</span>
          <button
            type="button"
            className={`status-checkbox${problem.status === "solved" ? " checked" : ""}`}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onToggleStatus(problem, nextStatusCycle(problem.status));
            }}
            aria-pressed={problem.status === "solved"}
            aria-label={`Mark ${problem.title} ${problem.status === "solved" ? "unsolved" : "solved"}`}
            title={
              problem.status === "solved" ? "Mark unsolved" : "Mark solved"
            }
          >
            {problem.status === "solved" ? (
              <span className="checkbox-inner-dot" />
            ) : null}
          </button>
        </div>
      </td>
      <td className="problem-title-col">
        <div className="problem-title-wrapper">
          <a
            href={safeWebUrl(problem.platformUrl)}
            target="_blank"
            rel="noreferrer"
            className="problem-title-text"
            onClick={(event) => event.stopPropagation()}
            title={`Open ${problem.title} on ${problem.platformName}`}
          >
            {problem.title}
          </a>
          {(showTopic || problem.pattern) && (
            <span className="pattern-chip">
              {[showTopic && problem.topic.name, problem.pattern]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </div>
      </td>
      <td className="difficulty-col">
        <span
          className={`difficulty-pill difficulty-${problem.difficulty.toLowerCase()}`}
        >
          {problem.difficulty}
        </span>
      </td>
      <td className="company-col">
        <CompanyMarks problem={problem} />
      </td>
      <td className="revision-col">
        {revisionState.isComplete
          ? "Complete"
          : revisionState.isScheduled
            ? revisionState.subtitle
            : "—"}
      </td>
      <td className="practice-col">
        <button
          className="table-workspace-btn"
          title="Open Problem Workspace"
          onClick={() => onOpenStudy(problem)}
        >
          Workspace
        </button>
      </td>
      <td className="note-col">
        <button
          className={"table-note-btn" + (hasNote ? " has-note" : "")}
          title="Edit Note"
          onClick={() => onOpenEdit(problem)}
        >
          Notes{hasNote && <span aria-label="contains notes"> •</span>}
        </button>
      </td>
      {canEdit ? (
        <td className="delete-col">
          <button
            className="table-delete-btn"
            onClick={(event) => {
              event.stopPropagation();
              if (
                window.confirm("Are you sure you want to delete this problem?")
              ) {
                onDelete(problem._id);
              }
            }}
          >
            Delete
          </button>
        </td>
      ) : null}
    </tr>
  );
});
