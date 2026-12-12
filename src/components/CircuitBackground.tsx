"use client";

import React from "react";

export function CircuitBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Top-Left Circuit Trace */}
      <svg
        className="absolute left-0 top-0 h-56 w-56 opacity-45 sm:h-80 sm:w-80 md:opacity-65"
        viewBox="0 0 320 320"
        fill="none"
      >
        <path
          d="M0 36 H84 L118 70 H196 M0 88 H56 L82 114 V178 M36 0 V62 L68 94"
          stroke="var(--ww-gold-border)"
          strokeWidth="1.25"
        />
        <path
          d="M0 144 H42 L74 176 H128"
          stroke="var(--ww-gold-primary)"
          strokeOpacity="0.32"
          strokeWidth="1"
        />
        <circle cx="196" cy="70" r="3.5" fill="var(--ww-gold-bright)" fillOpacity="0.7" />
        <circle cx="82" cy="178" r="3" fill="var(--ww-gold-primary)" fillOpacity="0.6" />
        <circle cx="128" cy="176" r="2.5" fill="var(--ww-gold-bright)" fillOpacity="0.55" />
        <circle cx="68" cy="94" r="3" stroke="var(--ww-gold-primary)" strokeWidth="1.2" />
      </svg>

      {/* Top-Right Circuit Trace */}
      <svg
        className="absolute right-0 top-0 h-56 w-56 opacity-45 sm:h-80 sm:w-80 md:opacity-65"
        viewBox="0 0 320 320"
        fill="none"
      >
        <path
          d="M320 36 H236 L202 70 H124 M320 88 H264 L238 114 V178 M284 0 V62 L252 94"
          stroke="var(--ww-gold-border)"
          strokeWidth="1.25"
        />
        <path
          d="M320 144 H278 L246 176 H192"
          stroke="var(--ww-gold-primary)"
          strokeOpacity="0.32"
          strokeWidth="1"
        />
        <circle cx="124" cy="70" r="3.5" fill="var(--ww-gold-bright)" fillOpacity="0.7" />
        <circle cx="238" cy="178" r="3" fill="var(--ww-gold-primary)" fillOpacity="0.6" />
        <circle cx="192" cy="176" r="2.5" fill="var(--ww-gold-bright)" fillOpacity="0.55" />
        <circle cx="252" cy="94" r="3" stroke="var(--ww-gold-primary)" strokeWidth="1.2" />
      </svg>

      {/* Bottom-Left Circuit Trace */}
      <svg
        className="absolute bottom-0 left-0 hidden h-64 w-64 opacity-55 sm:block"
        viewBox="0 0 280 280"
        fill="none"
      >
        <path
          d="M0 244 H92 L124 212 H210 M0 198 H48 L76 170 V110 M42 280 V222 L72 192"
          stroke="var(--ww-gold-border)"
          strokeWidth="1.2"
        />
        <circle cx="210" cy="212" r="3.5" fill="var(--ww-gold-bright)" fillOpacity="0.65" />
        <circle cx="76" cy="110" r="3" stroke="var(--ww-gold-primary)" strokeWidth="1.2" />
      </svg>

      {/* Bottom-Right Circuit Trace */}
      <svg
        className="absolute bottom-0 right-0 hidden h-64 w-64 opacity-55 sm:block"
        viewBox="0 0 280 280"
        fill="none"
      >
        <path
          d="M280 244 H188 L156 212 H70 M280 198 H232 L204 170 V110 M238 280 V222 L208 192"
          stroke="var(--ww-gold-border)"
          strokeWidth="1.2"
        />
        <circle cx="70" cy="212" r="3.5" fill="var(--ww-gold-bright)" fillOpacity="0.65" />
        <circle cx="204" cy="110" r="3" stroke="var(--ww-gold-primary)" strokeWidth="1.2" />
      </svg>

      {/* Subtle Bottom Center Geometric Detail */}
      <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-3 opacity-60">
        <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[var(--ww-gold-primary)] sm:w-24" />
        <span className="h-1.5 w-1.5 rotate-45 border border-[var(--ww-gold-bright)]" />
        <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[var(--ww-gold-primary)] sm:w-24" />
      </div>
    </div>
  );
}
