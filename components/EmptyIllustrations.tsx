'use client';

export function PreScanIllustration() {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="w-full aspect-[16/10] bg-[var(--surface-tint)] rounded-[var(--r-inner)] border border-[var(--border)] flex items-center justify-center p-4"
    >
      <svg
        viewBox="0 0 280 170"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        focusable="false"
        className="w-full h-full max-w-[260px]"
      >
        {/* Viewfinder corner brackets */}
        <path
          d="M24 44V20H48M232 20H256V44M24 126V150H48M232 150H256V126"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Blister strip held at slight angle */}
        <rect
          x="84"
          y="34"
          width="112"
          height="92"
          rx="10"
          fill="#FFFFFF"
          stroke="var(--primary)"
          strokeWidth="2"
        />
        {/* 6 blister tablets */}
        {[
          [108, 60],
          [140, 60],
          [172, 60],
          [108, 98],
          [140, 98],
          [172, 98],
        ].map(([cx, cy], idx) => (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy}
              r="11"
              fill="var(--surface-tint)"
              stroke="var(--primary)"
              strokeWidth="2"
            />
            <line
              x1={cx - 5}
              y1={cy}
              x2={cx + 5}
              y2={cy}
              stroke="var(--primary)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        ))}
        {/* Simple hand silhouette gripping lower edge */}
        <path
          d="M110 126V146C110 151 114 155 119 155H161C166 155 170 151 170 146V126"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="128"
          y1="126"
          x2="128"
          y2="140"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="152"
          y1="126"
          x2="152"
          y2="140"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function PillOrganiserIllustration() {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="w-[216px] aspect-[12/6] bg-[var(--surface-tint)] rounded-[var(--r-outer)] border border-[var(--border)] flex items-center justify-center p-3 mb-5"
    >
      <svg
        viewBox="0 0 210 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        focusable="false"
        className="w-full h-full"
      >
        {/* 7-day weekly pill organiser */}
        <rect
          x="8"
          y="18"
          width="194"
          height="56"
          rx="8"
          fill="#FFFFFF"
          stroke="var(--primary)"
          strokeWidth="2"
        />
        <line
          x1="8"
          y1="32"
          x2="202"
          y2="32"
          stroke="var(--primary)"
          strokeWidth="2"
        />
        {[36, 64, 92, 120, 148, 176].map((x) => (
          <line
            key={x}
            x1={x}
            y1="18"
            x2={x}
            y2="74"
            stroke="var(--primary)"
            strokeWidth="1.6"
          />
        ))}
        {/* Tiny tablets in first 4 compartments */}
        <circle cx="22" cy="53" r="6" fill="var(--surface-tint)" stroke="var(--primary)" strokeWidth="2" />
        <rect x="44" y="49" width="12" height="7" rx="3.5" fill="var(--surface-tint)" stroke="var(--primary)" strokeWidth="2" />
        <circle cx="78" cy="53" r="6" fill="var(--surface-tint)" stroke="var(--primary)" strokeWidth="2" />
        <rect x="100" y="49" width="12" height="7" rx="3.5" fill="var(--surface-tint)" stroke="var(--primary)" strokeWidth="2" />
      </svg>
    </div>
  );
}

export function CalendarIllustration() {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="w-[180px] aspect-[4/3] bg-[var(--surface-tint)] rounded-[var(--r-outer)] border border-[var(--border)] flex items-center justify-center p-3 mb-5"
    >
      <svg
        viewBox="0 0 160 116"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        focusable="false"
        className="w-full h-full"
      >
        <rect
          x="14"
          y="22"
          width="112"
          height="82"
          rx="8"
          fill="#FFFFFF"
          stroke="var(--primary)"
          strokeWidth="2"
        />
        <line x1="42" y1="14" x2="42" y2="28" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />
        <line x1="98" y1="14" x2="98" y2="28" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />
        <line x1="14" y1="42" x2="126" y2="42" stroke="var(--primary)" strokeWidth="2" />
        {[58, 74, 90].map((y) => (
          <g key={y}>
            <circle cx="32" cy={y} r="4.5" fill="var(--surface-tint)" stroke="var(--primary)" strokeWidth="2" />
            <line x1="46" y1={y} x2="98" y2={y} stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />
          </g>
        ))}
        {/* Capsule badge at bottom-right */}
        <g transform="translate(106, 82) rotate(-25)">
          <rect x="0" y="0" width="32" height="14" rx="7" fill="#FFFFFF" stroke="var(--primary)" strokeWidth="2" />
          <line x1="16" y1="1" x2="16" y2="13" stroke="var(--primary)" strokeWidth="2" />
        </g>
      </svg>
    </div>
  );
}

export function NoCameraIllustration() {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="w-[144px] aspect-[4/3] bg-[var(--surface-tint)] rounded-[var(--r-outer)] border border-[var(--border)] flex items-center justify-center p-3"
    >
      <svg
        viewBox="0 0 120 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        focusable="false"
        className="w-full h-full"
      >
        <rect x="20" y="26" width="80" height="50" rx="8" fill="#FFFFFF" stroke="var(--primary)" strokeWidth="2" />
        <path d="M44 26L50 18H70L76 26" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="60" cy="51" r="14" fill="var(--surface-tint)" stroke="var(--primary)" strokeWidth="2" />
        <line x1="24" y1="18" x2="96" y2="82" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function OfflineIllustration() {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="w-[144px] aspect-[4/3] bg-[var(--surface-tint)] rounded-[var(--r-outer)] border border-[var(--border)] flex items-center justify-center p-3"
    >
      <svg
        viewBox="0 0 120 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        focusable="false"
        className="w-full h-full"
      >
        <path
          d="M28 58C20 58 14 52 14 44C14 37 19 31 26 30C29 21 38 15 48 15C60 15 70 23 72 34C80 35 86 41 86 49C86 54 83 58 78 58H28Z"
          fill="#FFFFFF"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line x1="26" y1="16" x2="92" y2="74" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}
