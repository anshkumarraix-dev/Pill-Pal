'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Globe,
  ImageUp,
  Layers,
  Lock,
  Maximize2,
  Pill,
  Search,
  Sparkles,
  Sun,
  UserX,
  Volume2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  ClientImageError,
  captureVideoFrameToJpeg,
  compressImageFileToJpeg,
} from '@/lib/imageProcessor';
import type { ClientRequestErrorCode } from '@/lib/apiClient';
import type { DemoSampleId } from '@/server/demoSamples';
import dynamic from 'next/dynamic';
import type { SupportedLanguage } from '@/types/medicine';
import AnimatedPageIllustration from './AnimatedPageIllustration';
import { EcgLine } from './BrandMark';
import ClinicCardDemo from './ClinicCardDemo';
import { PreScanIllustration } from './EmptyIllustrations';
import ScrollReveal from './ScrollReveal';
import LanguageBubbles from './visuals/LanguageBubbles';
import { OlderAdultReading } from './visuals/PeopleIllustrations';

const PhotoGuide = dynamic(() => import('./visuals/PhotoGuide'), {
  ssr: false,
});

const LabelAnatomy = dynamic(() => import('./visuals/LabelAnatomy'), {
  ssr: false,
});

interface ScannerPanelProps {
  language: SupportedLanguage;
  isRtl: boolean;
  isScanning: boolean;
  isOffline: boolean;
  onSubmitImage: (payload: {
    imageBase64: string;
    mimeType: 'image/jpeg';
    previewUrl?: string;
    requestSizeKb: number;
  }) => Promise<void>;
  onSelectDemoSample: (sampleId: DemoSampleId) => Promise<void>;
  onScanError: (code: ClientRequestErrorCode) => void;
  onScrollToManualSearch: () => void;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  scanMode: 'single' | 'multi';
  onChangeScanMode: (mode: 'single' | 'multi') => void;
}

const DEMO_SAMPLE_LIST: readonly {
  id: DemoSampleId;
  titleKey: string;
  metaKey: string;
}[] = [
  {
    id: 'expired-amoxicillin',
    titleKey: 'demo.expiredTitle',
    metaKey: 'demo.expiredMeta',
  },
  {
    id: 'intl-acetaminophen',
    titleKey: 'demo.aliasTitle',
    metaKey: 'demo.aliasMeta',
  },
  {
    id: 'interacting-pair',
    titleKey: 'demo.pairTitle',
    metaKey: 'demo.pairMeta',
  },
  {
    id: 'combo-unknown',
    titleKey: 'demo.comboTitle',
    metaKey: 'demo.comboMeta',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    titleKey: 'home.howStep1Title',
    bodyKey: 'home.howStep1Body',
    Icon: Camera,
  },
  {
    number: '02',
    titleKey: 'home.howStep2Title',
    bodyKey: 'home.howStep2Body',
    Icon: BookOpen,
  },
  {
    number: '03',
    titleKey: 'home.howStep3Title',
    bodyKey: 'home.howStep3Body',
    Icon: Volume2,
  },
] as const;

const LIVE_CAMERA_HINTS = [
  'scanner.hintMoveCloser',
  'scanner.hintReduceGlare',
  'scanner.hintHoldSteady',
] as const;

