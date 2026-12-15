'use client';

export type StateIllustrationKind =
  | 'cameraDenied'
  | 'offline'
  | 'unreadable'
  | 'notFound'
  | 'scanSuccess';

interface StateIllustrationProps {
  kind: StateIllustrationKind;
  alt: string;
  className?: string;
}

export default function StateIllustration({
  kind,
  alt,
  className = '',
}: StateIllustrationProps) {
  return (
    <svg
      width="88"
      height="72"
      viewBox="0 0 88 72"
      fill="none"
      role="img"
      aria-label={alt}
      className={`shrink-0 ${className}`}
    >
      <rect width="88" height="72" rx="12" fill="#E3F4F2" />

      {kind === 'cameraDenied' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="24" width="48" height="32" rx="6" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
          <path d="M32 24l4-6h16l4 6" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
          <circle cx="44" cy="40" r="8" fill="#E3F4F2" stroke="#1F3A5F" strokeWidth="2" />
          <path d="M22 54L66 18" stroke="#E8806B" strokeWidth="2.5" />
        </g>
      )}

      {kind === 'offline' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 32a30 30 0 0 1 44 0" stroke="#0B6E6E" strokeWidth="2.5" />
          <path d="M30 41a18 18 0 0 1 28 0" stroke="#0B6E6E" strokeWidth="2.5" />
          <circle cx="44" cy="51" r="3.5" fill="#1F3A5F" />
          <path d="M24 54L64 20" stroke="#E8806B" strokeWidth="2.5" />
        </g>
      )}

      {kind === 'unreadable' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="16" width="48" height="40" rx="6" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
          <path d="M30 28h18M30 38h26M30 48h14" stroke="#1F3A5F" strokeWidth="2" strokeDasharray="3 4" />
          <circle cx="62" cy="50" r="10" fill="#F2B84B" stroke="#0B1F24" strokeWidth="2" />
          <path d="M62 45v6M62 54h.01" stroke="#0B1F24" strokeWidth="2" />
        </g>
      )}

      {kind === 'notFound' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="22" width="44" height="28" rx="6" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
          <circle cx="28" cy="36" r="5" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="1.5" />
          <circle cx="44" cy="36" r="5" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="1.5" />
          <circle cx="56" cy="36" r="12" fill="#FFFFFF" stroke="#1F3A5F" strokeWidth="2" />
          <path d="M65 45l9 9" stroke="#1F3A5F" strokeWidth="2.5" />
        </g>
      )}

      {kind === 'scanSuccess' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="22" width="46" height="28" rx="6" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
          <circle cx="29" cy="36" r="5" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="1.5" />
          <circle cx="45" cy="36" r="5" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="1.5" />
          <circle cx="62" cy="46" r="12" fill="#F2B84B" stroke="#0B6E6E" strokeWidth="2" />
          <path d="M57 46l3.5 3.5 7-7" stroke="#0B1F24" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
}
