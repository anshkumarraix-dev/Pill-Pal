'use client';

import { useTranslation } from 'react-i18next';

export type TextSizePx = 18 | 22 | 26;

export const TEXT_SIZE_STORAGE_KEY = 'pillpal_text_size_px';
export const TEXT_SIZE_OPTIONS: readonly {
  px: TextSizePx;
  labelKey: string;
  visualClass: string;
}[] = [
  { px: 18, labelKey: 'textSize.normal', visualClass: 'text-[15px]' },
  { px: 22, labelKey: 'textSize.large', visualClass: 'text-[18px]' },
  { px: 26, labelKey: 'textSize.extraLarge', visualClass: 'text-[22px]' },
];

export function loadStoredTextSize(): TextSizePx {
  if (typeof window === 'undefined') return 18;
  try {
    const raw = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    if (raw === '22') return 22;
    if (raw === '26') return 26;
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  return 18;
}

export function applyTextSize(px: TextSizePx): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--base-font-size', `${px}px`);
}

interface TextSizeControlProps {
  value: TextSizePx;
  onChange: (next: TextSizePx) => void;
}

export default function TextSizeControl({
  value,
  onChange,
}: TextSizeControlProps) {
  const { t } = useTranslation();

  return (
    <div
      role="group"
      aria-label={t('textSize.groupLabel')}
      className="inline-flex items-center rounded-[var(--r-control)] border border-[var(--border-strong)] bg-[var(--surface)] p-0.5 shrink-0"
    >
      {TEXT_SIZE_OPTIONS.map(({ px, labelKey, visualClass }) => {
        const active = value === px;
        return (
          <button
            key={px}
            type="button"
            aria-label={t(labelKey)}
            aria-pressed={active}
            onClick={() => onChange(px)}
            className={`min-w-[40px] sm:min-w-[44px] min-h-[44px] px-2 rounded-[10px] font-bold leading-none inline-flex items-center justify-center cursor-pointer transition-colors font-[family-name:var(--display)] ${visualClass} ${
              active
                ? 'bg-[var(--primary)] text-white'
                : 'text-[var(--ink)] hover:bg-[var(--surface-tint)]'
            }`}
          >
            A
          </button>
        );
      })}
    </div>
  );
}
