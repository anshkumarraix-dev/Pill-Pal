'use client';

interface PillPalLogoMarkProps {
  alt?: string;
  className?: string;
}

/**
 * Inline SVG brand mark: teal rounded square, white medical cross, and small capsule,
 * paired with the PillPal wordmark.
 */
export function PillPalLogoMark({
  alt = 'PillPal',
  className = '',
}: PillPalLogoMarkProps) {
  return (
    <span
      aria-label={alt}
      className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
        className="w-9 h-9 shrink-0"
      >
        <rect x="2" y="2" width="36" height="36" rx="10" fill="#0B6E6E" />
        <rect x="17" y="9" width="6" height="22" rx="3" fill="#FFFFFF" />
        <rect x="9" y="17" width="22" height="6" rx="3" fill="#FFFFFF" />
        <g transform="translate(27 27) rotate(-35)">
          <rect
            x="-6"
            y="-3"
            width="12"
            height="6"
            rx="3"
            fill="#F4B84A"
            stroke="#0B6E6E"
            strokeWidth="1.5"
          />
          <path d="M0 -3H3A3 3 0 0 1 3 3H0V-3Z" fill="#FFFFFF" />
        </g>
      </svg>
      <span className="font-bold text-[1.2rem] tracking-tight text-[var(--ink)]">
        Pill<span className="text-[var(--primary)]">Pal</span>
      </span>
    </span>
  );
}

interface EcgLineProps {
  variant?: 'divider' | 'hero' | 'reading';
  className?: string;
}

export function EcgLine({ variant = 'divider', className = '' }: EcgLineProps) {
  const pathClass =
    variant === 'hero'
      ? 'ecg-path-once'
      : variant === 'reading'
        ? 'ecg-path-reading'
        : '';

  return (
    <svg
      viewBox="0 0 220 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={`h-6 w-auto ${className}`}
    >
      <path
        d="M2 13H64L74 13L81 4L89 20L96 9L102 13H218"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={pathClass}
      />
    </svg>
  );
}
