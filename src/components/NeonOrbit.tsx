"use client";

import React from "react";

export function NeonOrbit() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      {/* Sweeping Orbital Curves Behind CODATHON 2K26 */}
      <svg
        className="animate-orbit-pulse h-[320px] w-[96vw] max-w-[1040px] sm:h-[440px] md:h-[520px]"
        viewBox="0 0 1000 500"
        fill="none"
      >
        <defs>
          <linearGradient id="orbitGoldA" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--ww-gold-dark)" stopOpacity="0" />
            <stop offset="25%" stopColor="var(--ww-gold-primary)" stopOpacity="0.45" />
            <stop offset="50%" stopColor="var(--ww-gold-light)" stopOpacity="0.85" />
            <stop offset="75%" stopColor="var(--ww-gold-bright)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--ww-gold-dark)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="orbitGoldB" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--ww-gold-primary)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--ww-gold-bright)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--ww-gold-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Primary Tilted Orbit */}
        <ellipse
          cx="500"
          cy="255"
          rx="420"
          ry="132"
          transform="rotate(-9 500 255)"
          stroke="url(#orbitGoldA)"
          strokeWidth="1.6"
        />

        {/* Animated Traveling Light Accent Along Primary Orbit */}
        <ellipse
          cx="500"
          cy="255"
          rx="420"
          ry="132"
          transform="rotate(-9 500 255)"
          stroke="var(--ww-gold-light)"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="animate-orbit-travel"
          opacity="0.75"
        />

        {/* Secondary Counter-Tilted Orbit */}
        <ellipse
          cx="500"
          cy="255"
          rx="360"
          ry="108"
          transform="rotate(8 500 255)"
          stroke="url(#orbitGoldB)"
          strokeWidth="1.1"
          strokeDasharray="6 10"
        />

        {/* Subtle Horizontal Light Streaks */}
        <line
          x1="70"
          y1="252"
          x2="310"
          y2="252"
          stroke="url(#orbitGoldA)"
          strokeWidth="1"
          opacity="0.5"
        />
        <line
          x1="690"
          y1="252"
          x2="930"
          y2="252"
          stroke="url(#orbitGoldA)"
          strokeWidth="1"
          opacity="0.5"
        />
      </svg>
    </div>
  );
}
