"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { EventHero } from "./EventHero";
import type { CodathonState } from "@/lib/types";

interface WinnerRevealStageProps {
  state: CodathonState;
  isLoading: boolean;
}

export function WinnerRevealStage({
  state,
  isLoading,
}: WinnerRevealStageProps) {
  const router = useRouter();
  const top3 = state.top3.slice(0, 3);
  const isReady = state.isLaunched && top3.length > 0;
  const revealedCount = isReady
    ? Math.min(top3.length, Math.max(0, state.revealedCount ?? 0))
    : 0;

  useEffect(() => {
    if (!isLoading && isReady && revealedCount > 0) {
      router.push("/winners");
    }
  }, [isLoading, isReady, revealedCount, router]);

  const institutionPanel = (
    <div className="ww-card-static animate-fadeInOverlay rounded-md px-3 py-2.5 text-center shadow-[0_8px_30px_rgba(0,0,0,0.6)] sm:px-5 sm:py-3">
      <p className="font-cinzel text-xs font-extrabold uppercase tracking-[0.1em] text-[var(--ww-gold-light)] sm:text-base sm:tracking-[0.18em] md:text-lg drop-shadow-[0_2px_10px_rgba(197,160,89,0.35)]">
        Ayya Nadar Janaki Ammal College, Sivakasi
      </p>
      <p className="mt-1 font-cinzel text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-300 sm:text-xs sm:tracking-[0.16em] md:text-sm">
        Department of Computer Application (UG &amp; PG)
      </p>
    </div>
  );

  return <EventHero burstKey={0} headerSlot={institutionPanel} />;
}
