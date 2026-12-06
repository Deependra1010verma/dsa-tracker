import type { Dispatch, SetStateAction } from "react";
import type { Status } from "../appTypes";
import { StatCard } from "./StatCards";

export type DashboardStatsValue = {
  totalProblems: number;
  solvedProblems: number;
  revisitProblems: number;
  unsolvedProblems: number;
  skippedProblems?: number;
};

type DashboardStatsProps = {
  selectedTopic: string;
  visibleStats: DashboardStatsValue | null;
  visibleProgress: number;
  statusFilter: Status | "all" | "revisit";
  setStatusFilter: Dispatch<SetStateAction<Status | "all" | "revisit">>;
};

export function DashboardStats({
  selectedTopic,
  visibleStats,
  visibleProgress,
  statusFilter,
  setStatusFilter,
}: DashboardStatsProps) {
  return (
    <>
      <section className="stats-grid">
        <StatCard
          label="Total"
          value={visibleStats?.totalProblems ?? 0}
          hint={selectedTopic === "all" ? "In this curriculum" : "In this topic"}
          onClick={() => setStatusFilter("all")}
          isActive={statusFilter === "all"}
        />
        <StatCard
          label="Solved"
          value={visibleStats?.solvedProblems ?? 0}
          hint={`${visibleProgress}% complete`}
          onClick={() => setStatusFilter((prev) => (prev === "solved" ? "all" : "solved"))}
          isActive={statusFilter === "solved"}
        />
        <StatCard
          label="Bookmarked"
          value={visibleStats?.revisitProblems ?? 0}
          hint={selectedTopic === "all" ? "Starred problems" : "Topic starred"}
          onClick={() => setStatusFilter((prev) => (prev === "revisit" ? "all" : "revisit"))}
          isActive={statusFilter === "revisit"}
        />
        <StatCard
          label="Unsolved"
          value={visibleStats?.unsolvedProblems ?? 0}
          hint={selectedTopic === "all" ? "Still pending" : "Topic pending"}
          onClick={() => setStatusFilter((prev) => (prev === "unsolved" ? "all" : "unsolved"))}
          isActive={statusFilter === "unsolved"}
        />
      </section>

    </>
  );
}
