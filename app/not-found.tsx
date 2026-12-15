'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { I18nextProvider, useTranslation } from 'react-i18next';
import AnimatedPageIllustration from '@/components/AnimatedPageIllustration';
import i18n, {
  applyDocumentLanguage,
  detectBrowserLanguage,
  normalizeLanguage,
} from '@/i18n/config';

function NotFoundView() {
  const { t } = useTranslation();

  useEffect(() => {
    const detected = detectBrowserLanguage();
    applyDocumentLanguage(detected);
    if (detected !== normalizeLanguage(i18n.language)) {
      void i18n.changeLanguage(detected);
    }
  }, []);

  return (
    <main className="min-h-[100dvh] bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-6 sm:p-8 text-center">
        <div className="flex justify-center mb-5">
          <AnimatedPageIllustration variant="notFound" size="compact" />
        </div>
        <p className="clinic-mono text-[0.95rem] font-bold text-[var(--primary)] mb-2">
          404
        </p>
        <h1 className="clinic-h1-inner mb-3">{t('notFound.title')}</h1>
        <p className="clinic-muted mb-6">{t('notFound.body')}</p>
        <Link href="/" className="btn-primary inline-flex">
          {t('notFound.backCta')}
        </Link>
      </div>
    </main>
  );
}

export default function NotFound() {
  return (
    <I18nextProvider i18n={i18n}>
      <NotFoundView />
    </I18nextProvider>
  );
}
