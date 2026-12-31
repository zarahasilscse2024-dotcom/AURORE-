import React from 'react';

export function AuroraMark({ size = 36, idSuffix = '' }) {
  const gradId = `auroreMarkGrad${idSuffix}`;
  const bgId = `auroreBgGrad${idSuffix}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="6" y1="40" x2="42" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="52%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id={bgId} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#ede9fe" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="14" fill={`url(#${bgId})`} stroke="#c4b5fd" strokeWidth="1.2" />
      <path
        d="M10 31 C15 16, 21 34, 26 18 C30 9, 35 15, 38 11"
        stroke={`url(#${gradId})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M10 35 C16 24, 22 37, 29 25 C33 18, 36 22, 39 18"
        stroke={`url(#${gradId})`}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.6"
      />
      <circle cx="34" cy="12" r="2.6" fill="#7c3aed" />
    </svg>
  );
}
