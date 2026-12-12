"use client";

import React from "react";

interface CodathonLogoProps {
  title?: string;
  year?: string;
}

export function CodathonLogo({
  title = "CODATHON",
  year = "2K26",
}: CodathonLogoProps) {
  return (
    <div className="relative flex flex-col items-center justify-center text-center select-none">
      {/* Main Event Title + Inline </> Coding Symbol */}
      <div className="relative inline-flex items-center justify-center gap-2 sm:gap-4">
        <svg
          aria-hidden="true"
          className="h-6 w-6 shrink-0 text-[#ffd700] opacity-90 drop-shadow-[0_0_14px_rgba(255,215,0,0.55)] sm:h-9 sm:w-9 md:h-11 md:w-11"
          viewBox="0 0 48 48"
          fill="none"
        >
          <path
            d="M17 13L6 24L17 35"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M31 13L42 24L31 35"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27 10L21 38"
            stroke="#fff4b0"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>

        <h1 className="event-title-3d uppercase">{title}</h1>
      </div>

      {/* Year Typography Directly Beneath CODATHON */}
      <div className="relative -mt-1 flex flex-col items-center sm:-mt-2">
        <span className="event-year-brush">{year}</span>

        {/* Sweeping Underline Beneath 2K26 */}
        <svg
          aria-hidden="true"
          className="mt-1 h-4 w-44 sm:w-64 md:w-80"
          viewBox="0 0 320 18"
          fill="none"
        >
          <defs>
            <linearGradient id="yearUnderline" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8b6914" stopOpacity="0" />
              <stop offset="30%" stopColor="#d3a625" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#ffd700" stopOpacity="1" />
              <stop offset="100%" stopColor="#8b6914" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M8 12 Q 160 2 312 10"
            stroke="url(#yearUnderline)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
