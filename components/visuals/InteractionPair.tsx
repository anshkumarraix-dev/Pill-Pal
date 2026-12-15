'use client';

import { useTranslation } from 'react-i18next';
import { AlertTriangle, OctagonAlert } from 'lucide-react';
import type { InteractionSeverity } from '@/types/medicine';

interface InteractionPairProps {
  medA: string;
  medB: string;
  severity: InteractionSeverity;
}

/**
 * Compact visual pair showing Medicine A + conflict link + Medicine B
 * paired with semantic Danger/Caution icon + word. Never relies on color alone.
 */
export default function InteractionPair({
  medA,
  medB,
  severity,
}: InteractionPairProps) {
  const { t } = useTranslation();
  const isDanger = severity === 'red';
  const accentStroke = isDanger ? '#9B1C1C' : '#7A4200';
  const linkFill = isDanger ? '#FDECEC' : '#FFF4DB';

  return (
    <div
      className="flex flex-wrap items-center gap-3 mb-3"
      aria-label={t('visuals.interactionPair.ariaLabel', { medA, medB })}
    >
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border-strong)]">
        <svg
          width="24"
          height="24"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="28" height="28" rx="6" fill="#E3F4F2" />
          <circle cx="14" cy="14" r="6.5" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        </svg>
        <span className="font-semibold text-[0.95rem] text-[var(--ink)] break-words">
          {medA}
        </span>
      </div>

      {/* Flat SVG conflict connector */}
      <svg
        width="44"
        height="24"
        viewBox="0 0 44 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <line
          x1="2"
          y1="12"
          x2="13"
          y2="12"
          stroke={accentStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="31"
          y1="12"
          x2="42"
          y2="12"
          stroke={accentStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle
          cx="22"
          cy="12"
          r="9"
          fill={linkFill}
          stroke={accentStroke}
          strokeWidth="2"
        />
        <path
          d="M18.5 8.5l7 7M25.5 8.5l-7 7"
          stroke={accentStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border-strong)]">
        <svg
          width="24"
          height="24"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="28" height="28" rx="6" fill="#E3F4F2" />
          <rect
            x="6"
            y="10"
            width="16"
            height="8"
            rx="4"
            fill="#FFFFFF"
            stroke="#0B6E6E"
            strokeWidth="2"
          />
          <line x1="14" y1="10" x2="14" y2="18" stroke="#0B6E6E" strokeWidth="2" />
        </svg>
        <span className="font-semibold text-[0.95rem] text-[var(--ink)] break-words">
          {medB}
        </span>
      </div>

      <span className="inline-flex items-center gap-1.5 text-[0.88rem] font-bold">
        {isDanger ? (
          <OctagonAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {isDanger ? t('safety.dangerLabel') : t('safety.cautionLabel')}
        </span>
      </span>
    </div>
  );
}
