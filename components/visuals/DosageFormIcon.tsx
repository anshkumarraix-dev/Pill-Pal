'use client';

import { useTranslation } from 'react-i18next';
import type { DosageFormId } from '@/types/medicine';

interface DosageFormIconProps {
  form: DosageFormId;
  size?: number;
  className?: string;
  decorative?: boolean;
}

/**
 * Generic, neutral inline SVG icons for the 8 dosage forms.
 * No imprints, scoring marks, or brand-specific colors.
 */
export function DosageFormIcon({
  form,
  size = 28,
  className = '',
  decorative = true,
}: DosageFormIconProps) {
  const { t } = useTranslation();
  const label = t(`visuals.dosageForms.items.${form}`);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      className={`shrink-0 ${className}`}
    >
      <rect width="40" height="40" rx="8" fill="#E3F4F2" />
      {form === 'tablet' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="20" cy="20" r="10" fill="#FFFFFF" />
          <circle cx="20" cy="20" r="6" stroke="#9FC2BD" />
        </g>
      )}
      {form === 'capsule' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="14" width="22" height="12" rx="6" fill="#FFFFFF" />
          <path d="M20 14h5a6 6 0 0 1 0 12h-5V14Z" fill="#CFEFEA" />
          <line x1="20" y1="14" x2="20" y2="26" />
        </g>
      )}
      {form === 'liquid' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="7" width="8" height="4" rx="1" fill="#FFFFFF" />
          <path d="M14 14h12l2 3v14a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V17l2-3Z" fill="#FFFFFF" />
          <path d="M12 24h16v7a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2v-7Z" fill="#CFEFEA" />
          <line x1="16" y1="11" x2="16" y2="14" />
          <line x1="24" y1="11" x2="24" y2="14" />
        </g>
      )}
      {form === 'inhaler' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="8" width="9" height="10" rx="2" fill="#CFEFEA" />
          <path d="M13 14h11v12l5 3v4H15a3 3 0 0 1-3-3V14h1Z" fill="#FFFFFF" />
          <line x1="29" y1="29" x2="29" y2="33" stroke="#0B1F24" />
        </g>
      )}
      {form === 'cream' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 10h16l-2 17H14L12 10Z" fill="#FFFFFF" />
          <rect x="16" y="27" width="8" height="5" rx="1" fill="#CFEFEA" />
          <line x1="12" y1="14" x2="28" y2="14" />
        </g>
      )}
      {form === 'drops' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 9c4.5 6.2 8 10.2 8 14.5a8 8 0 1 1-16 0C12 19.2 15.5 15.2 20 9Z" fill="#FFFFFF" />
          <path d="M16.5 24.5a3.8 3.8 0 0 0 3.5 3.5" stroke="#0B1F24" />
        </g>
      )}
      {form === 'injection' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="11" y1="29" x2="15" y2="25" stroke="#0B1F24" />
          <path d="M14 22l9-9 4 4-9 9-4-4Z" fill="#FFFFFF" />
          <line x1="25" y1="11" x2="29" y2="15" />
          <line x1="27" y1="13" x2="30" y2="10" />
          <line x1="28" y1="8" x2="32" y2="12" />
        </g>
      )}
      {form === 'sachet' && (
        <g stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="10" y="9" width="20" height="22" rx="2" fill="#FFFFFF" />
          <line x1="10" y1="14" x2="30" y2="14" strokeDasharray="3 2" />
          <circle cx="17" cy="23" r="1.5" fill="#0B6E6E" />
          <circle cx="22" cy="21" r="1.5" fill="#0B6E6E" />
          <circle cx="24" cy="25" r="1.5" fill="#0B6E6E" />
        </g>
      )}
    </svg>
  );
}

interface DosageFormRowProps {
  forms?: DosageFormId[];
}

export function DosageFormRow({ forms }: DosageFormRowProps) {
  const { t } = useTranslation();

  if (!forms || forms.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t border-[var(--border)]">
      <p className="clinic-label mb-2.5">{t('visuals.dosageForms.heading')}</p>
      <ul className="flex flex-wrap items-center gap-2.5">
        {forms.map((form) => (
          <li
            key={form}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border)] text-[0.95rem] font-semibold text-[var(--ink)]"
          >
            <DosageFormIcon form={form} size={28} />
            <span>{t(`visuals.dosageForms.items.${form}`)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[0.9rem] text-[var(--muted)]">
        {t('visuals.dosageForms.disclaimer')}
      </p>
    </div>
  );
}
