"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RotateCcw, Wand2 } from "lucide-react";
import { EventHero } from "@/components/EventHero";
import {
  createEmptyState,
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
    <EventHero burstKey={burstKey}>
      <div className="mt-8 w-full max-w-sm px-2 sm:mt-10 sm:max-w-md">
        {!isLoaded ? (
          <div className="ww-card-static w-full px-5 py-5 font-cinzel text-xs uppercase tracking-widest text-ww-gold-light">
            Connecting to Stage...
          </div>
        ) : !isReadyToReveal ? (
          <div className="ww-card-static w-full px-5 py-6">
            <p className="font-cinzel text-sm font-bold text-ww-gold-light">
              {uploadedCount === 3
                ? "Ready — Awaiting Launch"
                : "Standby — Awaiting Launch"}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              {uploadedCount < 3
                ? `PDFs Uploaded: ${uploadedCount} / 3. Launch from `
                : "All 3 PDFs uploaded. Click Launch Winner in "}
              <Link href="/admin" className="text-ww-gold-bright underline">
                /admin
              </Link>{" "}
              to unlock the reveal button.
            </p>
          </div>
        ) : !allRevealed ? (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => void handleRevealClick()}
            className="btn-ww-primary group relative w-full overflow-hidden !rounded-md !py-5 !text-base shadow-[0_0_45px_rgba(231,202,122,0.48)] active:scale-[0.98] sm:!py-6 sm:!text-lg"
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
    </EventHero>
  );
}
