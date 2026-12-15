'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  PhoneCall,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import evalResults from '@/evals/results.json';
import type { AppTab, SupportedLanguage } from '@/types/medicine';
import AnimatedPageIllustration from './AnimatedPageIllustration';
import AppFooter from './AppFooter';
import ConfirmDialog from './ConfirmDialog';
import SafetyNotice from './SafetyNotice';
import ScrollReveal from './ScrollReveal';

const LabelAnatomy = dynamic(() => import('./visuals/LabelAnatomy'), {
  ssr: false,
});
const KnowCheckAsk = dynamic(() => import('./visuals/KnowCheckAsk'));

interface AboutViewProps {
  language: SupportedLanguage;
  isRtl: boolean;
  savedCount: number;
  chatEnabled?: boolean;
  onShowTour?: () => void;
  onClearAllData: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

export default function AboutView({
  language,
  isRtl,
  savedCount,
  chatEnabled = false,
  onShowTour,
  onClearAllData,
  onNavigateTab,
}: AboutViewProps) {
  const { t } = useTranslation();
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  function handleConfirmClear() {
    onClearAllData();
    setConfirmOpen(false);
    setClearedNotice(true);
  }

  return (
    <div className="clinic-container pt-8 md:pt-12 pb-6">
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="min-w-0 max-w-2xl">
          <p className="clinic-label text-[var(--primary)] mb-2">
            {t('about.label')}
          </p>
          <h1 className="clinic-h1-inner mb-3 break-words">
            {t('about.headline')}
          </h1>
          <p className="clinic-muted">{t('about.intro')}</p>
        </div>
        <AnimatedPageIllustration
          variant="about"
          size="banner"
          className="mx-auto md:mx-0"
        />
      </header>

      <div className="max-w-4xl space-y-8">
        {/* Privacy (info) & Counterfeit (caution) semantic blocks */}
        <section
          aria-label={t('about.privacyHeading')}
          className="grid gap-4 md:grid-cols-2"
        >
          <SafetyNotice
            variant="info"
            title={t('about.privacyHeading')}
            role="note"
          >
            <p>{t('about.privacyBody')}</p>
          </SafetyNotice>

          <SafetyNotice
            variant="caution"
            title={t('about.authenticityHeading')}
            role="note"
          >
            <p>{t('about.authenticityBody')}</p>
          </SafetyNotice>
        </section>

        {/* Know Check Ask WHO Medication Without Harm */}
        <ScrollReveal>
          <KnowCheckAsk
            isRtl={isRtl}
            chatEnabled={chatEnabled}
            onNavigateTab={onNavigateTab}
          />
        </ScrollReveal>

        {/* Interactive Label Anatomy diagram */}
        <ScrollReveal>
          <LabelAnatomy
            id="about-label-anatomy"
            language={language}
            isRtl={isRtl}
          />
        </ScrollReveal>

        {/* Clinical & verification limits */}
        <ScrollReveal>
          <section
            aria-labelledby="about-clinical-heading"
            className="pt-6 border-t border-[var(--border)]"
          >
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle
                className="w-6 h-6 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <h2 id="about-clinical-heading" className="clinic-h2">
                {t('about.clinicalHeading')}
              </h2>
            </div>
            <p className="clinic-body max-w-3xl">{t('about.clinicalBody')}</p>
          </section>
        </ScrollReveal>

        {/* Global emergency wording */}
        <ScrollReveal>
          <section
            aria-labelledby="about-emergency-heading"
            className="pt-6 border-t border-[var(--border)]"
          >
            <div className="flex items-center gap-3 mb-3">
              <PhoneCall
                className="w-6 h-6 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <h2 id="about-emergency-heading" className="clinic-h2">
                {t('about.emergencyHeading')}
              </h2>
            </div>
            <p className="clinic-body max-w-3xl">{t('about.emergencyBody')}</p>
          </section>
        </ScrollReveal>

        {/* Accuracy and testing (build-time evals/results.json) */}
        {evalResults?.matcher && (
          <ScrollReveal>
            <section
              aria-labelledby="about-accuracy-heading"
              className="pt-6 border-t border-[var(--border)] space-y-4"
            >
              <h2 id="about-accuracy-heading" className="clinic-h2">
                {t('about.accuracy.heading')}
              </h2>
              <p className="clinic-body max-w-3xl">
                {t('about.accuracy.intro', {
                  photos: evalResults.realPhotoTrials?.count ?? 0,
                })}
              </p>

              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-4 sm:p-5 overflow-x-auto max-w-3xl">
                <table className="clinic-table">
                  <caption className="text-start text-[0.92rem] text-[var(--muted)] mb-3">
                    {t('about.accuracy.tableCaption')}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col" className="clinic-label">
                        {t('about.accuracy.colMetric')}
                      </th>
                      <th scope="col" className="clinic-label">
                        {t('about.accuracy.colValue')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="font-semibold text-[var(--ink)]">
                        {t('about.accuracy.testCases')}
                      </td>
                      <td className="clinic-mono">
                        {evalResults.matcher.totalCases}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold text-[var(--ink)]">
                        {t('about.accuracy.correctStatusRate')}
                      </td>
                      <td className="clinic-mono">
                        {evalResults.matcher.correctStatusRate}%
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold text-[var(--ink)]">
                        {t('about.accuracy.wrongMatchCount')}
                      </td>
                      <td className="clinic-mono">
                        {evalResults.matcher.wrongMatchCount}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold text-[var(--ink)]">
                        {t('about.accuracy.falseSafeCount')}
                      </td>
                      <td className="clinic-mono">
                        {evalResults.matcher.falseSafeCount}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold text-[var(--ink)]">
                        {t('about.accuracy.realPhotoTrials')}
                      </td>
                      <td className="clinic-mono">
                        {evalResults.realPhotoTrials?.count ?? 0}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold text-[var(--ink)]">
                        {t('about.accuracy.lastRun')}
                      </td>
                      <td className="clinic-mono">
                        {String(evalResults.runAt).slice(0, 10)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* Reference frameworks */}
        <ScrollReveal>
          <section
            aria-labelledby="about-sources-heading"
            className="pt-6 border-t border-[var(--border)]"
          >
            <div className="flex items-center gap-3 mb-3">
              <BookOpen
                className="w-6 h-6 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <h2 id="about-sources-heading" className="clinic-h2">
                {t('about.sourcesHeading')}
              </h2>
            </div>
            <p className="clinic-body max-w-3xl">{t('about.sourcesBody')}</p>
          </section>
        </ScrollReveal>

        {/* Clear all on-device data via Portal ConfirmDialog */}
        <ScrollReveal>
          <section
            aria-labelledby="about-clear-data-heading"
            className="pt-6 border-t border-[var(--border)] space-y-4"
          >
            <div className="flex items-center gap-3">
              <Trash2
                className="w-6 h-6 shrink-0 text-[var(--danger-ink)]"
                aria-hidden="true"
              />
              <h2 id="about-clear-data-heading" className="clinic-h2">
                {t('about.clearDataHeading')}
              </h2>
            </div>
            <p className="clinic-body max-w-3xl">{t('about.clearDataBody')}</p>

            <div>
              <button
                type="button"
                onClick={() => {
                  setClearedNotice(false);
                  setConfirmOpen(true);
                }}
                className="btn-danger"
              >
                <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('about.clearDataCta')}</span>
                {savedCount > 0 && (
                  <span className="clinic-mono text-[0.95rem]">
                    ({savedCount})
                  </span>
                )}
              </button>
            </div>

            <div aria-live="polite" className="min-h-[24px]">
              {clearedNotice && (
                <SafetyNotice variant="safe" compact>
                  {t('about.clearDataSuccess')}
                </SafetyNotice>
              )}
            </div>
          </section>
        </ScrollReveal>

        {/* Opaque semantic safety notice legend (all 4 variants) */}
        <ScrollReveal>
          <section
            aria-labelledby="about-signals-heading"
            className="pt-6 border-t border-[var(--border)]"
          >
            <h2 id="about-signals-heading" className="clinic-h2 mb-4">
              {t('safety.signalsHeading')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <SafetyNotice variant="danger">
                {t('safety.dangerExample')}
              </SafetyNotice>
              <SafetyNotice variant="caution">
                {t('safety.cautionExample')}
              </SafetyNotice>
              <SafetyNotice variant="safe">
                {t('safety.safeExample')}
              </SafetyNotice>
              <SafetyNotice variant="info">
                {t('about.privacyBody')}
              </SafetyNotice>
            </div>
          </section>
        </ScrollReveal>

        <div className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('scan')}
            className="btn-secondary"
          >
            <span>{t('about.backToScan')}</span>
            <DirArrow className="w-5 h-5 shrink-0" aria-hidden="true" />
          </button>

          {onShowTour && (
            <button
              type="button"
              onClick={onShowTour}
              className="btn-secondary min-h-[48px]"
            >
              {t('visuals.tour.showAgain')}
            </button>
          )}
        </div>
      </div>

      {/* Portal Confirmation Modal for clearing all local data */}
      <ConfirmDialog
        open={confirmOpen}
        title={t('about.clearDataHeading')}
        description={t('about.clearDataConfirmPrompt')}
        confirmLabel={t('about.clearDataConfirmCta')}
        cancelLabel={t('medicines.cancel')}
        onConfirm={handleConfirmClear}
        onClose={() => setConfirmOpen(false)}
      />

      <AppFooter isRtl={isRtl} onNavigateTab={onNavigateTab} />
    </div>
  );
}
