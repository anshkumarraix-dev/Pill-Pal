'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Pause, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EcgLine } from './BrandMark';

interface DemoSampleLine {
  code: string;
  lang: string;
  dir: 'ltr' | 'rtl';
  nativeName: string;
  sentence: string;
}

const DEMO_LINES: readonly DemoSampleLine[] = [
  {
    code: 'EN',
    lang: 'en',
    dir: 'ltr',
    nativeName: 'English',
    sentence: 'Take with food, twice a day.',
  },
  {
    code: 'ES',
    lang: 'es',
    dir: 'ltr',
    nativeName: 'Español',
    sentence: 'Tomar con comida, dos veces al día.',
  },
  {
    code: 'FR',
    lang: 'fr',
    dir: 'ltr',
    nativeName: 'Français',
    sentence: 'Prendre avec de la nourriture, deux fois par jour.',
  },
  {
    code: 'PT',
    lang: 'pt',
    dir: 'ltr',
    nativeName: 'Português',
    sentence: 'Tomar com alimentos, duas vezes ao dia.',
  },
  {
    code: 'HI',
    lang: 'hi',
    dir: 'ltr',
    nativeName: 'हिन्दी',
    sentence: 'भोजन के साथ, दिन में दो बार लें।',
  },
  {
    code: 'AR',
    lang: 'ar',
    dir: 'rtl',
    nativeName: 'العربية',
    sentence: 'يؤخذ مع الطعام، مرتين يومياً.',
  },
];

export default function ClinicCardDemo() {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // Pause automatically when off-screen
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Pause automatically when browser tab is hidden
  useEffect(() => {
    function handleVisibility() {
      setIsTabVisible(document.visibilityState === 'visible');
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const isReducedMotion = mounted && Boolean(prefersReducedMotion);
  const isRunning =
    mounted && !isReducedMotion && !userPaused && isInView && isTabVisible;

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % DEMO_LINES.length);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const current = DEMO_LINES[index];

  // Reduced motion: show all 6 languages statically with zero cycling
  if (isReducedMotion) {
    return (
      <section
        aria-label={t('home.clinicCardLabel')}
        className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] overflow-hidden"
      >
        <div className="bg-[var(--surface-tint)] border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between gap-3">
          <EcgLine variant="divider" className="max-w-[160px]" />
          <span className="clinic-mono text-[0.82rem] font-semibold px-2.5 py-1 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--primary)]">
            {t('home.sixLanguagesBadge')}
          </span>
        </div>

        <ul className="divide-y divide-[var(--border)] p-5">
          {DEMO_LINES.map((line) => (
            <li
              key={line.code}
              lang={line.lang}
              dir={line.dir}
              className="py-2.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-3"
            >
              <span className="clinic-body font-medium break-words min-w-0">
                {line.sentence}
              </span>
              <span className="clinic-mono text-[0.8rem] font-semibold text-[var(--primary)] shrink-0">
                {line.code}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section
      ref={cardRef}
      aria-label={t('home.clinicCardLabel')}
      className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] overflow-hidden"
    >
      {/* Mint header band with ECG pulse motif and mono language-code chip */}
      <div className="bg-[var(--surface-tint)] border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between gap-3">
        <EcgLine variant="hero" className="max-w-[160px]" />

        <div className="flex items-center gap-2 shrink-0">
          <span className="clinic-mono text-[0.82rem] font-semibold px-2.5 py-1 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--primary)]">
            {current.code}
          </span>
        </div>
      </div>

      {/* Fixed-height body prevents CLS while cycling across scripts and RTL */}
      <div
        dir={current.dir}
        lang={current.lang}
        className="p-6 min-h-[172px] flex flex-col justify-between transition-[opacity] duration-[240ms] [transition-timing-function:var(--ease-in-out)]"
      >
        <div className="min-w-0">
          <p className="clinic-label mb-2 text-[var(--primary)]">
            {current.nativeName}
          </p>

          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={current.code}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="text-[1.28rem] sm:text-[1.42rem] font-bold leading-[1.4] text-[var(--ink)] font-[family-name:var(--display)] break-words"
            >
              {current.sentence}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Footer controls inside card: progress pills + visible Pause/Play button */}
        <div
          dir="ltr"
          className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {DEMO_LINES.map((item, idx) => (
              <span
                key={item.code}
                className={`h-2 rounded-full transition-all duration-[200ms] ${
                  idx === index
                    ? 'w-6 bg-[var(--primary)]'
                    : 'w-2 bg-[var(--border-strong)]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-pressed={userPaused}
            className="min-h-[48px] px-3 rounded-[var(--r-control)] inline-flex items-center gap-2 text-[0.9rem] font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer transition-colors"
          >
            {userPaused ? (
              <>
                <Play className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('home.clinicCardPlay')}</span>
              </>
            ) : (
              <>
                <Pause className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('home.clinicCardPause')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
