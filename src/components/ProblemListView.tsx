import { focusLabels } from "../utils/interviewFocus";
import { Fragment, type Dispatch, type SetStateAction } from "react";
import type {
  Difficulty,
  Problem,
  RatingFilterOption,
  RevisionState,
  SortByOption,
  Status,
} from "../appTypes";
import type { LibraryFilters } from "../appTypes";
import { SectionBlock } from "./SectionBlock";

type SectionGroup = {
  sectionKey: string;
  sectionName: string;
  solvedCount: number;
  totalCount: number;
  problems: Array<{ problem: Problem; displayIndex: number }>;
};

export type ProblemTopicGroup = {
  topicId: string;
  topicName: string;
  accent: string;
  solvedCount: number;
  totalCount: number;
  sections: SectionGroup[];
};

type ProblemListViewProps = {
  filters: LibraryFilters;
  onFilter: (part: Partial<LibraryFilters>) => void;
  companies: string[];
  patterns: string[];
  onClear: () => void;
  setStatusFilter: (value: Status | "all") => void;
  focusFilter: string;
  setFocusFilter: (s: string) => void;
  search: string;
  sortByFilter: SortByOption;
  difficultyFilter: Difficulty | "all";
  ratingFilter: RatingFilterOption;
  selectedTopic: string;
  selectedTopicName: string | null;
  statusFilter: Status | "all" | "revisit";
  sortedProblems: Problem[];
  filteredProblemCount: number;
  groupedByTopicAndSection: ProblemTopicGroup[];
  loading: boolean;
  editMode: boolean;
  expandedTopics: Set<string>;
  deferredSearch: string;
  revisionStateMap: Map<string, RevisionState>;
  nowDate: Date;
  justSolvedIds: Set<string>;
  kbFocusedId: string | null;
  sectionRowLimit: number;
  setSearch: Dispatch<SetStateAction<string>>;
  setSortByFilter: Dispatch<SetStateAction<SortByOption>>;
  setDifficultyFilter: Dispatch<SetStateAction<Difficulty | "all">>;
  setRatingFilter: Dispatch<SetStateAction<RatingFilterOption>>;
  setSectionRowLimit: Dispatch<SetStateAction<number>>;
  onQuickAdd: () => void;
  onToggleTopicExpanded: (topicId: string) => void;
  onOpenStudy: (problem: Problem) => void;
  onToggleStatus: (problem: Problem, nextStatus: Status) => void;
  onOpenEdit: (problem: Problem) => void;
  onTogglePin: (problem: Problem) => void;
  onDelete: (problemId: string) => void;
};

