'use client';

import { useTranslation } from 'react-i18next';
import type { ScheduleSlot } from '@/types/medicine';

interface TimeOfDaySceneProps {
  slot: ScheduleSlot;
  className?: string;
}

/**
 * 56px flat inline SVG scenes for Schedule time slots (morning, afternoon, night).
 * Flat strokes & fills only — no gradients, no shadows, no blur.
 */
export default function TimeOfDayScene({
  slot,
  className = '',
}: TimeOfDaySceneProps) {
  const { t } = useTranslation();
  const altKey =
    slot === 'morning'
      ? 'visuals.timeOfDay.morningAlt'
      : slot === 'afternoon'
        ? 'visuals.timeOfDay.afternoonAlt'
        : 'visuals.timeOfDay.nightAlt';

  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 56 56"
      fill="none"
      role="img"
      aria-label={t(altKey)}
      className={`shrink-0 ${className}`}
    >
      {slot === 'morning' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect width="56" height="56" rx="12" fill="#E3F4F2" />
          <path d="M16 36a12 12 0 0 1 24 0" fill="#F2B84B" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="28" y1="14" x2="28" y2="19" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="15" y1="21" x2="18.5" y2="24.5" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="41" y1="21" x2="37.5" y2="24.5" stroke="#0B6E6E" strokeWidth="2" />
          <path d="M8 36h40" stroke="#0B6E6E" strokeWidth="2" />
          <path d="M14 42h28" stroke="#9FC2BD" strokeWidth="2" />
          <path d="M20 47h16" stroke="#9FC2BD" strokeWidth="2" />
        </g>
      )}

      {slot === 'afternoon' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect width="56" height="56" rx="12" fill="#E3F4F2" />
          <circle cx="28" cy="24" r="9" fill="#F2B84B" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="28" y1="9" x2="28" y2="12" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="28" y1="36" x2="28" y2="39" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="13" y1="24" x2="16" y2="24" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="40" y1="24" x2="43" y2="24" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="17.5" y1="13.5" x2="19.8" y2="15.8" stroke="#0B6E6E" strokeWidth="2" />
          <line x1="36.2" y1="15.8" x2="38.5" y2="13.5" stroke="#0B6E6E" strokeWidth="2" />
          <path d="M12 44h32" stroke="#0B6E6E" strokeWidth="2" />
          <path d="M18 44c2-4 6-4 8 0" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        </g>
      )}

      {slot === 'night' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect width="56" height="56" rx="12" fill="#1F3A5F" />
          <path
            d="M33 15a12 12 0 1 0 9 19 10 10 0 1 1-9-19Z"
            fill="#F2B84B"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <circle cx="17" cy="18" r="1.5" fill="#FFFFFF" />
          <circle cx="40" cy="16" r="1.5" fill="#FFFFFF" />
          <circle cx="15" cy="36" r="1.5" fill="#E3F4F2" />
          <path d="M10 45h36" stroke="#9FC2BD" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
