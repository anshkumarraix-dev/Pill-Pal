'use client';

export type PhotoGuideTab = 'good' | 'glare' | 'blurry' | 'cutoff';

interface PhotoGuideSvgProps {
  mode: PhotoGuideTab;
  alt: string;
}

/**
 * 4 flat SVG variations of a blister strip (Good, Glare, Blurry via offset paths, Cut off).
 */
export default function PhotoGuideSvg({ mode, alt }: PhotoGuideSvgProps) {
  return (
    <svg
      viewBox="0 0 280 156"
      fill="none"
      role="img"
      aria-label={alt}
      className="w-full h-auto max-w-[320px] rounded-[var(--r-inner)] border border-[var(--border)] bg-[#E3F4F2]"
    >
      <rect width="280" height="156" fill="#E3F4F2" />

      <g stroke="#0B6E6E" strokeWidth="2.5" strokeLinecap="round">
        <path d="M18 32V18h14M262 32V18h-14M18 124v14h14M262 124v14h-14" />
      </g>

      <g
        transform={mode === 'cutoff' ? 'translate(86, 12)' : 'translate(0, 0)'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="48" y="30" width="184" height="96" rx="10" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        <rect x="48" y="30" width="22" height="96" rx="6" fill="#0B6E6E" />
        <circle cx="204" cy="58" r="11" fill="#E3F4F2" stroke="#9FC2BD" strokeWidth="2" />
        <circle cx="204" cy="96" r="11" fill="#E3F4F2" stroke="#9FC2BD" strokeWidth="2" />

        {mode === 'blurry' ? (
          <g>
            <g opacity="0.45" transform="translate(3, -1.5)">
              <line x1="84" y1="54" x2="174" y2="54" stroke="#0B1F24" strokeWidth="3.5" />
              <line x1="84" y1="70" x2="162" y2="70" stroke="#0B6E6E" strokeWidth="2.5" />
              <line x1="84" y1="86" x2="138" y2="86" stroke="#3F5A60" strokeWidth="2.5" />
              <line x1="84" y1="104" x2="152" y2="104" stroke="#0B6E6E" strokeWidth="2.5" />
            </g>
            <g opacity="0.55" transform="translate(-2.5, 1.5)">
              <line x1="84" y1="54" x2="174" y2="54" stroke="#0B1F24" strokeWidth="3.5" />
              <line x1="84" y1="70" x2="162" y2="70" stroke="#0B6E6E" strokeWidth="2.5" />
              <line x1="84" y1="86" x2="138" y2="86" stroke="#3F5A60" strokeWidth="2.5" />
              <line x1="84" y1="104" x2="152" y2="104" stroke="#0B6E6E" strokeWidth="2.5" />
            </g>
          </g>
        ) : (
          <g>
            <line x1="84" y1="54" x2="174" y2="54" stroke="#0B1F24" strokeWidth="3.5" />
            <line x1="84" y1="70" x2="162" y2="70" stroke="#0B6E6E" strokeWidth="2.5" />
            <line x1="84" y1="86" x2="138" y2="86" stroke="#3F5A60" strokeWidth="2.5" />
            <line x1="84" y1="104" x2="152" y2="104" stroke="#0B6E6E" strokeWidth="2.5" />
          </g>
        )}

        {mode === 'glare' && (
          <g>
            <polygon points="102,30 166,30 130,126 66,126" fill="#F2B84B" fillOpacity="0.45" />
            <polygon points="114,30 152,30 118,126 80,126" fill="#FFFFFF" fillOpacity="0.92" />
            <path d="M138 40l4-10 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#F2B84B" stroke="#0B1F24" strokeWidth="1.5" />
          </g>
        )}
      </g>

      {mode === 'cutoff' && (
        <line x1="262" y1="24" x2="262" y2="132" stroke="#9B1C1C" strokeWidth="3" strokeDasharray="6 4" />
      )}
    </svg>
  );
}
