'use client';

interface SceneProps {
  className?: string;
}

/**
 * Diverse, warm, flat 2px line-art scenes (max 240px, aria-hidden).
 * Palette: --primary (#0B6E6E), --ink (#0B1F24), --surface-tint (#E3F4F2),
 * soft amber (#F2B84B), soft coral (#E8806B), navy (#1F3A5F).
 */
export function OlderAdultReading({ className = '' }: SceneProps) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={`w-full max-w-[240px] h-auto shrink-0 ${className}`}
    >
      <rect width="240" height="160" rx="12" fill="#E3F4F2" />
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Table line */}
        <line x1="20" y1="136" x2="220" y2="136" stroke="#0B6E6E" strokeWidth="2" />
        {/* Older adult silhouette with silver hair & glasses */}
        <path d="M52 136c0-26 16-42 38-42s38 16 38 42" fill="#1F3A5F" stroke="#0B1F24" strokeWidth="2" />
        <circle cx="90" cy="62" r="20" fill="#FFFFFF" stroke="#0B1F24" strokeWidth="2" />
        {/* Silver hair bun & wave */}
        <path d="M70 58c3-14 14-20 24-20 12 0 18 8 18 18" fill="#CFEFEA" stroke="#0B1F24" strokeWidth="2" />
        <circle cx="67" cy="54" r="7" fill="#CFEFEA" stroke="#0B1F24" strokeWidth="2" />
        {/* Glasses */}
        <circle cx="84" cy="64" r="4.5" stroke="#0B6E6E" strokeWidth="2" />
        <circle cx="98" cy="64" r="4.5" stroke="#0B6E6E" strokeWidth="2" />
        <line x1="88.5" y1="64" x2="93.5" y2="64" stroke="#0B6E6E" strokeWidth="2" />
        {/* Hand holding medicine box */}
        <rect x="134" y="74" width="54" height="38" rx="6" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        <rect x="134" y="74" width="12" height="38" rx="3" fill="#0B6E6E" />
        <line x1="154" y1="86" x2="178" y2="86" stroke="#0B1F24" strokeWidth="2" />
        <line x1="154" y1="95" x2="172" y2="95" stroke="#9FC2BD" strokeWidth="2" />
        <line x1="154" y1="103" x2="168" y2="103" stroke="#F2B84B" strokeWidth="2" />
        {/* Warm tea cup on table */}
        <rect x="176" y="118" width="22" height="18" rx="3" fill="#E8806B" stroke="#0B1F24" strokeWidth="2" />
        <path d="M198 122h5a4 4 0 0 1 0 8h-5" stroke="#0B1F24" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function TravellerAtPharmacy({ className = '' }: SceneProps) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={`w-full max-w-[240px] h-auto shrink-0 ${className}`}
    >
      <rect width="240" height="160" rx="12" fill="#E3F4F2" />
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Pharmacy shelves in background */}
        <line x1="28" y1="42" x2="104" y2="42" stroke="#9FC2BD" strokeWidth="2" />
        <rect x="34" y="26" width="16" height="16" rx="2" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        <rect x="56" y="22" width="14" height="20" rx="2" fill="#CFEFEA" stroke="#0B6E6E" strokeWidth="2" />
        <rect x="76" y="28" width="18" height="14" rx="2" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        {/* Counter */}
        <rect x="20" y="114" width="200" height="24" rx="4" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        {/* Pharmacist */}
        <path d="M44 114c0-20 12-30 28-30s28 10 28 30" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        <circle cx="72" cy="64" r="15" fill="#F2B84B" stroke="#0B1F24" strokeWidth="2" />
        {/* Traveller with backpack strap & phone */}
        <path d="M138 114c0-20 12-30 28-30s28 10 28 30" fill="#1F3A5F" stroke="#0B1F24" strokeWidth="2" />
        <line x1="152" y1="86" x2="152" y2="114" stroke="#E8806B" strokeWidth="2" />
        <circle cx="166" cy="62" r="15" fill="#FFFFFF" stroke="#0B1F24" strokeWidth="2" />
        {/* Medicine box on counter */}
        <rect x="108" y="96" width="26" height="18" rx="3" fill="#CFEFEA" stroke="#0B6E6E" strokeWidth="2" />
        <line x1="114" y1="103" x2="128" y2="103" stroke="#0B1F24" strokeWidth="2" />
        <line x1="114" y1="108" x2="124" y2="108" stroke="#0B6E6E" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function CaregiverHelping({ className = '' }: SceneProps) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      aria-hidden="true"
      className={`w-full max-w-[240px] h-auto shrink-0 ${className}`}
    >
      <rect width="240" height="160" rx="12" fill="#E3F4F2" />
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Table */}
        <line x1="20" y1="136" x2="220" y2="136" stroke="#0B6E6E" strokeWidth="2" />
        {/* Caregiver */}
        <path d="M40 136c0-24 14-38 34-38s34 14 34 38" fill="#0B6E6E" stroke="#0B1F24" strokeWidth="2" />
        <circle cx="74" cy="64" r="17" fill="#E8806B" stroke="#0B1F24" strokeWidth="2" />
        {/* Older family member */}
        <path d="M132 136c0-22 14-36 32-36s32 14 32 36" fill="#1F3A5F" stroke="#0B1F24" strokeWidth="2" />
        <circle cx="164" cy="68" r="16" fill="#FFFFFF" stroke="#0B1F24" strokeWidth="2" />
        <path d="M148 64c2-11 10-16 18-16 10 0 15 6 15 15" fill="#CFEFEA" stroke="#0B1F24" strokeWidth="2" />
        {/* Pill organiser & water glass between them */}
        <rect x="94" y="122" width="46" height="14" rx="4" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
        <line x1="109" y1="122" x2="109" y2="136" stroke="#0B6E6E" strokeWidth="2" />
        <line x1="125" y1="122" x2="125" y2="136" stroke="#0B6E6E" strokeWidth="2" />
        <circle cx="101.5" cy="129" r="3" fill="#F2B84B" />
        <circle cx="117" cy="129" r="3" fill="#0B6E6E" />
        <circle cx="132.5" cy="129" r="3" fill="#E8806B" />
        {/* Speech/sound arc showing reading aloud together */}
        <path d="M108 58c6-5 16-5 22 0" stroke="#0B6E6E" strokeWidth="2" />
        <path d="M113 65c3-2.5 9-2.5 12 0" stroke="#0B6E6E" strokeWidth="2" />
      </g>
    </svg>
  );
}
