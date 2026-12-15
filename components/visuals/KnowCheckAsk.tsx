'use client';

import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppTab } from '@/types/medicine';

interface KnowCheckAskProps {
  slim?: boolean;
  isRtl: boolean;
  chatEnabled?: boolean;
  onNavigateTab: (tab: AppTab) => void;
}

const WHO_SOURCE_URL =
  'https://www.who.int/news/item/16-09-2022-who-calls-for-urgent-action-by-countries-for-achieving-medication-without-harm';

export default function KnowCheckAsk({
  slim = false,
  isRtl,
  chatEnabled = false,
  onNavigateTab,
}: KnowCheckAskProps) {
  const { t } = useTranslation();
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  const columns: {
    id: 'know' | 'check' | 'ask';
    tab: AppTab;
    titleKey: string;
    descKey: string;
    ctaKey: string;
  }[] = [
    {
      id: 'know',
      tab: 'scan',
      titleKey: 'visuals.knowCheckAsk.knowTitle',
      descKey: 'visuals.knowCheckAsk.knowDesc',
      ctaKey: 'visuals.knowCheckAsk.knowCta',
    },
    {
      id: 'check',
      tab: 'medicines',
      titleKey: 'visuals.knowCheckAsk.checkTitle',
      descKey: 'visuals.knowCheckAsk.checkDesc',
      ctaKey: 'visuals.knowCheckAsk.checkCta',
    },
    {
      id: 'ask',
      tab: chatEnabled ? 'ask' : 'about',
      titleKey: 'visuals.knowCheckAsk.askTitle',
      descKey: 'visuals.knowCheckAsk.askDesc',
      ctaKey: 'visuals.knowCheckAsk.askCta',
    },
  ];

  return (
    <section
      aria-labelledby="know-check-ask-heading"
      className="pt-8 border-t border-[var(--border)] space-y-5"
    >
      <div>
        <h2 id="know-check-ask-heading" className="clinic-h2">
          {t('visuals.knowCheckAsk.heading')}
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((col) => (
          <div
            key={col.id}
            className="clinic-card p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2.5">
              {!slim && (
                <div className="h-[72px] w-[88px] rounded-[var(--r-inner)] bg-[var(--surface-tint)] flex items-center justify-center">
                  <svg
                    viewBox="0 0 64 52"
                    fill="none"
                    aria-hidden="true"
                    className="w-14 h-12"
                  >
                    {col.id === 'know' && (
                      <g strokeLinecap="round" strokeLinejoin="round">
                        <rect x="14" y="10" width="36" height="32" rx="6" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
                        <path d="M22 22h20M22 30h14" stroke="#1F3A5F" strokeWidth="2" />
                      </g>
                    )}
                    {col.id === 'check' && (
                      <g strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="32" cy="26" r="15" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
                        <path d="M25 26l5 5 9-9" stroke="#F2B84B" strokeWidth="2.5" />
                      </g>
                    )}
                    {col.id === 'ask' && (
                      <g strokeLinecap="round" strokeLinejoin="round">
                        <rect x="12" y="10" width="40" height="26" rx="8" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
                        <path d="M26 36l-4 8 10-8" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
                        <circle cx="24" cy="23" r="2" fill="#1F3A5F" />
                        <circle cx="32" cy="23" r="2" fill="#1F3A5F" />
                        <circle cx="40" cy="23" r="2" fill="#1F3A5F" />
                      </g>
                    )}
                  </svg>
                </div>
              )}

              <h3 className="font-bold text-[1.05rem] text-[var(--ink)]">
                {t(col.titleKey)}
              </h3>
              <p className="text-[0.92rem] text-[var(--muted)] leading-relaxed">
                {t(col.descKey)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab(col.tab)}
              className="btn-link min-h-[48px] text-start self-start"
            >
              <span>{t(col.ctaKey)}</span>
              <DirArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      {!slim && (
        <p className="text-[0.88rem] text-[var(--muted)] leading-relaxed">
          {t('visuals.knowCheckAsk.whoSourceLine')}{' '}
          <a
            href={WHO_SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--primary)] font-semibold underline underline-offset-2 inline-flex items-center gap-1"
          >
            <span>{t('visuals.knowCheckAsk.whoSourceLink')}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </p>
      )}
    </section>
  );
}
