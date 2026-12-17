"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RotateCcw, Wand2 } from "lucide-react";
import { EventHero } from "@/components/EventHero";
import {
  createEmptyState,
  loadCodathonState,
  resetCategoryRevealState,
  revealNextCategoryWinnerState,
  subscribeCodathonState,
} from "@/lib/store";
import type { CategoryKey, CodathonState } from "@/lib/types";

export function CategoryButtonRemote({ category }: { category: CategoryKey }) {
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

  const top3 = (
    category === "ug" ? state.ugTop3 ?? [] : state.pgTop3 ?? []
  ).slice(0, 3);
  const isLaunched =
    category === "ug" ? Boolean(state.ugLaunched) : Boolean(state.pgLaunched);
  const rawRevealed =
    category === "ug"
      ? state.ugRevealedCount ?? 0
      : state.pgRevealedCount ?? 0;

  const isReadyToReveal = isLaunched && top3.length > 0;
  const revealedCount = isReadyToReveal
    ? Math.min(top3.length, Math.max(0, rawRevealed))
    : 0;
  const allRevealed = isReadyToReveal && revealedCount >= top3.length;

  async function handleRevealClick() {
    if (!isReadyToReveal || allRevealed || isUpdating) return;
    setIsUpdating(true);
    try {
      const next = await revealNextCategoryWinnerState(state, category);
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
      const next = await resetCategoryRevealState(state, category);
      setState(next);
    } finally {
      setIsUpdating(false);
    }
  }

  const nextStep = revealedCount + 1;
  const label = category.toUpperCase();
  const buttonText =
    nextStep === 1
      ? `Reveal ${label} 3rd Prize`
      : nextStep === 2
      ? `Reveal ${label} 2nd Prize`
      : `Reveal ${label} 1st Prize`;

  return (
    <EventHero
      burstKey={burstKey}
      headerSlot={
        <div className="flex justify-center">
          <span className="ww-category-badge">
            {label} Category Launch
          </span>
        </div>
      }
    >
      <div className="mt-8 w-full max-w-sm px-2 sm:mt-10 sm:max-w-md">
        {!isLoaded ? (
          <div className="ww-card-static w-full px-5 py-5 font-cinzel text-xs uppercase tracking-widest text-ww-gold-light">
            Connecting to {label} Stage...
          </div>
        ) : !isReadyToReveal ? (
          <div className="ww-card-static w-full px-5 py-6">
            <p className="font-cinzel text-sm font-bold text-ww-gold-light">
              {label} Standby — Awaiting Launch
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Click <strong>Launch {label}</strong> in{" "}
              <Link href="/admin" className="text-ww-gold-bright underline">
                /admin
              </Link>{" "}
              to unlock the {label} reveal button.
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
            Reset {label} Reveal
          </button>
        )}
      </div>
    </EventHero>
  );
}
