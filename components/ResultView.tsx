'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Ban,
  Calendar,
  ChevronDown,
  Clock,
  Info,
  MessageSquare,
  RefreshCw,
  Search,
  Stethoscope,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSpeech, type SpeechSegment } from '@/hooks/useSpeech';
import type { ClientRequestErrorCode } from '@/lib/apiClient';
import type {
  AppTab,
  MatchSource,
  MedicineEntry,
  SavedMedicine,
  ScanApiResponse,
  SupportedLanguage,
} from '@/types/medicine';
import AnimatedPageIllustration from './AnimatedPageIllustration';
import {
  NoCameraIllustration,
  OfflineIllustration,
} from './EmptyIllustrations';
import SafetyNotice from './SafetyNotice';
import SaveMedicineForm, { type SaveMedicineInput } from './SaveMedicineForm';
import { FullVoiceControl, SectionVoiceButton } from './VoiceButton';
import { DosageFormRow } from './visuals/DosageFormIcon';
import PictogramGrid from './visuals/PictogramGrid';
import ScanReadback from './visuals/ScanReadback';
import StateIllustration from './visuals/StateIllustrations';

const PhotoGuide = dynamic(() => import('./visuals/PhotoGuide'), {
  ssr: false,
});

interface ResultViewProps {
  language: SupportedLanguage;
  isRtl: boolean;
  scanResponse?: ScanApiResponse;
  errorCode?: ClientRequestErrorCode;
  previewUrl?: string | null;
  isDemoSample: boolean;
  isManualLookup: boolean;
  pairResults?: ScanApiResponse[];
  activePairIndex: number;
  onSelectPairIndex: (idx: number) => void;
  savedMedicines: SavedMedicine[];
  storageBlocked: boolean;
  onSaveMedicine: (input: SaveMedicineInput) => void;
  onNavigateTab: (tab: AppTab) => void;
  onResetScan: () => void;
  onJumpToManualSearch: () => void;
  chatEnabled?: boolean;
  onAskAboutMedicine?: (entry: MedicineEntry) => void;
  scanSizeKb?: number | null;
}

const MATCH_SOURCE_KEYS: Record<MatchSource, string> = {
  inn: 'result.matchSourceInn',
  alias: 'result.matchSourceAlias',
  brand: 'result.matchSourceBrand',
  none: 'result.matchSourceBrand',
};

type GuidanceKey =
  | 'purpose'
  | 'howToTake'
  | 'avoid'
  | 'sideEffects'
  | 'seeDoctorIf';

const GUIDANCE_SECTIONS: readonly {
  key: GuidanceKey;
  labelKey: string;
  Icon: typeof Info;
}[] = [
  { key: 'purpose', labelKey: 'result.sectionPurpose', Icon: Info },
  { key: 'howToTake', labelKey: 'result.sectionHowToTake', Icon: Clock },
  { key: 'avoid', labelKey: 'result.sectionAvoid', Icon: Ban },
  {
    key: 'sideEffects',
    labelKey: 'result.sectionSideEffects',
    Icon: AlertCircle,
  },
  {
    key: 'seeDoctorIf',
    labelKey: 'result.sectionSeeDoctor',
    Icon: Stethoscope,
  },
];

const ENGLISH_SECTION_LABELS: Readonly<Record<GuidanceKey, string>> = {
  purpose: 'What it is for',
  howToTake: 'How to take it',
  avoid: 'What to avoid',
  sideEffects: 'Side effects',
  seeDoctorIf: 'See a doctor if',
};

function buildSpeechSegments(
  entry: MedicineEntry,
  lang: SupportedLanguage,
  sectionLabels: Readonly<Record<GuidanceKey, string>>
): SpeechSegment[] {
  const segments: SpeechSegment[] = [
    { sectionId: 'header', text: entry.inn },
  ];
  for (const sec of GUIDANCE_SECTIONS) {
    const label = sectionLabels[sec.key];
    const body = entry[sec.key][lang] || entry[sec.key].en;
    segments.push({
      sectionId: `section-${sec.key}`,
      text: `${label}. ${body}`,
    });
  }
  return segments;
}