export function ProblemListView({
  search,
  focusFilter,
  setFocusFilter,
  filters,
  onFilter,
  companies,
  patterns,
  onClear,
  setStatusFilter,
  sortByFilter,
  difficultyFilter,
  ratingFilter,
  selectedTopic,
  selectedTopicName,
  statusFilter,
  filteredProblemCount,
  sortedProblems,
  groupedByTopicAndSection,
  loading,
  editMode,
  expandedTopics,
  deferredSearch,
  revisionStateMap,
  nowDate,
  justSolvedIds,
  kbFocusedId,
  sectionRowLimit,
  setSearch,
  setSortByFilter,
  setDifficultyFilter,
  setRatingFilter,
  setSectionRowLimit,
  onQuickAdd,
  onToggleTopicExpanded,
  onOpenStudy,
  onToggleStatus,
  onOpenEdit,
  onTogglePin,
  onDelete,
}: ProblemListViewProps) {
  const isGroupedView = selectedTopic === "all" || selectedTopic === "revision";

  const flat = Boolean(
    deferredSearch.trim() ||
    statusFilter !== "all" ||
    difficultyFilter !== "all" ||
    ratingFilter !== "all" ||
    focusFilter ||
    Object.values(filters).some(Boolean) ||
    sortByFilter !== "optimal",
  );
  return (
    <>
      <section className="filters">
        <input
          aria-label="Search problems"
          className="search-input"
          placeholder="Search problems, IDs or companies…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={sortByFilter}
          onChange={(event) =>
            setSortByFilter(event.target.value as SortByOption)
          }
          title="Sort solving order"
        >
          <option value="optimal">Roadmap order</option>
          <option value="status">Unsolved first</option>
          <option value="difficulty">Difficulty</option>
          <option value="rating">Importance</option>
          <option value="title">Title A–Z</option>
        </select>

        <select
          aria-label="Difficulty"
          value={difficultyFilter}
          onChange={(event) =>
            setDifficultyFilter(event.target.value as Difficulty | "all")
          }
        >
          <option value="all">All difficulty</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <select
          aria-label="Problem status filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as Status | "all")}
        >
          {Object.entries({
            all: "All statuses",
            unsolved: "Unsolved",
            solved: "Solved",
            shaky: "Shaky (historical)",
            skipped: "Skipped",
            revisit: "Bookmarked",
          }).map(([v, l]) => (
            <option value={v} key={v}>
              {l}
            </option>
          ))}
        </select>
        <select
          aria-label="Company"
          value={filters.company}
          onChange={(e) => onFilter({ company: e.target.value })}
        >
          <option value="">All companies</option>
          {filters.company && !companies.includes(filters.company) && (
            <option value={filters.company}>{filters.company}</option>
          )}
          {companies.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <details className="more-filters">
          <summary>More filters</summary>
          <div>
            <select
              aria-label="Pattern"
              value={filters.pattern}
              onChange={(e) => onFilter({ pattern: e.target.value })}
            >
              <option value="">All patterns</option>
              {patterns.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={filters.due}
                onChange={(e) => onFilter({ due: e.target.checked })}
              />{" "}
              Due for revision
            </label>
            <label>
              <input
                type="checkbox"
                checked={filters.notes}
                onChange={(e) => onFilter({ notes: e.target.checked })}
              />{" "}
              Has notes
            </label>
            <label>
              <input
                type="checkbox"
                checked={filters.bookmarked}
                onChange={(e) => onFilter({ bookmarked: e.target.checked })}
              />{" "}
              Bookmarked only
            </label>
            <label>
              <input
                type="checkbox"
                checked={filters.revisit}
                onChange={(e) => onFilter({ revisit: e.target.checked })}
              />{" "}
              Flagged for revision
            </label>
            <select
              value={ratingFilter}
              onChange={(event) =>
                setRatingFilter(event.target.value as RatingFilterOption)
              }
              title="Filter problems by rating"
            >
              <option value="all">All ratings ⭐</option>
              <option value="10">10 ⭐ (Top Priority)</option>
              <option value="8-9">8-9 ⭐ (High Priority)</option>
              <option value="5-7">5-7 ⭐ (Medium)</option>
            </select>

            <select
              aria-label="Interview focus"
              value={focusFilter}
              onChange={(e) => setFocusFilter(e.target.value)}
            >
              <option value="">All interview focus</option>
              {[...focusLabels, "Unclassified"].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
        </details>
        <button className="ghost-btn clear-library-filters" onClick={onClear}>
          Clear filters
        </button>
        <button className="ghost-btn" onClick={onQuickAdd}>
          Quick add
        </button>
      </section>

      <section className="problem-list">
        <div className="section-heading">
          <div>
            <h2>Problem library</h2>
            <span className="section-note">
              {filteredProblemCount}{" "}
              {filteredProblemCount === 1 ? "problem" : "problems"}
            </span>
          </div>
          <span className="section-note">
            {selectedTopicName ??
              (selectedTopic === "revision" ? "Revision Queue" : "All")}
          </span>
        </div>

        {loading ? (
          <div className="empty-state loading-state" role="status">
            Loading problems…
          </div>
        ) : filteredProblemCount === 0 ? (
          <div className="empty-state">
            No matching problems. Try another search or adjust the filters.
          </div>
        ) : (
          <div className="problem-table-container">
            <table className="dsa-table library-table">
              <thead>
                <tr>
                  {[
                    "Star",
                    "Status",
                    "Problem",
                    "Difficulty",
                    "Companies",
                    "Revision",
                    "Workspace",
                    "Notes",
                  ].map((label) => (
                    <th key={label} scope="col">
                      {label}
                    </th>
                  ))}
                  {editMode ? <th style={{ width: "90px" }}>Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {flat ? (
                  <SectionBlock
                    flat
                    group={{
                      sectionKey: "results",
                      sectionName: "",
                      totalCount: sortedProblems.length,
                      solvedCount: 0,
                      problems: sortedProblems.map((problem, index) => ({
                        problem,
                        displayIndex: index + 1,
                      })),
                    }}
                    accent=""
                    canEdit={editMode}
                    revisionStateMap={revisionStateMap}
                    nowDate={nowDate}
                    justSolvedIds={justSolvedIds}
                    kbFocusedId={kbFocusedId}
                    onOpenStudy={onOpenStudy}
                    onToggleStatus={onToggleStatus}
                    onOpenEdit={onOpenEdit}
                    onTogglePin={onTogglePin}
                    onDelete={onDelete}
                    rowLimit={sectionRowLimit}
                    onLoadMore={() => setSectionRowLimit((value) => value + 30)}
                    isRevisitView={false}
                  />
                ) : isGroupedView ? (
                  groupedByTopicAndSection.map((group) => {
                    const isExpanded = expandedTopics.has(group.topicId);
                    return (
                      <Fragment key={group.topicId}>
                        <tr className="table-topic-header-row">
                          <td
                            colSpan={editMode ? 9 : 8}
                            className="table-topic-header-cell"
                          >
                            <button
                              className="topic-header-content"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                onToggleTopicExpanded(group.topicId)
                              }
                            >
                              <span
                                className="expand-arrow"
                                style={{ color: group.accent }}
                              >
                                {isExpanded ? "▼" : "▶"}
                              </span>
                              <span className="topic-name">
                                {group.topicName}
                              </span>
                              <span className="topic-stats-badge">
                                {statusFilter === "revisit"
                                  ? `${group.totalCount} bookmarks`
                                  : `${group.solvedCount} / ${group.totalCount} Solved`}
                              </span>
                            </button>
                          </td>
                        </tr>

                        {isExpanded
                          ? group.sections.map((sectionGroup) => (
                              <SectionBlock
                                key={sectionGroup.sectionKey}
                                group={sectionGroup}
                                accent={group.accent}
                                canEdit={editMode}
                                revisionStateMap={revisionStateMap}

                                nowDate={nowDate}
                                justSolvedIds={justSolvedIds}
                                kbFocusedId={kbFocusedId}
                                onOpenStudy={onOpenStudy}
                                onToggleStatus={onToggleStatus}
                                onOpenEdit={onOpenEdit}
                                onTogglePin={onTogglePin}

                                onDelete={onDelete}
                                rowLimit={sectionRowLimit}
                                onLoadMore={() =>
                                  setSectionRowLimit((value) => value + 30)
                                }
                                isRevisitView={statusFilter === "revisit"}
                              />
                            ))
                          : null}
                      </Fragment>
                    );
                  })
                ) : (
                  groupedByTopicAndSection.flatMap((group) =>
                    group.sections.map((sectionGroup) => (
                      <SectionBlock
                        key={sectionGroup.sectionKey}
                        group={sectionGroup}
                        accent={group.accent}
                        canEdit={editMode}
                        revisionStateMap={revisionStateMap}

                        nowDate={nowDate}
                        justSolvedIds={justSolvedIds}
                        kbFocusedId={kbFocusedId}
                        onOpenStudy={onOpenStudy}
                        onToggleStatus={onToggleStatus}
                        onOpenEdit={onOpenEdit}
                        onTogglePin={onTogglePin}

                        onDelete={onDelete}
                        rowLimit={sectionRowLimit}
                        onLoadMore={() =>
                          setSectionRowLimit((value) => value + 30)
                        }
                        isRevisitView={statusFilter === "revisit"}
                      />
                    )),
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
