'use client';

import { ArrowLeft, ArrowRight, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { dispatchOpenDisclaimer } from '@/lib/consent';
import type { AppTab } from '@/types/medicine';

interface AppFooterProps {
  isRtl: boolean;
  onNavigateTab: (tab: AppTab) => void;
}

export default function AppFooter({ isRtl, onNavigateTab }: AppFooterProps) {
  const { t } = useTranslation();
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <footer className="mt-14 pt-6 pb-8 border-t border-[var(--border)]">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <p className="text-[0.95rem] text-[var(--muted)] max-w-2xl leading-relaxed">
          {t('app.disclaimer')}
        </p>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0">
          <button
            type="button"
            onClick={dispatchOpenDisclaimer}
            className="btn-link text-start shrink-0"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('legal.disclaimer.openButton')}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('about')}
            className="btn-link text-start shrink-0"
          >
            <span>{t('app.counterfeitFooterLink')}</span>
            <DirArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
