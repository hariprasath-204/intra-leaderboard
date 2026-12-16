"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Database,
  ExternalLink,
  Loader2,
  RotateCcw,
  Wand2,
} from "lucide-react";
import { MagicalBackdrop } from "@/components/MagicalBackdrop";
import {
  createEmptyState,
  isFirebaseConfigured,
  loadCodathonState,
  resetRevealState,
  revealNextWinnerState,
  subscribeCodathonState,
} from "@/lib/store";
import type { CodathonState, EventKey } from "@/lib/types";

export default function ButtonRemotePage() {
  const [state, setState] = useState<CodathonState>(createEmptyState);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    void loadCodathonState().then((loaded) => {
      if (mounted) {
        setState(loaded);
        setIsLoaded(true);
      }
    });
    const unsub = subscribeCodathonState((updated) => {
      if (mounted) {
        setState(updated);
        setIsLoaded(true);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const top3 = state.top3.slice(0, 3);
  const uploadedCount = (["quiz", "coding", "debugging"] as EventKey[]).filter(
    (k) => Boolean(state.events[k])
  ).length;
  const isReadyToReveal = state.isLaunched && top3.length > 0;
  const revealedCount = isReadyToReveal
    ? Math.min(top3.length, Math.max(0, state.revealedCount ?? 0))
    : 0;
  const allRevealed = isReadyToReveal && revealedCount >= top3.length;

  async function handleRevealClick() {
    if (!isReadyToReveal || allRevealed || isUpdating) return;
    setIsUpdating(true);
    try {
      const next = await revealNextWinnerState(state);
      setState(next);
      setBurstKey((k) => k + 1);
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleReset() {
    if (isUpdating) return;
    setIsUpdating(true);
    try {
      const next = await resetRevealState(state);
      setState(next);
    } finally {
      setIsUpdating(false);
    }
  }

  const nextStep = revealedCount + 1;
  const buttonText =
    nextStep === 1
      ? "Reveal 1st Prize"
      : nextStep === 2
      ? "Reveal 2nd Prize"
      : "Reveal 3rd Prize";

  return (
    <div className="relative flex min-h-dvh flex-col justify-between overflow-hidden bg-ww-void px-4 py-6 text-[#e6e8ed]">
      <MagicalBackdrop burstKey={burstKey} />

      {/* Top Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-md items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="ww-category-badge">Stage Remote</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-ww-gold-border/35 bg-ww-surface/80 px-2.5 py-1 font-cinzel text-[10px] font-bold uppercase tracking-wider text-slate-300">
            <Database
              className={`h-3 w-3 ${
                isFirebaseConfigured ? "text-emerald-400" : "text-[#ffd700]"
              }`}
            />
            {isFirebaseConfigured ? "Firebase" : "Local"}
          </span>
        </div>
        <Link
          href="/winners"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full border border-ww-gold-border/50 bg-ww-surface/80 px-3 py-1.5 font-cinzel text-[11px] font-bold uppercase tracking-wider text-slate-200 backdrop-blur transition hover:border-ww-gold-bright hover:text-ww-gold-light"
        >
          <ExternalLink className="h-3.5 w-3.5 text-ww-gold" />
          Open /winners
        </Link>
      </header>

      {/* Center Remote Control */}
      <main className="relative z-20 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center py-6 text-center">
        <div className="animate-hero-title mb-6 flex flex-col items-center">
          <div className="flex items-baseline justify-center gap-2.5 uppercase">
            <span className="font-orbitron codathon-logo-gold text-xl font-extrabold tracking-[0.22em] sm:text-2xl">
              ONE DAY
            </span>
            <span className="font-rajdhani codathon-logo-gold text-2xl font-bold tracking-[0.24em] sm:text-3xl">
              INTRA
            </span>
          </div>
          <p className="mt-1 font-cinzel-decorative text-lg font-black tracking-[0.28em] ww-silver-title sm:text-xl">
            CODATHON 2K26
          </p>
          <div className="mt-2.5 flex items-center justify-center gap-2.5">
            <span className="h-[1px] w-12 bg-gradient-to-r from-transparent via-[#c5a059] to-[#ffd700]" />
            <span className="font-cinzel text-xs text-[#ffd700] drop-shadow-[0_0_10px_rgba(255,215,0,0.9)]">
              ✦
            </span>
            <span className="h-[1px] w-12 bg-gradient-to-l from-transparent via-[#c5a059] to-[#ffd700]" />
          </div>
        </div>

        {!isLoaded ? (
          <div className="ww-card-static w-full p-6 font-cinzel text-xs uppercase tracking-widest text-ww-gold-light">
            Connecting to Stage...
          </div>
        ) : !isReadyToReveal ? (
          <div className="ww-card-static w-full p-6">
            <p className="font-cinzel text-sm font-bold text-ww-gold-light">
              {uploadedCount === 3
                ? "Ready — Awaiting Launch"
                : "Standby — Awaiting PDFs & Launch"}
            </p>
            <p className="mt-2 font-mono text-xs text-emerald-400">
              PDFs Uploaded: {uploadedCount} / 3
            </p>
            <p className="mt-2 text-xs text-slate-400">
              {uploadedCount < 3
                ? "Upload the Quiz, Coding, and Debugging PDFs and click Launch Winner in "
                : "All 3 PDFs are uploaded. Click Launch Winner in "}
              <Link href="/admin" className="text-ww-gold-bright underline">
                /admin
              </Link>{" "}
              to automatically unlock the Reveal button here.
            </p>
          </div>
        ) : (
          <div className="w-full space-y-5">
            {/* Single Big Mobile Reveal Button Only */}
            {!allRevealed ? (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleRevealClick()}
                className="btn-ww-primary group relative w-full overflow-hidden !rounded-md !py-6 !text-lg shadow-[0_0_45px_rgba(231,202,122,0.48)] active:scale-[0.98]"
              >
                <span className="animate-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/30 blur-sm" />
                {isUpdating ? (
                  <Loader2 className="relative z-10 h-6 w-6 animate-spin" />
                ) : (
                  <Wand2 className="relative z-10 h-6 w-6 transition-transform group-hover:rotate-12" />
                )}
                <span className="relative z-10">{buttonText}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleReset()}
                className="btn-ww-primary w-full !rounded-md !py-5 !text-base"
              >
                <RotateCcw className="h-5 w-5" />
                Reset Reveal
              </button>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-20 text-center font-cinzel text-[10px] uppercase tracking-[0.2em] text-slate-500">
        Tap Reveal 1 → 2 → 3 to Update /winners Live
      </footer>
    </div>
  );
}
