"use client";

import React from "react";

interface BinaryItem {
  value: string;
  side: "left" | "right";
  offset: string;
  top: string;
  size: string;
  delay: string;
  hideOnMobile?: boolean;
}

const BINARY_ITEMS: BinaryItem[] = [
  { value: "0110", side: "left", offset: "3%", top: "22%", size: "text-xs", delay: "0s" },
  { value: "1", side: "left", offset: "7%", top: "34%", size: "text-base", delay: "1.1s" },
  { value: "0", side: "left", offset: "4%", top: "48%", size: "text-sm", delay: "2.3s", hideOnMobile: true },
  { value: "101", side: "left", offset: "9%", top: "60%", size: "text-xs", delay: "0.7s", hideOnMobile: true },
  { value: "01", side: "left", offset: "5%", top: "74%", size: "text-sm", delay: "1.9s" },
  { value: "1100", side: "right", offset: "3%", top: "24%", size: "text-xs", delay: "0.5s" },
  { value: "0", side: "right", offset: "8%", top: "38%", size: "text-base", delay: "1.7s" },
  { value: "1", side: "right", offset: "4%", top: "52%", size: "text-sm", delay: "2.6s", hideOnMobile: true },
  { value: "010", side: "right", offset: "9%", top: "64%", size: "text-xs", delay: "1.2s", hideOnMobile: true },
  { value: "10", side: "right", offset: "5%", top: "76%", size: "text-sm", delay: "2.1s" },
];

export function BinaryBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none font-mono"
    >
      {BINARY_ITEMS.map((item, idx) => (
        <span
          key={idx}
          className={`animate-binary-fade absolute font-semibold tracking-widest text-[var(--ww-gold-primary)]/45 ${item.size} ${
            item.hideOnMobile ? "hidden md:inline-block" : ""
          }`}
          style={{
            top: item.top,
            left: item.side === "left" ? item.offset : undefined,
            right: item.side === "right" ? item.offset : undefined,
            animationDelay: item.delay,
          }}
        >
          {item.value}
        </span>
      ))}
    </div>
  );
}
