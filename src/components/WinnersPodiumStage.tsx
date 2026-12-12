"use client";

import React, { useEffect, useRef, useState } from "react";
import { Crown, Medal, Trophy } from "lucide-react";
import { BinaryBackground } from "./BinaryBackground";
import { CircuitBackground } from "./CircuitBackground";
import { MagicalBackdrop } from "./MagicalBackdrop";
import { NeonOrbit } from "./NeonOrbit";
import { isValidTeamName } from "@/lib/pdf-parser";
import type { CodathonState, LeaderboardEntry } from "@/lib/types";

interface WinnersPodiumStageProps {
  state: CodathonState;
  isLoading: boolean;
}

function getRankConfig(rank: number) {
  if (rank === 1) {
    return {
      label: "1ST PLACE",
      sublabel: "GRAND CHAMPION",
      accent: "#ffd700",
      accentSoft: "rgba(255, 215, 0, 0.25)",
      pedestalHeight: "py-8 sm:py-10",
      stageOffset: "md:-mt-8",
      borderClass: "border-[#ffd700]/80 shadow-[0_0_55px_rgba(255,215,0,0.28)]",
      scrollFill: "#fff4b0",
      scrollStroke: "#8b6914",
      icon: <Crown className="h-9 w-9 text-[#ffd700] drop-shadow-[0_0_14px_rgba(255,215,0,0.9)]" />,
    };
  }
  if (rank === 2) {
    return {
      label: "2ND PLACE",
      sublabel: "SILVER LAUREATE",
      accent: "#e2e8f0",
      accentSoft: "rgba(226, 232, 240, 0.2)",
      pedestalHeight: "py-7 sm:py-8",
      stageOffset: "md:mt-4",
      borderClass: "border-slate-300/60 shadow-[0_0_38px_rgba(226,232,240,0.16)]",
      scrollFill: "#f1f5f9",
      scrollStroke: "#64748b",
      icon: <Trophy className="h-8 w-8 text-slate-200 drop-shadow-[0_0_12px_rgba(226,232,240,0.75)]" />,
    };
  }
  return {
    label: "3RD PLACE",
    sublabel: "BRONZE LAUREATE",
    accent: "#d97706",
    accentSoft: "rgba(217, 119, 6, 0.2)",
    pedestalHeight: "py-7 sm:py-8",
    stageOffset: "md:mt-8",
    borderClass: "border-amber-500/60 shadow-[0_0_35px_rgba(217,119,6,0.18)]",
    scrollFill: "#fde68a",
    scrollStroke: "#92400e",
    icon: <Medal className="h-8 w-8 text-amber-400 drop-shadow-[0_0_12px_rgba(245,158,11,0.7)]" />,
  };
}

