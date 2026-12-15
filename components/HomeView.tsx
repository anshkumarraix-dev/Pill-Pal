'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Download, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  ClientApiError,
  postDemoSample,
  postScanImage,
  postScanMultiImage,
  type ClientRequestErrorCode,
} from '@/lib/apiClient';
import type { DemoSampleId } from '@/server/demoSamples';
import type {
  AppTab,
  MedicineEntry,
  MultiScanApiResponse,
  SavedMedicine,
  ScanApiResponse,
  SupportedLanguage,
} from '@/types/medicine';
import AppFooter from './AppFooter';
import { ResultSkeleton } from './ClinicSkeleton';
import ManualSearch from './ManualSearch';
import MultiScanResultView from './MultiScanResultView';
import ResultView from './ResultView';
import ScannerPanel from './ScannerPanel';
import ScrollReveal from './ScrollReveal';
import type { SaveMedicineInput } from './SaveMedicineForm';

const HowItWorksScenes = dynamic(() => import('./visuals/HowItWorksScenes'));
const KnowCheckAsk = dynamic(() => import('./visuals/KnowCheckAsk'));

interface HomeViewProps {
  language: SupportedLanguage;
  isRtl: boolean;
  isOffline: boolean;
  onNetworkOffline?: () => void;
  medicines: MedicineEntry[];
  savedMedicines: SavedMedicine[];
  storageBlocked: boolean;
  onSaveMedicine: (input: SaveMedicineInput) => void;
  onNavigateTab: (tab: AppTab) => void;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  chatEnabled?: boolean;
  onAskAboutMedicine?: (entry: MedicineEntry) => void;
  requestedMedicine?: MedicineEntry | null;
  onConsumeRequestedMedicine?: () => void;
}

type HomeScanState =
  | { kind: 'idle' }
  | { kind: 'scanning' }
  | {
      kind: 'result';
      response: ScanApiResponse;
      isDemoSample: boolean;
      isManualLookup: boolean;
      pairResults?: ScanApiResponse[];
      activePairIndex: number;
    }
  | {
      kind: 'multi-result';
      response: MultiScanApiResponse;
    }
  | { kind: 'error'; errorCode: ClientRequestErrorCode };

function buildManualLookupResponse(entry: MedicineEntry): ScanApiResponse {
  return {
    extracted: {
      brandName: null,
      ingredients: [{ name: entry.inn, strength: null }],
      strengthRaw: null,
      expiryRaw: null,
      detectedLanguage: null,
      legibility: 'clear',
    },
    status: 'matched',
    matches: [
      {
        inputName: entry.inn,
        normalized: entry.inn.toLowerCase(),
        strength: null,
        matched: true,
        medicineId: entry.id,
        inn: entry.inn,
        confidence: 1,
        matchedBy: 'inn',
      },
    ],
    entry,
    expiry: {
      raw: null,
      iso: null,
      status: 'unknown',
    },
  };
}

function revokeIfBlob(url: string | null) {
  if (url && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore revoke errors.
    }
  }
}

