"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Crown,
  ExternalLink,
  Loader2,
  Rocket,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { filterLeaderboardByCategory } from "@/lib/participants-csv";
import type {
  CategoryKey,
  CodathonState,
  EventKey,
  LeaderboardEntry,
  ParticipantRecord,
} from "@/lib/types";

interface AdminLaunchPanelProps {
  state: CodathonState;
  participants: ParticipantRecord[];
  onLaunch: () => Promise<void>;
  onUnlaunch: () => Promise<void>;
  onLaunchCategory: (
    category: CategoryKey,
    categoryLeaderboard: LeaderboardEntry[]
  ) => Promise<void>;
  onUnlaunchCategory: (category: CategoryKey) => Promise<void>;
}

export function AdminLaunchPanel({
  state,
  participants,
  onLaunch,
  onUnlaunch,
  onLaunchCategory,
  onUnlaunchCategory,
}: AdminLaunchPanelProps) {
  const [isWorking, setIsWorking] = useState(false);

  const ugLeaderboard = useMemo(
    () => filterLeaderboardByCategory(state.leaderboard, participants, "ug"),
    [state.leaderboard, participants]
  );
  const pgLeaderboard = useMemo(
    () => filterLeaderboardByCategory(state.leaderboard, participants, "pg"),
    [state.leaderboard, participants]
  );

  const top3 = state.leaderboard.slice(0, 3);
  const allThreeUploaded = (["quiz", "coding", "debugging"] as EventKey[]).every(
    (k) => Boolean(state.events[k])
  );
  const canLaunch = top3.length > 0;

  async function handleLaunch() {
    setIsWorking(true);
    try {
      await onLaunch();
    } finally {
      setIsWorking(false);
    }
  }

  async function handleUnlaunch() {
    setIsWorking(true);
    try {
      await onUnlaunch();
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="ww-category-badge">Grand Finale • Ceremonial Reveal</span>
          <h2 className="mt-2 font-cinzel text-2xl font-bold tracking-wide ww-gold-title">
            Launch Top 3 Winners
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Verify the Top 3 champions from the leaderboard and click{" "}
            <strong className="text-ww-gold-light">Launch Winner</strong> to
            activate the live 1-to-3 reveal on the Landing Page.
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          className="btn-ww-secondary !px-4 !py-2.5 !text-xs"
        >
          <ExternalLink className="h-4 w-4 text-ww-gold" />
          Open Landing Page
        </Link>
      </div>

      {/* Checklist */}
      <div className="ww-card-static p-5">
        <h3 className="font-cinzel text-xs font-bold uppercase tracking-widest text-ww-gold">
          Pre-Launch Verification
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          {(["quiz", "coding", "debugging"] as EventKey[]).map((key) => {
            const done = Boolean(state.events[key]);
            return (
              <div
                key={key}
                className={`flex items-center gap-2.5 rounded border px-3.5 py-2.5 text-xs ${
                  done
                    ? "border-emerald-500/35 bg-emerald-950/30 text-emerald-200"
                    : "border-amber-500/30 bg-amber-950/20 text-amber-200"
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    done ? "text-emerald-400" : "text-amber-400/60"
                  }`}
                />
                <span className="font-cinzel font-bold uppercase tracking-wider">
                  {key} PDF
                </span>
              </div>
            );
          })}
          <div
            className={`flex items-center gap-2.5 rounded border px-3.5 py-2.5 text-xs ${
              canLaunch
                ? "border-emerald-500/35 bg-emerald-950/30 text-emerald-200"
                : "border-slate-700 bg-ww-surface text-slate-400"
            }`}
          >
            <Trophy className="h-4 w-4 shrink-0 text-ww-gold-bright" />
            <span className="font-cinzel font-bold uppercase tracking-wider">
              {top3.length}/3 Podium Ready
            </span>
          </div>
        </div>
        {!allThreeUploaded && canLaunch && (
          <p className="mt-3 text-xs text-amber-300/90">
            Note: Not all 3 event PDFs are uploaded yet, but you can still launch
            with the currently analyzed events.
          </p>
        )}
      </div>

      {/* Top 3 Preview */}
      {top3.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {top3.map((team) => (
            <div
              key={team.teamId}
              className={`ww-card p-5 ${
                team.rank === 1
                  ? "border-ww-gold-bright/70 shadow-[0_0_30px_rgba(231,202,122,0.2)]"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="ww-category-badge">
                  {team.rank === 1
                    ? "1st Place • Champion"
                    : team.rank === 2
                    ? "2nd Place • Runner-Up"
                    : "3rd Place • Laureate"}
                </span>
                {team.rank === 1 && (
                  <Crown className="h-5 w-5 text-ww-gold-bright" />
                )}
              </div>
              <h4 className="mt-3 font-mono text-xl font-extrabold text-white">
                {team.teamId}
              </h4>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-ww-gold-border/30 pt-3 text-center text-xs">
                <div>
                  <p className="text-slate-400">Quiz</p>
                  <p className="font-mono font-bold text-slate-200">
                    {team.quiz.toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Coding</p>
                  <p className="font-mono font-bold text-slate-200">
                    {team.coding.toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Debug</p>
                  <p className="font-mono font-bold text-slate-200">
                    {team.debugging.toFixed(1)}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between rounded bg-ww-void/70 px-3 py-2 text-xs">
                <span className="text-slate-400">
                  Total: <strong className="text-slate-200">{team.totalOutOf30.toFixed(2)}/30</strong>
                </span>
                <span className="font-mono font-extrabold text-ww-gold-bright">
                  {team.finalScoreOutOf10.toFixed(2)} / 10
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="ww-card-static p-10 text-center text-sm text-slate-400">
          Upload event PDFs first so the Top 3 podium can be computed.
        </div>
      )}

      {/* Launch Action Box */}
      <div className="ww-card-static flex flex-col items-center justify-between gap-5 p-6 sm:flex-row">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-ww-gold-bright" />
            <h3 className="font-cinzel text-lg font-bold text-ww-gold-light">
              {state.isLaunched
                ? "Winners Are Live on the Landing Page!"
                : "Ready to Unveil the Champions"}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {state.isLaunched && state.launchedAt
              ? `Launched at ${new Date(state.launchedAt).toLocaleString()}. The landing page is ready for the 1-to-3 button reveal.`
              : "Clicking Launch Winner publishes the Top 3 to Firebase and unlocks the landing page reveal stage."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {state.isLaunched && (
            <button
              type="button"
              disabled={isWorking}
              onClick={() => void handleUnlaunch()}
              className="btn-ww-secondary !px-4 !py-3 !text-xs"
            >
              <RotateCcw className="h-4 w-4" />
              Reset / Unlaunch
            </button>
          )}
          <button
            type="button"
            disabled={!canLaunch || isWorking}
            onClick={() => void handleLaunch()}
            className="btn-ww-primary"
          >
            {isWorking ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Rocket className="h-4 w-4" />
            )}
            {state.isLaunched ? "Re-Launch Winner" : "Launch Winner"}
          </button>
        </div>
      </div>

      {/* Split UG & PG Launch Controls */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {(
          [
            {
              cat: "ug" as CategoryKey,
              title: "UG Launch (24U / 25U)",
              list: ugLeaderboard,
              launched: Boolean(state.ugLaunched),
              revealed: state.ugRevealedCount ?? 0,
            },
            {
              cat: "pg" as CategoryKey,
              title: "PG Launch (26P)",
              list: pgLeaderboard,
              launched: Boolean(state.pgLaunched),
              revealed: state.pgRevealedCount ?? 0,
            },
          ] as const
        ).map((item) => {
          const catTop3 = item.list.slice(0, 3);
          return (
            <div key={item.cat} className="ww-card-static space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ww-gold-border/25 pb-3">
                <div>
                  <span className="ww-category-badge">
                    {item.cat.toUpperCase()} Category
                  </span>
                  <h3 className="mt-1.5 font-cinzel text-base font-bold text-[#ffd700]">
                    {item.title}
                  </h3>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/${item.cat}/button`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded border border-ww-gold-border/40 bg-ww-gold/10 px-2.5 py-1 font-cinzel text-[10px] font-bold uppercase tracking-wider text-[#ffd700] hover:bg-ww-gold/20"
                  >
                    /{item.cat}/button
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link
                    href={`/${item.cat}/winners`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded border border-white/15 bg-white/[0.03] px-2.5 py-1 font-cinzel text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:border-ww-gold-border/50"
                  >
                    /{item.cat}/winners
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {catTop3.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No {item.cat.toUpperCase()} teams matched yet. Upload
                  Participants CSV and event PDFs.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {catTop3.map((t) => (
                    <div
                      key={t.teamId}
                      className="rounded border border-ww-gold-border/25 bg-ww-void/70 p-2.5 text-center"
                    >
                      <p className="font-cinzel text-[10px] font-bold uppercase text-slate-400">
                        #{t.rank}
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-white">
                        {t.teamId}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] font-bold text-[#ffd700]">
                        {t.finalScoreOutOf10.toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="font-mono text-[11px] text-slate-400">
                  {item.launched
                    ? `Live • Revealed ${item.revealed}/3`
                    : "Standby"}
                </span>
                <div className="flex gap-2">
                  {item.launched && (
                    <button
                      type="button"
                      disabled={isWorking}
                      onClick={() => void onUnlaunchCategory(item.cat)}
                      className="btn-ww-secondary !px-3 !py-2 !text-[11px]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={catTop3.length === 0 || isWorking}
                    onClick={() =>
                      void onLaunchCategory(item.cat, item.list)
                    }
                    className="btn-ww-primary !px-4 !py-2 !text-xs disabled:opacity-40"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    {item.launched
                      ? `Re-Launch ${item.cat.toUpperCase()}`
                      : `Launch ${item.cat.toUpperCase()}`}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
