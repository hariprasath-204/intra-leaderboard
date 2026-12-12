"use client";

import React, { useState } from "react";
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
import { isValidTeamName } from "@/lib/pdf-parser";
import type { CodathonState, EventKey } from "@/lib/types";

interface AdminLaunchPanelProps {
  state: CodathonState;
  onLaunch: () => Promise<void>;
  onUnlaunch: () => Promise<void>;
}

export function AdminLaunchPanel({
  state,
  onLaunch,
  onUnlaunch,
}: AdminLaunchPanelProps) {
  const [isWorking, setIsWorking] = useState(false);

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
              <p className="mt-3 font-mono text-sm font-bold text-ww-gold">
                {team.teamId}
              </p>
              <h4 className="mt-1 font-cinzel text-xl font-extrabold text-white">
                {isValidTeamName(team.teamName, team.teamId)
                  ? team.teamName
                  : team.teamId}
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
    </div>
  );
}
