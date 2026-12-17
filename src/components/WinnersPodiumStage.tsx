"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Crown, Medal, Trophy } from "lucide-react";
import { BinaryBackground } from "./BinaryBackground";
import { CircuitBackground } from "./CircuitBackground";
import { MagicalBackdrop } from "./MagicalBackdrop";
import { NeonOrbit } from "./NeonOrbit";
import { loadParticipants } from "@/lib/feedback-store";
import type {
  CategoryKey,
  CodathonState,
  LeaderboardEntry,
  ParticipantRecord,
} from "@/lib/types";

interface WinnersPodiumStageProps {
  state: CodathonState;
  isLoading: boolean;
  category?: CategoryKey;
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

function PodiumSlot({
  winner,
  memberRolls = [],
}: {
  winner?: LeaderboardEntry;
  memberRolls?: string[];
}) {
  if (!winner) {
    return <div className="hidden md:block" aria-hidden="true" />;
  }

  const cfg = getRankConfig(winner.rank);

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

        {memberRolls.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
            {memberRolls.map((roll) => (
              <span
                key={roll}
                className="rounded-full border border-ww-gold-border/50 bg-ww-void/80 px-3 py-0.5 font-mono text-xs font-bold tracking-wider text-[#fae8b4] sm:text-sm"
              >
                {roll}
              </span>
            ))}
          </div>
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
  category,
}: WinnersPodiumStageProps) {
  const [burstKey, setBurstKey] = useState(0);
  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const rawRevealed =
    category === "ug"
      ? state.ugRevealedCount ?? 0
      : category === "pg"
      ? state.pgRevealedCount ?? 0
      : state.revealedCount ?? 0;
  const prevRevealedRef = useRef<number>(rawRevealed);

  useEffect(() => {
    let mounted = true;
    void loadParticipants().then((list) => {
      if (mounted) setParticipants(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const teamRollsMap = useMemo(() => {
    const map = new Map<string, string[]>();
    const sorted = [...participants].sort(
      (a, b) => a.memberSlot - b.memberSlot
    );
    for (const p of sorted) {
      const key = p.teamId.trim().toUpperCase();
      if (!key || !p.rollNo) continue;
      const existing = map.get(key) ?? [];
      if (!existing.includes(p.rollNo)) {
        existing.push(p.rollNo);
      }
      map.set(key, existing);
    }
    return map;
  }, [participants]);

  const top3 = (
    category === "ug"
      ? state.ugTop3 ?? []
      : category === "pg"
      ? state.pgTop3 ?? []
      : state.top3
  ).slice(0, 3);
  const isLaunched =
    category === "ug"
      ? Boolean(state.ugLaunched)
      : category === "pg"
      ? Boolean(state.pgLaunched)
      : state.isLaunched;
  const isReady = isLaunched && top3.length > 0;
  const revealedCount = isReady
    ? Math.min(top3.length, Math.max(0, rawRevealed))
    : 0;

  useEffect(() => {
    if (revealedCount > prevRevealedRef.current) {
      setBurstKey((k) => k + 1);
    }
    prevRevealedRef.current = revealedCount;
  }, [revealedCount]);

  const third = revealedCount >= 1 ? top3[2] : undefined;
  const second = revealedCount >= 2 ? top3[1] : undefined;
  const first = revealedCount >= 3 ? top3[0] : undefined;

  return (
    <section className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[var(--ww-bg-void)]">
      <MagicalBackdrop burstKey={burstKey} />
      <CircuitBackground />
      <BinaryBackground />
      <NeonOrbit />

      <header className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-6 text-center sm:pt-8">
        <h1 className="font-orbitron text-xl font-black uppercase tracking-[0.14em] text-[#ffd700] drop-shadow-[0_0_22px_rgba(255,215,0,0.48)] sm:text-4xl sm:tracking-[0.22em] md:text-5xl">
          {category
            ? `CODATHON 2K26 ${category.toUpperCase()} WINNER`
            : "CODATHON 2K26 WINNER"}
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
              {category
                ? `Stage Ready — Tap Reveal on /${category}/button`
                : "Stage Ready — Tap Reveal on /button"}
            </p>
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 items-end gap-5 md:grid-cols-3 md:gap-6">
            {/* LEFT SIDE: 3rd Place */}
            <div className="order-3 mx-auto w-full max-w-md md:order-1 md:max-w-none">
              <PodiumSlot
                winner={third}
                memberRolls={
                  third
                    ? teamRollsMap.get(third.teamId.toUpperCase()) ?? []
                    : []
                }
              />
            </div>

            {/* CENTER: 1st Place */}
            <div className="order-1 mx-auto w-full max-w-md md:order-2 md:max-w-none">
              <PodiumSlot
                winner={first}
                memberRolls={
                  first
                    ? teamRollsMap.get(first.teamId.toUpperCase()) ?? []
                    : []
                }
              />
            </div>

            {/* RIGHT SIDE: 2nd Place */}
            <div className="order-2 mx-auto w-full max-w-md md:order-3 md:max-w-none">
              <PodiumSlot
                winner={second}
                memberRolls={
                  second
                    ? teamRollsMap.get(second.teamId.toUpperCase()) ?? []
                    : []
                }
              />
            </div>
          </div>
        )}
      </main>
    </section>
  );
}