export default function ResultView({
  language,
  isRtl,
  scanResponse,
  errorCode,
  previewUrl,
  isDemoSample,
  isManualLookup,
  pairResults,
  activePairIndex,
  onSelectPairIndex,
  savedMedicines,
  storageBlocked,
  onSaveMedicine,
  onNavigateTab,
  onResetScan,
  onJumpToManualSearch,
  chatEnabled = false,
  onAskAboutMedicine,
  scanSizeKb = null,
}: ResultViewProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const speech = useSpeech(language);

  const [openSections, setOpenSections] = useState<Record<GuidanceKey, boolean>>(
    {
      purpose: true,
      howToTake: true,
      avoid: true,
      sideEffects: true,
      seeDoctorIf: true,
    }
  );

  const resultIdentity = errorCode
    ? `err-${errorCode}`
    : `${scanResponse?.status ?? 'none'}-${scanResponse?.entry?.id ?? 'none'}-${activePairIndex}`;

  const stopSpeech = speech.stop;
  useEffect(() => {
    stopSpeech();
    const timer = window.setTimeout(() => {
      headingRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(timer);
  }, [resultIdentity, stopSpeech]);

  const entry = scanResponse?.status === 'matched' ? scanResponse.entry : null;

  const localizedSectionLabels: Record<GuidanceKey, string> = {
    purpose: t('result.sectionPurpose'),
    howToTake: t('result.sectionHowToTake'),
    avoid: t('result.sectionAvoid'),
    sideEffects: t('result.sectionSideEffects'),
    seeDoctorIf: t('result.sectionSeeDoctor'),
  };

  const fullSegments = entry
    ? buildSpeechSegments(entry, language, localizedSectionLabels)
    : [];

  const englishFallbackSegments = entry
    ? buildSpeechSegments(entry, 'en', ENGLISH_SECTION_LABELS)
    : [];

  let liveAnnouncement = '';
  if (errorCode) {
    liveAnnouncement = t('scanner.liveError');
  } else if (scanResponse?.status === 'matched' && entry) {
    liveAnnouncement = t('scanner.liveMatched', { name: entry.inn });
  } else if (scanResponse?.status === 'partial-combo') {
    liveAnnouncement = t('scanner.livePartialCombo');
  } else if (scanResponse?.status === 'unknown') {
    liveAnnouncement = t('scanner.liveUnknown');
  } else if (scanResponse?.status === 'unreadable') {
    liveAnnouncement = t('scanner.liveUnreadable');
  }

  function toggleSection(key: GuidanceKey) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function renderFooterActions(primaryActionLabel: string) {
    return (
      <div className="mt-8 pt-6 border-t border-[var(--border)] space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              speech.stop();
              onResetScan();
            }}
            className="btn-primary"
          >
            <RefreshCw className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{primaryActionLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              speech.stop();
              onJumpToManualSearch();
            }}
            className="btn-secondary"
          >
            <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t('result.goToManualSearch')}</span>
          </button>
        </div>

        <p className="text-[0.95rem] text-[var(--muted)]">
          {t('app.disclaimer')}
        </p>
      </div>
    );
  }

  // 1. Error state
  if (errorCode) {
    const translatedError = t(`errors.${errorCode}`, {
      defaultValue: t('errors.GENERIC'),
    });
    const isWarningOnly =
      errorCode === 'OFFLINE' ||
      errorCode === 'RATE_LIMITED' ||
      errorCode === 'CAMERA_PERMISSION_DENIED';

    return (
      <article className="max-w-4xl">
        <p className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>

        <h1
          ref={headingRef}
          tabIndex={-1}
          className="clinic-h1-inner mb-5 focus:outline-none"
        >
          {t('result.errorHeading')}
        </h1>

        {errorCode === 'CAMERA_PERMISSION_DENIED' && (
          <div className="mb-5 flex items-center gap-4">
            <StateIllustration
              kind="cameraDenied"
              alt={t('visuals.states.cameraDeniedAlt')}
            />
            <NoCameraIllustration />
          </div>
        )}

        {errorCode === 'OFFLINE' && (
          <div className="mb-5 flex items-center gap-4">
            <StateIllustration
              kind="offline"
              alt={t('visuals.states.offlineAlt')}
            />
            <OfflineIllustration />
          </div>
        )}

        <div className="mb-6">
          <SafetyNotice
            variant={isWarningOnly ? 'caution' : 'danger'}
            role="alert"
          >
            <p>{translatedError}</p>
          </SafetyNotice>
        </div>

        {errorCode !== 'OFFLINE' &&
          errorCode !== 'CAMERA_PERMISSION_DENIED' && (
            <PhotoGuide language={language} defaultTab="good" compact />
          )}

        {renderFooterActions(t('result.tryAgain'))}
      </article>
    );
  }

  if (!scanResponse) return null;

  const { extracted, status, matches, expiry } = scanResponse;
  const sourceKind = isDemoSample
    ? 'demo'
    : isManualLookup
      ? 'manual'
      : 'scan';

  // Demo banner + pair switcher
  const demoHeader = isDemoSample ? (
    <div className="mb-6 space-y-4">
      <SafetyNotice
        variant="info"
        title={t('result.demoBannerTitle')}
        role="status"
      >
        <p>{t('result.demoBannerBody')}</p>
      </SafetyNotice>

      {pairResults && pairResults.length > 1 && (
        <div
          role="group"
          aria-label={t('result.pairSwitcherLabel')}
          className="flex flex-wrap gap-2.5"
        >
          {pairResults.map((item, idx) => {
            const active = idx === activePairIndex;
            const medName =
              item.entry?.inn ??
              item.extracted.brandName ??
              item.extracted.ingredients[0]?.name ??
              `#${idx + 1}`;
            return (
              <button
                key={`${medName}-${idx}`}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectPairIndex(idx)}
                className={`min-h-[48px] px-4 py-2 rounded-[var(--r-control)] border font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-tint)]'
                }`}
              >
                {t('result.pairMedicineLabel', {
                  index: idx + 1,
                  name: medName,
                })}
              </button>
            );
          })}
        </div>
      )}
    </div>
  ) : null;

  // 2. Unreadable state
  if (status === 'unreadable') {
    return (
      <article className="max-w-4xl">
        <p className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>
        {demoHeader}

        <div className="mb-5 flex items-center gap-4">
          <StateIllustration
            kind="unreadable"
            alt={t('visuals.states.unreadableAlt')}
          />
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="clinic-h1-inner focus:outline-none"
          >
            {t('result.unreadableHeading')}
          </h1>
        </div>

        <div className="mb-6">
          <SafetyNotice variant="caution" role="alert">
            <p className="mb-3">{t('result.unreadableBody')}</p>
            <ul className="list-disc ps-5 space-y-1.5">
              <li>{t('result.retakeTip1')}</li>
              <li>{t('result.retakeTip2')}</li>
              <li>{t('result.retakeTip3')}</li>
            </ul>
          </SafetyNotice>
        </div>

        <PhotoGuide language={language} defaultTab="blurry" compact />

        {renderFooterActions(t('result.retakePhoto'))}
      </article>
    );
  }

  // 3. Partial-combo state (safety rule: never show partial guidance as complete)
  if (status === 'partial-combo') {
    const recognized = matches.filter((m) => m.matched);
    const unrecognized = matches.filter((m) => !m.matched);

    return (
      <article className="max-w-4xl">
        <p className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>
        {demoHeader}

        <h1
          ref={headingRef}
          tabIndex={-1}
          className="clinic-h1-inner mb-5 focus:outline-none"
        >
          {t('result.partialComboHeading')}
        </h1>

        <div className="mb-6">
          <SafetyNotice variant="danger" role="alert">
            <p>{t('result.partialComboBody')}</p>
          </SafetyNotice>
        </div>

        <ScanReadback
          extracted={extracted}
          source={sourceKind}
          previewUrl={previewUrl}
          onRescan={onResetScan}
        />

        <div className="grid gap-6 md:grid-cols-2 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5">
          <div>
            <h2 className="clinic-label text-[var(--primary)] mb-3">
              {t('result.recognizedHeading')}
            </h2>
            <ul className="space-y-2">
              {recognized.map((item, idx) => (
                <li
                  key={`rec-${idx}`}
                  className="clinic-body flex flex-wrap items-baseline gap-2"
                >
                  <span className="font-semibold">
                    {item.inn ?? item.inputName}
                  </span>
                  {item.strength && (
                    <span className="clinic-mono text-[0.92rem] text-[var(--muted)]">
                      {item.strength}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="clinic-label text-[var(--danger-ink)] mb-3">
              {t('result.unrecognizedHeading')}
            </h2>
            <ul className="space-y-2">
              {unrecognized.map((item, idx) => (
                <li
                  key={`unrec-${idx}`}
                  className="clinic-body flex flex-wrap items-baseline gap-2"
                >
                  <span className="font-semibold">{item.inputName}</span>
                  {item.strength && (
                    <span className="clinic-mono text-[0.92rem] text-[var(--muted)]">
                      {item.strength}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {renderFooterActions(t('result.scanAnother'))}
      </article>
    );
  }

  // 4. Unknown medicine state
  if (status === 'unknown' || !entry) {
    return (
      <article className="max-w-4xl">
        <p className="sr-only" role="status" aria-live="polite">
          {liveAnnouncement}
        </p>
        {demoHeader}

        <div className="mb-5 flex items-center gap-4">
          <StateIllustration
            kind="notFound"
            alt={t('visuals.states.notFoundAlt')}
          />
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="clinic-h1-inner focus:outline-none"
          >
            {t('result.unknownHeading')}
          </h1>
        </div>

        <div className="mb-6">
          <SafetyNotice variant="caution" role="alert">
            <p>{t('result.unknownBody')}</p>
          </SafetyNotice>
        </div>

        <ScanReadback
          extracted={extracted}
          source={sourceKind}
          previewUrl={previewUrl}
          onRescan={onResetScan}
        />

        {renderFooterActions(t('result.scanAnother'))}
      </article>
    );
  }

  // 5. Matched medicine leaflet
  const matchedIngredient = matches.find((m) => m.matched);
  const printedStrength =
    extracted.strengthRaw ?? matchedIngredient?.strength ?? null;
  const isTranslationUnreviewed = !entry.translationReviewed[language];
  const showSideBySideEnglish = isTranslationUnreviewed && language !== 'en';

  const expiryNoticeConfig =
    expiry.status === 'expired'
      ? {
          variant: 'danger' as const,
          title: t('result.expiryExpiredTitle'),
          body: t('result.expiryExpiredBody'),
        }
      : expiry.status === 'expiring-soon'
        ? {
            variant: 'caution' as const,
            title: t('result.expirySoonTitle'),
            body: t('result.expirySoonBody'),
          }
        : expiry.status === 'ok'
          ? {
              variant: 'safe' as const,
              title: t('result.expiryOkTitle'),
              body: t('result.expiryOkBody'),
            }
          : {
              variant: 'caution' as const,
              title: t('result.expiryUnknownTitle'),
              body: t('result.expiryUnknownBody'),
            };

  return (
    <article className="max-w-4xl">
      <p className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </p>

      {demoHeader}

      {/* Mint Medicine Leaflet Header Band */}
      <header className="bg-[var(--surface-tint)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 sm:p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-2.5">
              {isManualLookup && (
                <span className="clinic-label text-[var(--primary)]">
                  {t('result.manualLookupLabel')}
                </span>
              )}
              {matchedIngredient && (
                <span className="clinic-label text-[var(--muted)]">
                  {t('result.matchedVia', {
                    source: t(MATCH_SOURCE_KEYS[matchedIngredient.matchedBy]),
                  })}
                </span>
              )}
              <span className="clinic-mono text-[0.9rem] font-semibold px-2.5 py-0.5 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)]">
                {t('result.atcLabel')}: {entry.atcCode}
              </span>
            </div>

            <div className="flex items-center gap-3 mb-2">
              {!isManualLookup && (
                <StateIllustration
                  kind="scanSuccess"
                  alt={t('visuals.states.scanSuccessAlt')}
                />
              )}
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="clinic-h1-inner break-words focus:outline-none"
              >
                {entry.inn}
              </h1>
            </div>
          </div>

          <AnimatedPageIllustration
            variant="result"
            size="compact"
            className="mx-auto md:mx-0"
          />
        </div>

        <dl className="grid gap-y-3 gap-x-6 sm:grid-cols-3 pt-4 border-t border-[var(--border)] mb-5">
          {extracted.brandName && (
            <div>
              <dt className="clinic-label text-[0.76rem] mb-0.5">
                {t('result.brandPrinted')}
              </dt>
              <dd className="clinic-body font-semibold break-words">
                {extracted.brandName}
              </dd>
            </div>
          )}

          {printedStrength && (
            <div>
              <dt className="clinic-label text-[0.76rem] mb-0.5">
                {t('result.strengthPrinted')}
              </dt>
              <dd className="clinic-mono text-[1.05rem] font-semibold">
                {printedStrength}
              </dd>
            </div>
          )}

          {entry.sources.length > 0 && (
            <div>
              <dt className="clinic-label text-[0.76rem] mb-0.5">
                {t('result.sourcesLabel')}
              </dt>
              <dd className="text-[0.95rem] text-[var(--ink)]">
                {entry.sources.join(' · ')}
              </dd>
            </div>
          )}
        </dl>

        {/* Full-card voice playback button */}
        <FullVoiceControl
          speech={speech}
          language={language}
          segments={fullSegments}
          englishFallbackSegments={englishFallbackSegments}
        />

        {/* Generic dosage form illustrations + disclaimer */}
        <DosageFormRow forms={entry.forms} />
      </header>

      {/* What we read verification panel */}
      <ScanReadback
        extracted={extracted}
        source={sourceKind}
        previewUrl={previewUrl}
        onRescan={onResetScan}
      />

      {/* At-a-glance row: What it is for + Expiry */}
      <div
        className={`grid grid-cols-1 ${
          isManualLookup ? '' : 'md:grid-cols-2'
        } gap-4 mb-6`}
      >
        <section
          aria-labelledby="guidance-purpose"
          data-speaking={
            speech.activeSectionId === 'section-purpose' ? 'true' : 'false'
          }
          className="leaflet-card clinic-cq p-5 flex flex-col justify-between gap-3"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Info
                  className="w-5 h-5 shrink-0 text-[var(--primary)]"
                  aria-hidden="true"
                />
                <h2 id="guidance-purpose" className="clinic-h3 break-words">
                  {t('result.sectionPurpose')}
                </h2>
              </div>

              <SectionVoiceButton
                speech={speech}
                sectionId="section-purpose"
                sectionLabel={t('result.sectionPurpose')}
                text={`${t('result.sectionPurpose')}. ${
                  entry.purpose[language] || entry.purpose.en
                }`}
              />
            </div>

            {showSideBySideEnglish ? (
              <div className="space-y-3">
                <p className="clinic-body break-words">
                  {entry.purpose[language] || entry.purpose.en}
                </p>
                <div
                  lang="en"
                  dir="ltr"
                  className="pt-3 border-t border-[var(--border)] text-start"
                >
                  <p className="clinic-label text-[0.74rem] mb-1 text-[var(--muted)]">
                    {t('safety.englishReferenceLabel')}
                  </p>
                  <p className="text-[0.95rem] text-[var(--muted)] leading-relaxed break-words">
                    {entry.purpose.en}
                  </p>
                </div>
              </div>
            ) : (
              <p className="clinic-body break-words">
                {entry.purpose[language] || entry.purpose.en}
              </p>
            )}
          </div>
        </section>

        {!isManualLookup && (
          <section
            aria-labelledby="result-expiry-heading"
            className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Calendar
                  className="w-5 h-5 shrink-0 text-[var(--primary)]"
                  aria-hidden="true"
                />
                <h2 id="result-expiry-heading" className="clinic-h3">
                  {t('result.expiryHeading')}
                </h2>
              </div>

              <dl className="flex flex-wrap gap-x-5 gap-y-2">
                <div>
                  <dt className="clinic-label text-[0.74rem]">
                    {t('result.expiryRawLabel')}
                  </dt>
                  <dd className="clinic-mono text-[0.95rem] font-semibold">
                    {expiry.raw ?? t('result.expiryNotPrinted')}
                  </dd>
                </div>
                <div>
                  <dt className="clinic-label text-[0.74rem]">
                    {t('result.expiryParsedLabel')}
                  </dt>
                  <dd className="clinic-mono text-[0.95rem] font-semibold">
                    {expiry.iso ?? t('result.expiryUnparsed')}
                  </dd>
                </div>
              </dl>
            </div>

            <SafetyNotice
              variant={expiryNoticeConfig.variant}
              title={expiryNoticeConfig.title}
              role={expiry.status === 'expired' ? 'alert' : 'status'}
            >
              <p>{expiryNoticeConfig.body}</p>
            </SafetyNotice>
          </section>
        )}
      </div>

      {/* Safety notices: unverified clinical entry + unreviewed translation */}
      <div className="space-y-3 mb-6">
        {!entry.verified && (
          <SafetyNotice variant="caution" role="note">
            <p>{t('safety.unverifiedEntry')}</p>
          </SafetyNotice>
        )}

        {showSideBySideEnglish && (
          <SafetyNotice variant="caution" role="note">
            <p>{t('safety.unreviewedTranslation')}</p>
          </SafetyNotice>
        )}
      </div>

      {/* Grounded Instruction Pictograms */}
      <PictogramGrid
        icons={entry.instructionIcons}
        visualsReviewed={entry.visualsReviewed}
        speech={speech}
      />

      {/* Expandable Modern Clinic Leaflet Cards (remaining 4 guidance sections) */}
      <div className="space-y-4">
        {GUIDANCE_SECTIONS.filter((sec) => sec.key !== 'purpose').map(
          ({ key, labelKey, Icon }) => {
            const sectionTitle = t(labelKey);
            const activeText = entry[key][language] || entry[key].en;
            const englishText = entry[key].en;
            const sectionId = `section-${key}`;
            const isSpeakingThis = speech.activeSectionId === sectionId;
            const isOpen = openSections[key] || isSpeakingThis;

            return (
              <section
                key={key}
              aria-labelledby={`guidance-${key}`}
              data-speaking={isSpeakingThis ? 'true' : 'false'}
              className="leaflet-card clinic-cq"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`leaflet-body-${key}`}
                  onClick={() => toggleSection(key)}
                  className="flex-1 min-w-0 min-h-[48px] flex items-center gap-3 text-start cursor-pointer"
                >
                  <Icon
                    className="w-5 h-5 shrink-0 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                  <h2
                    id={`guidance-${key}`}
                    className="clinic-h3 break-words flex-1"
                  >
                    {sectionTitle}
                  </h2>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[var(--muted)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <SectionVoiceButton
                  speech={speech}
                  sectionId={sectionId}
                  sectionLabel={sectionTitle}
                  text={`${sectionTitle}. ${activeText}`}
                />
              </div>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`leaflet-body-${key}`}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, height: 0 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, height: 'auto' }
                    }
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, height: 0 }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0.14 : 0.24,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 pt-2 border-t border-[var(--border)]">
                      {showSideBySideEnglish ? (
                        <div className="translation-pair-grid">
                          <p className="clinic-body break-words">{activeText}</p>
                          <div
                            lang="en"
                            dir="ltr"
                            className="pt-4 border-t border-[var(--border)] [@container(min-width:620px)]:pt-0 [@container(min-width:620px)]:border-t-0 [@container(min-width:620px)]:border-s [@container(min-width:620px)]:ps-5 text-start"
                          >
                            <p className="clinic-label text-[0.76rem] mb-1.5 text-[var(--muted)]">
                              {t('safety.englishReferenceLabel')}
                            </p>
                            <p className="text-[0.98rem] text-[var(--muted)] leading-relaxed break-words">
                              {englishText}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="clinic-body max-w-3xl break-words">
                          {activeText}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      {/* Quick Action: Ask about this medicine */}
      {scanSizeKb !== null && (
        <p className="clinic-mono text-[0.86rem] text-[var(--muted)]">
          {t('lowData.dataUsed', { kb: scanSizeKb })}
        </p>
      )}

      {chatEnabled && onAskAboutMedicine && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onAskAboutMedicine(entry)}
            className="btn-secondary min-h-[48px] px-4 text-[0.92rem]"
          >
            <MessageSquare
              className="w-4 h-4 shrink-0 text-[var(--primary)]"
              aria-hidden="true"
            />
            <span>{t('result.askAboutMedicine')}</span>
          </button>
        </div>
      )}

      {/* Save to My Medicines form */}
      <SaveMedicineForm
        key={`${entry.id}-${printedStrength ?? ''}-${activePairIndex}`}
        entry={entry}
        brandLabel={extracted.brandName}
        strength={printedStrength}
        expiryRaw={expiry.raw}
        expiryISO={expiry.iso}
        savedMedicines={savedMedicines}
        storageBlocked={storageBlocked}
        isRtl={isRtl}
        onSaveMedicine={onSaveMedicine}
        onNavigateTab={onNavigateTab}
      />

      {renderFooterActions(t('result.scanAnother'))}
    </article>
  );
}