export default function ScannerPanel({
  language,
  isRtl,
  isScanning,
  isOffline,
  onSubmitImage,
  onSelectDemoSample,
  onScanError,
  onScrollToManualSearch,
  onChangeLanguage,
  scanMode,
  onChangeScanMode,
}: ScannerPanelProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  const cameraFileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadFileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [lockingOn, setLockingOn] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [showLabelGuide, setShowLabelGuide] = useState(false);
  const [lowDataMode, setLowDataMode] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('pillpal_low_data_v1');
      if (saved === 'true') {
        const timer = window.setTimeout(() => setLowDataMode(true), 0);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  function handleToggleLowData() {
    setLowDataMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('pillpal_low_data_v1', String(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setLockingOn(false);
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  useEffect(() => {
    if (!cameraOpen || !streamRef.current || !videoRef.current) return;
    const videoEl = videoRef.current;
    videoEl.srcObject = streamRef.current;
    void videoEl.play().catch(() => {
      // Autoplay handled by playsInline + muted.
    });
  }, [cameraOpen]);

  // Cycle helpful camera live hints gently while viewfinder is open
  useEffect(() => {
    if (!cameraOpen || isScanning) return;
    const timer = window.setInterval(() => {
      setHintIndex((prev) => (prev + 1) % LIVE_CAMERA_HINTS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [cameraOpen, isScanning]);

  // Allow Escape to close full-screen camera
  useEffect(() => {
    if (!cameraOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isScanning) {
        stopCameraStream();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [cameraOpen, isScanning, stopCameraStream]);

  async function handleStartCamera() {
    if (isScanning) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      cameraFileInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraReady(false);
      setLockingOn(false);
      setHintIndex(0);
      setCameraOpen(true);
    } catch (err) {
      if (
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      ) {
        onScanError('CAMERA_PERMISSION_DENIED');
        return;
      }
      cameraFileInputRef.current?.click();
    }
  }

  async function handleCaptureFrame() {
    if (isScanning || lockingOn || !videoRef.current) return;
    try {
      const compressed = captureVideoFrameToJpeg(videoRef.current, {
        lowData: lowDataMode,
      });
      const requestSizeKb = Math.max(
        1,
        Math.round((compressed.imageBase64.length + 64) / 1024)
      );
      // Create temporary in-memory preview URL for Label-to-Card settle (revoked immediately after settle)
      const previewUrl = `data:image/jpeg;base64,${compressed.imageBase64}`;

      // Signature lock-on motion: brackets snap inward (160ms), hold (150ms), then submit
      if (!prefersReducedMotion) {
        setLockingOn(true);
        await new Promise((resolve) => window.setTimeout(resolve, 310));
      }

      stopCameraStream();
      await onSubmitImage({
        imageBase64: compressed.imageBase64,
        mimeType: compressed.mimeType,
        previewUrl,
        requestSizeKb,
      });
    } catch (err) {
      stopCameraStream();
      if (err instanceof ClientImageError) {
        onScanError(err.code);
      } else {
        onScanError('INVALID_IMAGE_DATA');
      }
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isScanning) return;

    stopCameraStream();

    let previewUrl: string | undefined;
    try {
      const compressed = await compressImageFileToJpeg(file, {
        lowData: lowDataMode,
      });
      const requestSizeKb = Math.max(
        1,
        Math.round((compressed.imageBase64.length + 64) / 1024)
      );
      previewUrl = URL.createObjectURL(file);
      await onSubmitImage({
        imageBase64: compressed.imageBase64,
        mimeType: compressed.mimeType,
        previewUrl,
        requestSizeKb,
      });
    } catch (err) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (err instanceof ClientImageError) {
        onScanError(err.code);
      } else {
        onScanError('INVALID_IMAGE_DATA');
      }
    }
  }

  const cameraOverlay =
    cameraOpen && typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            <motion.div
              key="clinic-camera-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.14 : 0.2 }}
              className="fixed inset-0 z-[var(--z-modal)] h-[100dvh] w-full bg-[#0B1F24] text-white flex flex-col justify-between pt-safe pb-safe"
            >
              {/* Top bar: Close & Upload controls only */}
              <div className="flex items-center justify-between gap-4 px-5 py-4">
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={stopCameraStream}
                  aria-label={t('scanner.closeCameraAria')}
                  className="min-w-[48px] min-h-[48px] rounded-[var(--r-control)] bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                >
                  <X className="w-6 h-6" aria-hidden="true" />
                </button>

                <p
                  role="status"
                  aria-live="polite"
                  className="text-[1rem] font-semibold text-white text-center px-3 py-1.5 rounded-[var(--r-control)] bg-[#0B1F24]/80 border border-white/25"
                >
                  {isScanning
                    ? t('scanner.loading')
                    : t(LIVE_CAMERA_HINTS[hintIndex])}
                </p>

                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => {
                    stopCameraStream();
                    uploadFileInputRef.current?.click();
                  }}
                  className="min-h-[48px] px-3.5 rounded-[var(--r-control)] bg-white/15 hover:bg-white/25 text-white inline-flex items-center gap-2 font-semibold text-[0.95rem] cursor-pointer disabled:opacity-50"
                >
                  <ImageUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('home.uploadCta')}</span>
                </button>
              </div>

              {/* Center camera feed + corner brackets + pending ECG line */}
              <div className="relative flex-1 mx-4 my-2 rounded-[var(--r-outer)] overflow-hidden bg-black flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  onLoadedMetadata={() => setCameraReady(true)}
                  aria-label={t('scanner.cameraPreviewLabel')}
                  className="w-full h-full object-cover"
                />

                {/* Viewfinder corner brackets with 160ms lock-on inward snap */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-6 sm:inset-12 transition-transform duration-[160ms] [transition-timing-function:var(--ease-out)] ${
                    lockingOn ? 'scale-[0.91]' : 'scale-100'
                  }`}
                >
                  <span className="absolute top-0 start-0 w-9 h-9 border-t-4 border-s-4 border-white rounded-ts-[8px]" />
                  <span className="absolute top-0 end-0 w-9 h-9 border-t-4 border-e-4 border-white rounded-te-[8px]" />
                  <span className="absolute bottom-0 start-0 w-9 h-9 border-b-4 border-s-4 border-white rounded-bs-[8px]" />
                  <span className="absolute bottom-0 end-0 w-9 h-9 border-b-4 border-e-4 border-white rounded-be-[8px]" />
                </div>

                {/* ECG line sweeping only while scan request is pending */}
                {isScanning && (
                  <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 bg-[#0B1F24]/85 rounded-[var(--r-outer)] p-4 flex flex-col items-center gap-3 border border-white/25">
                    <EcgLine variant="reading" className="w-full max-w-[260px]" />
                    <div className="inline-flex items-center gap-2 text-white font-semibold">
                      <span className="loading-dot" aria-hidden="true" />
                      <span>{t('scanner.loading')}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom shutter button */}
              <div className="py-5 px-5 flex items-center justify-center">
                <button
                  type="button"
                  disabled={!cameraReady || isScanning || lockingOn}
                  onClick={handleCaptureFrame}
                  aria-label={t('scanner.shutterAria')}
                  className="w-[72px] h-[72px] rounded-full bg-white border-4 border-[var(--primary-soft)] flex items-center justify-center cursor-pointer transition-transform duration-100 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="w-[54px] h-[54px] rounded-full bg-[var(--primary)] inline-flex items-center justify-center text-white">
                    <Camera className="w-7 h-7" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div>
      {cameraOverlay}

      {/* Hidden file inputs */}
      <input
        ref={cameraFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />
      <input
        ref={uploadFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* HERO: 55/45 Desktop Grid, single column on mobile */}
      <section
        aria-labelledby="home-hero-heading"
        className="grid grid-cols-1 lg:grid-cols-[minmax(0,55%)_minmax(0,45%)] lg:items-center gap-8 lg:gap-12"
      >
        <div className="min-w-0">
          <p className="clinic-label text-[var(--primary)] mb-3">
            {t('home.kicker')}
          </p>

          <h1 id="home-hero-heading" className="clinic-h1 mb-4 break-words">
            {t('home.headline')}
          </h1>

          <p className="clinic-muted max-w-xl mb-7 break-words">
            {t('home.subhead')}
          </p>

          {/* Action row: Primary Start scanning + Secondary Search by name */}
          <div className="flex flex-wrap items-center gap-3 mb-7">
            <button
              type="button"
              disabled={isScanning || isOffline}
              onClick={handleStartCamera}
              className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('home.startScanning')}</span>
            </button>

            <button
              type="button"
              disabled={isScanning}
              onClick={onScrollToManualSearch}
              className="btn-secondary"
            >
              <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('home.searchByName')}</span>
            </button>
          </div>

          {/* Language Bubbles quick switcher */}
          <div className="mb-6">
            <LanguageBubbles value={language} onChange={onChangeLanguage} />
          </div>

          {/* Honest trust row (Free, No account, Private on your device) */}
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-5 border-t border-[var(--border)]">
            <li className="inline-flex items-center gap-2 text-[0.95rem] font-semibold text-[var(--ink)]">
              <CheckCircle2
                className="w-5 h-5 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>{t('home.trustFree')}</span>
            </li>
            <li className="inline-flex items-center gap-2 text-[0.95rem] font-semibold text-[var(--ink)]">
              <UserX
                className="w-5 h-5 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>{t('home.trustNoAccount')}</span>
            </li>
            <li className="inline-flex items-center gap-2 text-[0.95rem] font-semibold text-[var(--ink)]">
              <Lock
                className="w-5 h-5 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>{t('home.trustPrivate')}</span>
            </li>
          </ul>

          {/* Reads in 6 languages, aloud */}
          <p className="mt-4 inline-flex items-center gap-2 text-[0.95rem] font-medium text-[var(--muted)]">
            <Volume2
              className="w-5 h-5 shrink-0 text-[var(--primary)]"
              aria-hidden="true"
            />
            <Globe
              className="w-5 h-5 shrink-0 text-[var(--primary)]"
              aria-hidden="true"
            />
            <span>{t('home.readsAloudLine')}</span>
          </p>
        </div>

        {/* Right column: Animated child-friendly mascot + Clinic Card language demo */}
        <div className="min-w-0 flex flex-col items-center gap-5">
          <AnimatedPageIllustration
            variant="scan"
            size="hero"
            priority
            className="mx-auto"
          />
          <div className="w-full">
            <ClinicCardDemo />
          </div>
        </div>
      </section>

      {/* Pre-scan card: Illustration + 3 tips + Start scanning / Upload photo */}
      <ScrollReveal>
        <section
          aria-labelledby="prescan-card-heading"
          className="mt-12 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] gap-6 items-center">
            <PreScanIllustration />

            <div className="min-w-0">
              <h2 id="prescan-card-heading" className="clinic-h2 mb-4">
                {t('scanner.preScanHeading')}
              </h2>

              <ul className="space-y-3 mb-6">
                <li className="flex items-start gap-3">
                  <Sun
                    className="w-5 h-5 shrink-0 mt-0.5 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                  <span className="clinic-body">{t('scanner.tipLight')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Sparkles
                    className="w-5 h-5 shrink-0 mt-0.5 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                  <span className="clinic-body">{t('scanner.tipNoGlare')}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Maximize2
                    className="w-5 h-5 shrink-0 mt-0.5 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                  <span className="clinic-body">
                    {t('scanner.tipFillFrame')}
                  </span>
                </li>
              </ul>

              {/* One medicine / Several medicines mode switch */}
              <div
                role="radiogroup"
                aria-label={t('multiScan.modeLabel')}
                className="mb-5 inline-flex flex-wrap gap-2 p-1 rounded-[var(--r-control)] bg-[var(--surface-tint)] border border-[var(--border)]"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={scanMode === 'single'}
                  onClick={() => onChangeScanMode('single')}
                  className={`min-h-[48px] px-4 rounded-[var(--r-inner)] inline-flex items-center gap-2 text-[0.92rem] font-semibold cursor-pointer transition-colors ${
                    scanMode === 'single'
                      ? 'bg-[var(--primary)] text-white'
                      : 'text-[var(--ink)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <Pill className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('multiScan.oneMedicine')}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={scanMode === 'multi'}
                  disabled={isOffline}
                  onClick={() => onChangeScanMode('multi')}
                  className={`min-h-[48px] px-4 rounded-[var(--r-inner)] inline-flex items-center gap-2 text-[0.92rem] font-semibold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    scanMode === 'multi'
                      ? 'bg-[var(--primary)] text-white'
                      : 'text-[var(--ink)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('multiScan.severalMedicines')}</span>
                </button>
              </div>

              {scanMode === 'multi' && (
                <div className="mb-5 p-3.5 rounded-[var(--r-inner)] bg-[var(--surface-tint)]/60 border border-[var(--border)] flex items-center gap-3.5">
                  <svg
                    width="72"
                    height="52"
                    viewBox="0 0 72 52"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <rect width="72" height="52" rx="8" fill="#E3F4F2" />
                    <rect x="6" y="14" width="18" height="26" rx="3" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="1.75" />
                    <rect x="27" y="10" width="18" height="30" rx="3" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="1.75" />
                    <rect x="48" y="16" width="18" height="24" rx="3" fill="#FFFFFF" stroke="#1F3A5F" strokeWidth="1.75" />
                    <circle cx="15" cy="22" r="2.5" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="1.2" />
                    <circle cx="36" cy="20" r="2.5" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="1.2" />
                    <circle cx="57" cy="24" r="2.5" fill="#E3F4F2" stroke="#1F3A5F" strokeWidth="1.2" />
                  </svg>
                  <p className="text-[0.9rem] font-medium text-[var(--ink)] leading-snug">
                    {t('multiScan.placementHint')}
                  </p>
                </div>
              )}

              {isOffline && (
                <p className="mb-4 text-[0.9rem] font-semibold text-[var(--caution-ink)]">
                  {t('pwa.scanningNeedsInternet')}
                </p>
              )}

              {/* Low-data mode toggle */}
              <div className="mb-5 p-3.5 rounded-[var(--r-inner)] bg-[var(--bg)] border border-[var(--border)] flex flex-col gap-1.5">
                <label className="min-h-[48px] inline-flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lowDataMode}
                    onChange={handleToggleLowData}
                    className="w-5 h-5 accent-[var(--primary)] cursor-pointer shrink-0"
                  />
                  <span className="font-semibold text-[0.95rem] text-[var(--ink)]">
                    {t('lowData.toggleLabel')}
                  </span>
                </label>
                <p className="text-[0.86rem] text-[var(--muted)] ps-8">
                  {t('lowData.toggleHint')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isScanning || isOffline}
                  onClick={handleStartCamera}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('home.startScanning')}</span>
                </button>

                <button
                  type="button"
                  disabled={isScanning || isOffline}
                  onClick={() => uploadFileInputRef.current?.click()}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ImageUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('home.uploadCta')}</span>
                </button>
              </div>

              <p className="mt-3 text-[0.9rem] text-[var(--muted)]">
                {t('scanner.formatsHint')}
              </p>
            </div>
          </div>

          <PhotoGuide language={language} compact />
        </section>
      </ScrollReveal>

      {/* ECG motif section divider */}
      <div className="my-12 flex items-center gap-4" aria-hidden="true">
        <div className="h-px flex-1 bg-[var(--border)]" />
        <EcgLine variant="divider" className="w-36 shrink-0" />
        <div className="h-px flex-1 bg-[var(--border)]" />
      </div>

      {/* How it works — 3 columns separated by 1px borders */}
      <ScrollReveal>
        <section aria-labelledby="how-it-works-heading">
          <h2 id="how-it-works-heading" className="clinic-label mb-5">
            {t('home.howHeading')}
          </h2>

          <ol className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-[var(--border)] divide-y md:divide-y-0 divide-[var(--border)]">
            {HOW_IT_WORKS_STEPS.map(({ number, titleKey, bodyKey, Icon }, idx) => (
              <li
                key={number}
                className={`py-6 min-w-0 ${
                  idx === 0
                    ? 'md:pe-7'
                    : idx === 1
                      ? 'md:px-7 md:border-s md:border-[var(--border)]'
                      : 'md:ps-7 md:border-s md:border-[var(--border)]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="clinic-mono text-[0.95rem] font-semibold px-2.5 py-1 rounded-[var(--r-inner)] bg-[var(--surface-tint)] border border-[var(--border)] text-[var(--primary)]">
                    {number}
                  </span>
                  <Icon
                    className="w-6 h-6 shrink-0 text-[var(--primary)]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="clinic-h3 mb-1.5 break-words">{t(titleKey)}</h3>
                <p className="clinic-muted break-words">{t(bodyKey)}</p>
              </li>
            ))}
          </ol>
        </section>
      </ScrollReveal>

      {/* Secondary Label Anatomy teaser with OlderAdultReading illustration */}
      <ScrollReveal>
        <section
          aria-label={t('visuals.labelAnatomy.heading')}
          className="mt-10"
        >
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] p-5 flex flex-col sm:flex-row items-center gap-6">
            <OlderAdultReading className="w-[200px]" />
            <div className="min-w-0 flex-1 text-center sm:text-start">
              <p className="clinic-h3 mb-2 break-words">
                {t('visuals.labelAnatomy.teaserLink')}
              </p>
              <button
                type="button"
                aria-expanded={showLabelGuide}
                onClick={() => setShowLabelGuide((prev) => !prev)}
                className="btn-secondary mt-1"
              >
                <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('visuals.labelAnatomy.heading')}</span>
                <DirArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {showLabelGuide && (
            <div className="mt-4">
              <LabelAnatomy language={language} isRtl={isRtl} />
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* Demo sample presets (hidden while offline since they call /api/demo-sample) */}
      {!isOffline && (
        <ScrollReveal>
          <section
            aria-labelledby="demo-samples-heading"
            className="mt-12 pt-10 border-t border-[var(--border)]"
          >
            <p className="clinic-label text-[var(--primary)] mb-2">
              {t('demo.sectionLabel')}
            </p>
            <h2 id="demo-samples-heading" className="clinic-h2 mb-3">
              {t('demo.heading')}
            </h2>
            <p className="clinic-muted mb-6 max-w-3xl">{t('demo.note')}</p>

            <ul className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] divide-y divide-[var(--border)] overflow-hidden">
              {DEMO_SAMPLE_LIST.map((preset) => (
                <li key={preset.id}>
                  <button
                    type="button"
                    disabled={isScanning}
                    onClick={() => void onSelectDemoSample(preset.id)}
                    className="w-full min-h-[64px] px-5 py-4 flex items-center justify-between gap-4 text-start cursor-pointer hover:bg-[var(--surface-tint)] active:scale-[0.995] transition-colors disabled:opacity-55 disabled:cursor-not-allowed"
                  >
                    <div className="min-w-0">
                      <span className="inline-block clinic-label text-[0.78rem] text-[var(--primary)] mb-1">
                        {t('demo.badge')}
                      </span>
                      <p className="clinic-h3 break-words">{t(preset.titleKey)}</p>
                      <p className="clinic-mono text-[0.9rem] text-[var(--muted)] mt-0.5 break-words">
                        {t(preset.metaKey)}
                      </p>
                    </div>
                    <DirArrow
                      className="w-5 h-5 shrink-0 text-[var(--primary)]"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </ScrollReveal>
      )}
    </div>
  );
}
