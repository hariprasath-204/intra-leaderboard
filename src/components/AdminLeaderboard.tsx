"use client";

import React, { useMemo, useState } from "react";
import { Award, Download, Search, Trophy } from "lucide-react";
import {
  buildTeamCategoryMap,
  filterLeaderboardByCategory,
} from "@/lib/participants-csv";
import type {
  EventKey,
  EventUploadData,
  LeaderboardEntry,
  ParticipantRecord,
} from "@/lib/types";

interface AdminLeaderboardProps {
  leaderboard: LeaderboardEntry[];
  events: Partial<Record<EventKey, EventUploadData>>;
  participants: ParticipantRecord[];
  onGoToLaunch: () => void;
}

export function AdminLeaderboard({
  leaderboard,
  events,
  participants,
  onGoToLaunch,
}: AdminLeaderboardProps) {
  const [query, setQuery] = useState("");
  const [categoryTab, setCategoryTab] = useState<"all" | "ug" | "pg">("all");

  const uploadedCount = (["quiz", "coding", "debugging"] as EventKey[]).filter(
    (k) => Boolean(events[k])
  ).length;

  const teamCatMap = useMemo(
    () => buildTeamCategoryMap(participants),
    [participants]
  );

  const activeLeaderboard = useMemo(() => {
    if (categoryTab === "all") return leaderboard;
    return filterLeaderboardByCategory(leaderboard, participants, categoryTab);
  }, [leaderboard, participants, categoryTab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeLeaderboard;
    return activeLeaderboard.filter((row) =>
      row.teamId.toLowerCase().includes(q)
    );
  }, [activeLeaderboard, query]);

  function exportCsv() {
    if (activeLeaderboard.length === 0) return;
    const headers = [
      "Rank",
      "Team ID",
      "Category",
      "Quiz (/10)",
      "Coding (/10)",
      "Debugging (/10)",
      "Total (/30)",
      "Final Score (/10)",
    ];
    const rows = activeLeaderboard.map((r) => [
      r.rank,
      r.teamId,
      (teamCatMap.get(r.teamId.toUpperCase()) ?? "ug").toUpperCase(),
      r.quiz.toFixed(2),
      r.coding.toFixed(2),
      r.debugging.toFixed(2),
      r.totalOutOf30.toFixed(2),
      r.finalScoreOutOf10.toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "codathon-2k26-leaderboard.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="ww-category-badge">
            Grand Standings • {uploadedCount}/3 Events Analyzed
          </span>
          <h2 className="mt-2 font-cinzel text-2xl font-bold tracking-wide ww-gold-title">
            Codathon 2K26 Leaderboard
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            All teams ranked top-to-bottom by{" "}
            <strong className="text-ww-gold-light">Final Score (/10)</strong>{" "}
            computed from Total (/30) across Quiz, Coding, and Debugging.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={leaderboard.length === 0}
            onClick={exportCsv}
            className="btn-ww-secondary !px-4 !py-2.5 !text-xs"
          >
            <Download className="h-4 w-4 text-ww-gold" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={leaderboard.length === 0}
            onClick={onGoToLaunch}
            className="btn-ww-primary !px-5 !py-2.5 !text-xs"
          >
            <Trophy className="h-4 w-4" />
            Proceed to Launch
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="ww-card-static px-4 py-3.5">
          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Total Teams
          </p>
          <p className="mt-1 font-mono text-2xl font-black text-white">
            {leaderboard.length}
          </p>
        </div>
        <div className="ww-card-static px-4 py-3.5">
          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Events Analyzed
          </p>
          <p className="mt-1 font-mono text-2xl font-black text-ww-gold-bright">
            {uploadedCount} / 3
          </p>
        </div>
        <div className="ww-card-static px-4 py-3.5">
          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Current Leader
          </p>
          <p className="mt-1 truncate font-mono text-lg font-black text-[#ffd700]">
            {leaderboard[0]?.teamId ?? "—"}
          </p>
        </div>
        <div className="ww-card-static px-4 py-3.5">
          <p className="font-cinzel text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Top Final Score
          </p>
          <p className="mt-1 font-mono text-2xl font-black text-emerald-300">
            {leaderboard[0] ? `${leaderboard[0].finalScoreOutOf10.toFixed(2)}/10` : "—"}
          </p>
        </div>
      </div>

      {/* Event Status Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {(["quiz", "coding", "debugging"] as EventKey[]).map((key) => {
          const data = events[key];
          return (
            <div
              key={key}
              className="ww-card-static flex items-center justify-between px-4 py-3"
            >
              <div>
                <p className="font-cinzel text-xs font-bold uppercase tracking-wider text-ww-gold">
                  {key} (/10)
                </p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {data ? `${data.teams.length} teams • ${data.fileName}` : "Pending PDF upload"}
                </p>
              </div>
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  data
                    ? "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]"
                    : "bg-amber-500/50"
                }`}
              />
            </div>
          );
        })}
      </div>

      {leaderboard.length === 0 ? (
        <div className="ww-card-static p-12 text-center">
          <Award className="mx-auto h-10 w-10 text-ww-gold/60" />
          <h3 className="mt-4 font-cinzel text-lg font-bold text-ww-gold-light">
            No Teams in Leaderboard Yet
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            Upload the Quiz, Coding, and Debugging PDFs in the left menus to
            generate the unified leaderboard.
          </p>
        </div>
      ) : (
        <div className="ww-card-static overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ww-gold-border/50 bg-ww-surface/80 px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-cinzel text-xs font-bold uppercase tracking-wider text-ww-gold-light">
                Showing {filtered.length} of {activeLeaderboard.length} Teams
              </span>
              <div className="ml-2 flex gap-1 rounded border border-ww-gold-border/30 bg-ww-void/70 p-0.5">
                {(["all", "ug", "pg"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCategoryTab(tab)}
                    className={`rounded px-2.5 py-1 font-cinzel text-[10px] font-bold uppercase tracking-wider transition ${
                      categoryTab === tab
                        ? "bg-ww-gold/25 text-[#ffd700]"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {tab === "all" ? "All" : tab.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search COD26-T01..."
                className="ww-input py-1.5 pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ww-gold-border/50 bg-ww-void/80 font-cinzel text-[11px] uppercase tracking-widest text-ww-gold">
                  <th className="px-4 py-3.5">Rank</th>
                  <th className="px-4 py-3.5">Team ID</th>
                  <th className="px-4 py-3.5 text-right">Quiz (/10)</th>
                  <th className="px-4 py-3.5 text-right">Coding (/10)</th>
                  <th className="px-4 py-3.5 text-right">Debugging (/10)</th>
                  <th className="px-4 py-3.5 text-right">Total (/30)</th>
                  <th className="px-4 py-3.5 text-right text-ww-gold-bright">
                    Final Score (/10)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ww-gold-border/20">
                {filtered.map((row) => {
                  const isTop3 = row.rank <= 3;
                  return (
                    <tr
                      key={row.teamId}
                      className={`transition-colors hover:bg-ww-elevated/70 ${
                        isTop3 ? "bg-ww-gold/[0.06]" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-cinzel text-xs font-bold ${
                            row.rank === 1
                              ? "border border-yellow-300 bg-gradient-to-br from-yellow-300 to-amber-600 text-black shadow-[0_0_15px_rgba(231,202,122,0.5)]"
                              : row.rank === 2
                              ? "border border-slate-200 bg-gradient-to-br from-slate-100 to-slate-400 text-black"
                              : row.rank === 3
                              ? "border border-amber-500 bg-gradient-to-br from-amber-500 to-amber-800 text-white"
                              : "border border-ww-gold-border/40 bg-ww-surface text-slate-300"
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-ww-gold-bright">
                        <span>{row.teamId}</span>
                        <span
                          className={`ml-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            (teamCatMap.get(row.teamId.toUpperCase()) ?? "ug") ===
                            "pg"
                              ? "bg-purple-950/60 text-purple-300"
                              : "bg-sky-950/60 text-sky-300"
                          }`}
                        >
                          {teamCatMap.get(row.teamId.toUpperCase()) ?? "ug"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                        {row.quiz.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                        {row.coding.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-300">
                        {row.debugging.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-100">
                        {row.totalOutOf30.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-base font-extrabold text-ww-gold-light">
                        {row.finalScoreOutOf10.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
