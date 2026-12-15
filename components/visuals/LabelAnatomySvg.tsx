'use client';

import { useTranslation } from 'react-i18next';

export type LabelPartKey =
  | 'brand'
  | 'ingredient'
  | 'strength'
  | 'expiry'
  | 'lot'
  | 'directions';

export interface HotspotConfig {
  key: LabelPartKey;
  num: number;
  box: { x: number; y: number; w: number; h: number };
  leftPct: number;
  topPct: number;
}

export const LABEL_HOTSPOTS: readonly HotspotConfig[] = [
  { key: 'brand', num: 1, box: { x: 46, y: 40, w: 204, h: 32 }, leftPct: 68, topPct: 24 },
  { key: 'ingredient', num: 2, box: { x: 46, y: 78, w: 214, h: 24 }, leftPct: 72, topPct: 42 },
  { key: 'strength', num: 3, box: { x: 266, y: 40, w: 80, h: 34 }, leftPct: 86, topPct: 25 },
  { key: 'expiry', num: 4, box: { x: 46, y: 152, w: 126, h: 26 }, leftPct: 45, topPct: 77 },
  { key: 'lot', num: 5, box: { x: 184, y: 152, w: 120, h: 26 }, leftPct: 81, topPct: 77 },
  { key: 'directions', num: 6, box: { x: 46, y: 112, w: 230, h: 28 }, leftPct: 74, topPct: 58 },
];

export default function LabelAnatomySvg({
  activeBox,
}: {
  activeBox: HotspotConfig['box'];
}) {
  const { t } = useTranslation();

  return (
    <svg
      viewBox="0 0 380 220"
      fill="none"
      role="img"
      aria-label={t('visuals.labelAnatomy.svgAriaLabel')}
      className="w-full h-auto block rounded-[var(--r-inner)] border border-[var(--border)] bg-[#E3F4F2]"
    >
      <rect width="380" height="220" fill="#E3F4F2" />
      <rect x="20" y="22" width="340" height="176" rx="12" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
      <rect x="20" y="22" width="18" height="176" rx="6" fill="#0B6E6E" />
      <rect
        x={activeBox.x}
        y={activeBox.y}
        width={activeBox.w}
        height={activeBox.h}
        rx="6"
        fill="#CFEFEA"
        stroke="#0B6E6E"
        strokeWidth="2"
        className="transition-all duration-[160ms]"
      />
      <text x="54" y="62" fill="#0B1F24" fontSize="16" fontWeight="800" fontFamily="var(--font-display), sans-serif">
        {t('visuals.labelAnatomy.sampleBrand')}
      </text>
      <text x="54" y="95" fill="#0B6E6E" fontSize="12" fontWeight="600" fontFamily="var(--font-body), sans-serif">
        {t('visuals.labelAnatomy.sampleIngredient')}
      </text>
      <text x="276" y="62" fill="#0B1F24" fontSize="15" fontWeight="700" fontFamily="var(--font-mono), monospace">
        {t('visuals.labelAnatomy.sampleStrength')}
      </text>
      <text x="54" y="130" fill="#3F5A60" fontSize="12" fontWeight="600" fontFamily="var(--font-body), sans-serif">
        {t('visuals.labelAnatomy.sampleDirections')}
      </text>
      <line x1="48" y1="145" x2="342" y2="145" stroke="#CFE2DF" strokeWidth="1.5" />
      <text x="54" y="170" fill="#0B1F24" fontSize="12" fontWeight="700" fontFamily="var(--font-mono), monospace">
        {t('visuals.labelAnatomy.sampleExpiry')}
      </text>
      <text x="192" y="170" fill="#3F5A60" fontSize="12" fontWeight="600" fontFamily="var(--font-mono), monospace">
        {t('visuals.labelAnatomy.sampleLot')}
      </text>
    </svg>
  );
}