export default function HomeView({
  language,
  isRtl,
  isOffline,
  onNetworkOffline,
  medicines,
  savedMedicines,
  storageBlocked,
  onSaveMedicine,
  onNavigateTab,
  onChangeLanguage,
  chatEnabled = false,
  onAskAboutMedicine,
  requestedMedicine,
  onConsumeRequestedMedicine,
}: HomeViewProps) {
  const { t } = useTranslation();
  const [scanState, setScanState] = useState<HomeScanState>({ kind: 'idle' });
  const [scanMode, setScanMode] = useState<'single' | 'multi'>('single');
  const [lastScanSizeKb, setLastScanSizeKb] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<
    (Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }) | null
  >(null);
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [isIosDevice, setIsIosDevice] = useState(false);
  const manualSearchInputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);
  const previewRef = useRef<string | null>(null);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed =
        window.localStorage.getItem('pillpal_install_hint_dismissed_v1') === '1';
    } catch {
      dismissed = false;
    }
    if (dismissed) return;

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const ios =
      /iP(ad|hone|od)/.test(ua) ||
      (typeof navigator !== 'undefined' &&
        navigator.platform === 'MacIntel' &&
        navigator.maxTouchPoints > 1);
    const timer = window.setTimeout(() => {
      setIsIosDevice(ios);
      if (ios) setShowInstallHint(true);
    }, 0);

    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setInstallPromptEvent(
        e as Event & {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: string }>;
        }
      );
      setShowInstallHint(true);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
    };
  }, []);

  function dismissInstallHint() {
    setShowInstallHint(false);
    try {
      window.localStorage.setItem('pillpal_install_hint_dismissed_v1', '1');
    } catch {
      // Ignore storage errors.
    }
  }

  function updatePreview(nextUrl: string | null) {
    if (previewRef.current && previewRef.current !== nextUrl) {
      revokeIfBlob(previewRef.current);
    }
    previewRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  }

  useEffect(() => {
    if (!requestedMedicine) return;
    const timer = window.setTimeout(() => {
      setScanState({
        kind: 'result',
        response: buildManualLookupResponse(requestedMedicine),
        isDemoSample: false,
        isManualLookup: true,
        activePairIndex: 0,
      });
      onConsumeRequestedMedicine?.();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [requestedMedicine, onConsumeRequestedMedicine]);

  useEffect(() => {
    return () => {
      revokeIfBlob(previewRef.current);
      previewRef.current = null;
    };
  }, []);

  async function handleSubmitImage(payload: {
    imageBase64: string;
    mimeType: 'image/jpeg';
    previewUrl?: string;
    requestSizeKb: number;
  }) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLastScanSizeKb(payload.requestSizeKb);
    updatePreview(payload.previewUrl ?? null);
    setScanState({ kind: 'scanning' });

    try {
      if (scanMode === 'multi') {
        const response = await postScanMultiImage(
          payload.imageBase64,
          payload.mimeType
        );
        setScanState({
          kind: 'multi-result',
          response,
        });
      } else {
        const response = await postScanImage(
          payload.imageBase64,
          payload.mimeType
        );
        setScanState({
          kind: 'result',
          response,
          isDemoSample: false,
          isManualLookup: false,
          activePairIndex: 0,
        });
      }
    } catch (err) {
      updatePreview(null);
      const code: ClientRequestErrorCode =
        err instanceof ClientApiError ? err.code : 'UPSTREAM_ERROR';
      if (code === 'OFFLINE' || code === 'NETWORK_ERROR') {
        onNetworkOffline?.();
      }
      setScanState({ kind: 'error', errorCode: code });
    } finally {
      inFlightRef.current = false;
    }
  }

  async function handleSelectDemoSample(sampleId: DemoSampleId) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    updatePreview(null);
    setScanState({ kind: 'scanning' });

    try {
      const result = await postDemoSample(sampleId);
      setScanState({
        kind: 'result',
        response: result.primary,
        isDemoSample: true,
        isManualLookup: false,
        pairResults: result.pair,
        activePairIndex: 0,
      });
    } catch (err) {
      const code: ClientRequestErrorCode =
        err instanceof ClientApiError ? err.code : 'UPSTREAM_ERROR';
      setScanState({ kind: 'error', errorCode: code });
    } finally {
      inFlightRef.current = false;
    }
  }

  function handleSelectManualMedicine(entry: MedicineEntry) {
    updatePreview(null);
    setScanState({
      kind: 'result',
      response: buildManualLookupResponse(entry),
      isDemoSample: false,
      isManualLookup: true,
      activePairIndex: 0,
    });
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function handleSelectPairIndex(nextIndex: number) {
    setScanState((prev) => {
      if (prev.kind !== 'result' || !prev.pairResults) return prev;
      const target = prev.pairResults[nextIndex];
      if (!target) return prev;
      return {
        ...prev,
        response: target,
        activePairIndex: nextIndex,
      };
    });
  }

  function handleResetScan() {
    updatePreview(null);
    setScanState({ kind: 'idle' });
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function handleJumpToManualSearch() {
    updatePreview(null);
    setScanState({ kind: 'idle' });
    window.setTimeout(() => {
      const section = document.getElementById('pillpal-manual-search');
      const reduced = window.matchMedia?.(
        '(prefers-reduced-motion: reduce)'
      ).matches;
      section?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });
      manualSearchInputRef.current?.focus();
    }, 60);
  }

  const showingResultOrError =
    scanState.kind === 'result' || scanState.kind === 'error';

  return (
    <div className="clinic-container pt-8 md:pt-12 pb-6">
      {scanState.kind === 'scanning' ? (
        <ResultSkeleton />
      ) : scanState.kind === 'multi-result' ? (
        <>
          <MultiScanResultView
            language={language}
            isRtl={isRtl}
            response={scanState.response}
            medicinesCatalog={medicines}
            savedMedicines={savedMedicines}
            storageBlocked={storageBlocked}
            onSaveMedicine={onSaveMedicine}
            onOpenMedicine={(entry, item) => {
              setScanState({
                kind: 'result',
                response: {
                  extracted: item.extracted,
                  status: item.status,
                  matches: item.matches,
                  entry,
                  expiry: item.expiry,
                },
                isDemoSample: false,
                isManualLookup: false,
                activePairIndex: 0,
              });
            }}
            onJumpToManualSearch={handleJumpToManualSearch}
            onResetScan={handleResetScan}
            onNavigateTab={onNavigateTab}
            scanSizeKb={lastScanSizeKb}
          />
          <AppFooter isRtl={isRtl} onNavigateTab={onNavigateTab} />
        </>
      ) : showingResultOrError ? (
        <>
          <ResultView
            language={language}
            isRtl={isRtl}
            scanResponse={
              scanState.kind === 'result' ? scanState.response : undefined
            }
            errorCode={
              scanState.kind === 'error' ? scanState.errorCode : undefined
            }
            previewUrl={previewUrl}
            isDemoSample={
              scanState.kind === 'result' ? scanState.isDemoSample : false
            }
            isManualLookup={
              scanState.kind === 'result' ? scanState.isManualLookup : false
            }
            pairResults={
              scanState.kind === 'result' ? scanState.pairResults : undefined
            }
            activePairIndex={
              scanState.kind === 'result' ? scanState.activePairIndex : 0
            }
            onSelectPairIndex={handleSelectPairIndex}
            savedMedicines={savedMedicines}
            storageBlocked={storageBlocked}
            onSaveMedicine={onSaveMedicine}
            onNavigateTab={onNavigateTab}
            onResetScan={handleResetScan}
            onJumpToManualSearch={handleJumpToManualSearch}
            chatEnabled={chatEnabled}
            onAskAboutMedicine={onAskAboutMedicine}
            scanSizeKb={
              scanState.kind === 'result' && !scanState.isDemoSample && !scanState.isManualLookup
                ? lastScanSizeKb
                : null
            }
          />
          <AppFooter isRtl={isRtl} onNavigateTab={onNavigateTab} />
        </>
      ) : (
        <>
          {showInstallHint && (
            <div
              role="status"
              className="mb-6 p-3.5 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Download className="w-5 h-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                <p className="text-[0.92rem] font-medium text-[var(--ink)]">
                  {installPromptEvent
                    ? t('pwa.installHintAndroid')
                    : isIosDevice
                      ? t('pwa.installHintIos')
                      : t('pwa.installHintAndroid')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {installPromptEvent && (
                  <button
                    type="button"
                    onClick={() => {
                      void installPromptEvent.prompt().then(() => {
                        dismissInstallHint();
                      });
                    }}
                    className="btn-primary min-h-[48px] px-4 text-[0.9rem]"
                  >
                    {t('pwa.installButton')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissInstallHint}
                  aria-label={t('pwa.dismissInstall')}
                  className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-[var(--r-control)] text-[var(--muted)] hover:bg-[var(--surface-tint)] cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <ScannerPanel
            language={language}
            isRtl={isRtl}
            isScanning={false}
            isOffline={isOffline}
            onSubmitImage={handleSubmitImage}
            onSelectDemoSample={handleSelectDemoSample}
            onScanError={(code) => {
              updatePreview(null);
              setScanState({ kind: 'error', errorCode: code });
            }}
            onScrollToManualSearch={handleJumpToManualSearch}
            onChangeLanguage={onChangeLanguage}
            scanMode={scanMode}
            onChangeScanMode={setScanMode}
          />

          <ScrollReveal>
            <ManualSearch
              medicines={medicines}
              isRtl={isRtl}
              onSelectMedicine={handleSelectManualMedicine}
              inputRef={manualSearchInputRef}
            />
          </ScrollReveal>

          <ScrollReveal>
            <HowItWorksScenes />
          </ScrollReveal>

          <ScrollReveal>
            <KnowCheckAsk
              slim
              isRtl={isRtl}
              chatEnabled={chatEnabled}
              onNavigateTab={onNavigateTab}
            />
          </ScrollReveal>

          <AppFooter isRtl={isRtl} onNavigateTab={onNavigateTab} />
        </>
      )}
    </div>
  );
}
