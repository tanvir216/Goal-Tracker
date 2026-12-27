"use client";
import { useId } from "react";

// Goal Tracker logo: the daily tick is the climbing path, a quiet
// mountain sits behind it, and an amber sun waits at the summit.
// Same artwork as app/icon.svg and the PWA icons.
export default function Logo({ size = 40, className = "" }) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Goal Tracker"
      className={`shrink-0 ${className}`}
      style={{ borderRadius: "28%" }}
    >
      <defs>
        <linearGradient id={`gt-logo-${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1B6B45" />
          <stop offset="1" stopColor="#0B2E1D" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#gt-logo-${gid})`} />
      <path d="M4 56 L22 34 L32 46 L40 36 L60 56 Z" fill="#17452F" />
      <circle cx="49" cy="14" r="5.5" fill="#F2B766" />
      <path
        d="M11 37 L25 50 L48 18"
        fill="none"
        stroke="#F7F6F1"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