function PodiumSlot({ winner }: { winner?: LeaderboardEntry }) {
  if (!winner) {
    return <div className="hidden md:block" aria-hidden="true" />;
  }

  const cfg = getRankConfig(winner.rank);
  const hasCustomName = isValidTeamName(winner.teamName, winner.teamId);

  return (
    <div
      className={`animate-modal-pop flex flex-col items-center ${cfg.stageOffset}`}
    >
      {/* Stage Pedestal Card */}
      <article
        className={`ww-card relative w-full overflow-hidden px-6 sm:px-7 text-center ${cfg.pedestalHeight} ${cfg.borderClass}`}
      >
        <div className="flex items-center justify-center gap-3">
          {cfg.icon}
          <div className="text-left">
            <p
              className="font-cinzel text-sm font-black tracking-[0.2em] sm:text-base"
              style={{ color: cfg.accent }}
            >
              {cfg.label}
            </p>
            <p className="font-cinzel text-[11px] font-bold tracking-[0.16em] text-slate-400 sm:text-xs">
              {cfg.sublabel}
            </p>
          </div>
        </div>

        <h2 className="mt-5 font-mono text-2xl font-black tracking-wide text-white sm:text-3xl md:text-4xl">
          {winner.teamId}
        </h2>
        {hasCustomName && (
          <p className="mt-1 font-cinzel text-base font-bold text-[#fae8b4] sm:text-lg">
            {winner.teamName}
          </p>
        )}

        <div className="mt-5 rounded border border-ww-gold-border/45 bg-ww-void/85 px-5 py-4">
          <p className="font-cinzel text-xs font-bold uppercase tracking-[0.22em] text-ww-gold">
            Final Score
          </p>
          <p className="mt-1 font-mono text-4xl font-black text-[#ffd700] sm:text-5xl">
            {winner.finalScoreOutOf10.toFixed(2)}
            <span className="ml-1.5 text-base font-semibold text-slate-400 sm:text-lg">
              / 10
            </span>
          </p>
          <p className="mt-1 font-mono text-xs text-slate-400 sm:text-sm">
            Total: {winner.totalOutOf30.toFixed(2)} / 30
          </p>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-ww-gold-border/30 pt-4 text-center">
          <div>
            <p className="font-cinzel text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">
              Quiz
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-100 sm:text-base">
              {winner.quiz.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="font-cinzel text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">
              Coding
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-100 sm:text-base">
              {winner.coding.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="font-cinzel text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:text-xs">
              Debug
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-100 sm:text-base">
              {winner.debugging.toFixed(2)}
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}

export function WinnersPodiumStage({
  state,
  isLoading,
}: WinnersPodiumStageProps) {
  const [burstKey, setBurstKey] = useState(0);
  const prevRevealedRef = useRef<number>(state.revealedCount ?? 0);

  const top3 = state.top3.slice(0, 3);
  const isReady = state.isLaunched && top3.length > 0;
  const revealedCount = isReady
    ? Math.min(top3.length, Math.max(0, state.revealedCount ?? 0))
    : 0;

  useEffect(() => {
    if (revealedCount > prevRevealedRef.current) {
      setBurstKey((k) => k + 1);
    }
    prevRevealedRef.current = revealedCount;
  }, [revealedCount]);

  const first = revealedCount >= 1 ? top3[0] : undefined;
  const second = revealedCount >= 2 ? top3[1] : undefined;
  const third = revealedCount >= 3 ? top3[2] : undefined;

  return (
    <section className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[var(--ww-bg-void)]">
      <MagicalBackdrop burstKey={burstKey} />
      <CircuitBackground />
      <BinaryBackground />
      <NeonOrbit />

      <header className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-6 text-center sm:pt-8">
        <h1 className="font-orbitron text-xl font-black uppercase tracking-[0.14em] text-[#ffd700] drop-shadow-[0_0_22px_rgba(255,215,0,0.48)] sm:text-4xl sm:tracking-[0.22em] md:text-5xl">
          CODATHON 2K26 WINNER
        </h1>
      </header>

      {/* Podium Stage: Left = 3rd, Center = 1st, Right = 2nd */}
      <main className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 py-6 sm:py-8">
        {isLoading ? (
          <div className="ww-card-static px-6 py-4 font-cinzel text-xs uppercase tracking-widest text-[#ffd700] sm:px-8 sm:py-5 sm:text-sm">
            Preparing Champions Stage...
          </div>
        ) : revealedCount === 0 ? (
          <div className="ww-card-static px-6 py-5 text-center sm:px-8 sm:py-6">
            <p className="font-cinzel text-xs font-bold uppercase tracking-[0.16em] text-[#ffd700] sm:text-sm sm:tracking-[0.2em]">
              Stage Ready — Tap Reveal on /button
            </p>
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 items-end gap-5 md:grid-cols-3 md:gap-6">
            {/* LEFT SIDE: 3rd Place */}
            <div className="order-3 mx-auto w-full max-w-md md:order-1 md:max-w-none">
              <PodiumSlot winner={third} />
            </div>

            {/* CENTER: 1st Place */}
            <div className="order-1 mx-auto w-full max-w-md md:order-2 md:max-w-none">
              <PodiumSlot winner={first} />
            </div>

            {/* RIGHT SIDE: 2nd Place */}
            <div className="order-2 mx-auto w-full max-w-md md:order-3 md:max-w-none">
              <PodiumSlot winner={second} />
            </div>
          </div>
        )}
      </main>
    </section>
  );
}
