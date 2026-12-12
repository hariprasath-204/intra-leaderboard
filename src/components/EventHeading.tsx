"use client";

import React from "react";

interface EventHeadingProps {
  text?: string;
}

export function EventHeading({ text = "ONE DAY INTRA" }: EventHeadingProps) {
  return (
    <div className="animate-hero-title flex flex-col items-center text-center">
      <div className="flex items-center justify-center gap-3 sm:gap-5">
        {/* Left Symmetrical Geometric Accent */}
        <span className="hidden h-1.5 w-1.5 rotate-45 border border-[var(--ww-gold-bright)] sm:inline-block" />
        <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[var(--ww-gold-primary)] sm:w-16" />

        <p className="event-heading-text uppercase">{text}</p>

        {/* Right Symmetrical Geometric Accent */}
        <span className="h-[1px] w-8 bg-gradient-to-l from-transparent to-[var(--ww-gold-primary)] sm:w-16" />
        <span className="hidden h-1.5 w-1.5 rotate-45 border border-[var(--ww-gold-bright)] sm:inline-block" />
      </div>

      {/* Thin Horizontal Divider */}
      <div className="mt-2.5 h-[1px] w-36 bg-gradient-to-r from-transparent via-[var(--ww-gold-border)] to-transparent sm:w-56" />
    </div>
  );
}
