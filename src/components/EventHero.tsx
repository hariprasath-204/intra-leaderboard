"use client";

import React from "react";
import { BinaryBackground } from "./BinaryBackground";
import { CircuitBackground } from "./CircuitBackground";
import { CodathonLogo } from "./CodathonLogo";
import { EventHeading } from "./EventHeading";
import { MagicalBackdrop } from "./MagicalBackdrop";
import { NeonOrbit } from "./NeonOrbit";

interface EventHeroProps {
  burstKey?: number;
  headerSlot?: React.ReactNode;
  children?: React.ReactNode;
}

export function EventHero({
  burstKey = 0,
  headerSlot,
  children,
}: EventHeroProps) {
  return (
    <section className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[var(--ww-bg-void)]">
      {/* Layer 1: Atmospheric Background */}
      <MagicalBackdrop burstKey={burstKey} />

      {/* Layer 2: Circuit-Board & Binary-Code Layer */}
      <CircuitBackground />
      <BinaryBackground />

      {/* Layer 3: Orbital Curves & Lighting Layer */}
      <NeonOrbit />

      {/* Optional Top Institutional Panel */}
      {headerSlot && (
        <header className="relative z-20 mx-auto w-full max-w-5xl px-4 pt-4 sm:pt-5">
          {headerSlot}
        </header>
      )}

      {/* Layer 4 & 5: Independent Top Heading + Centered CODATHON 2K26 */}
      <main className="relative z-20 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-6 text-center">
        <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-[#ffd700]/40 bg-[var(--ww-bg-surface)]/80 px-5 py-1.5 backdrop-blur-md shadow-[0_0_20px_rgba(255,215,0,0.18)]">
          <span className="h-2 w-2 rounded-full bg-[#ffd700] shadow-[0_0_10px_#ffd700]" />
          <span className="font-cinzel text-xs font-bold uppercase tracking-[0.26em] text-[#ffd700] sm:text-sm">
            Final Winner Launch
          </span>
        </div>

        <div className="mb-5 sm:mb-7">
          <EventHeading text="ONE DAY INTRA" />
        </div>

        <CodathonLogo title="CODATHON" year="2K26" />

        {/* Live Winner Cards Slot (Revealed via /button) */}
        {children}
      </main>
    </section>
  );
}
