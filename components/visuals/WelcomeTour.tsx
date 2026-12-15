'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface WelcomeTourProps {
  open: boolean;
  isRtl: boolean;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function WelcomeTour({
  open,
  isRtl,
  onClose,
}: WelcomeTourProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const NextArrow = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      setStep(0);
      const first = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      first?.focus();
    }, 10);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const firstEl = focusables[0];
        const lastEl = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  const steps = [
    {
      titleKey: 'visuals.tour.step1Title',
      bodyKey: 'visuals.tour.step1Body',
      altKey: 'visuals.tour.step1Alt',
    },
    {
      titleKey: 'visuals.tour.step2Title',
      bodyKey: 'visuals.tour.step2Body',
      altKey: 'visuals.tour.step2Alt',
    },
    {
      titleKey: 'visuals.tour.step3Title',
      bodyKey: 'visuals.tour.step3Body',
      altKey: 'visuals.tour.step3Alt',
    },
  ];
  const current = steps[step];

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.08 : 0.18 }}
          className="fixed inset-0 z-[var(--z-modal)] bg-[#0B1F24]/55 flex items-center justify-center p-4"
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-md rounded-[var(--r-card)] bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-lg)] p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="clinic-mono text-[0.84rem] font-semibold text-[var(--primary)]">
                {t('visuals.tour.stepCounter', {
                  current: step + 1,
                  total: steps.length,
                })}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('visuals.tour.skip')}
                className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-[var(--r-control)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-tint)] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="h-[140px] rounded-[var(--r-inner)] bg-[var(--surface-tint)] flex items-center justify-center">
              <svg
                viewBox="0 0 160 110"
                fill="none"
                role="img"
                aria-label={t(current.altKey)}
                className="h-[120px] w-auto"
              >
                {step === 0 && (
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <rect x="44" y="16" width="72" height="78" rx="10" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
                    <path d="M56 36v-8h8M96 28h8v8M56 74v8h8M96 82h8v-8" stroke="#0B6E6E" strokeWidth="2.5" />
                    <rect x="64" y="44" width="32" height="22" rx="5" fill="#E3F4F2" stroke="#1F3A5F" strokeWidth="2" />
                  </g>
                )}
                {step === 1 && (
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <rect x="36" y="18" width="88" height="74" rx="10" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
                    <path d="M50 38h60M50 54h46M50 70h52" stroke="#1F3A5F" strokeWidth="2" />
                    <circle cx="114" cy="76" r="12" fill="#F2B84B" stroke="#0B6E6E" strokeWidth="2" />
                    <path d="M109 76l3.5 3.5 6.5-6.5" stroke="#0B1F24" strokeWidth="2" />
                  </g>
                )}
                {step === 2 && (
                  <g strokeLinecap="round" strokeLinejoin="round">
                    <path d="M48 46h16l20-16v50l-20-16H48V46Z" fill="#FFFFFF" stroke="#0B6E6E" strokeWidth="2" />
                    <path d="M96 42a16 16 0 0 1 0 26M108 32a28 28 0 0 1 0 46" stroke="#0B6E6E" strokeWidth="2.5" />
                  </g>
                )}
              </svg>
            </div>

            <div className="space-y-2">
              <h2 id={titleId} className="clinic-h2">
                {t(current.titleKey)}
              </h2>
              <p className="clinic-body">{t(current.bodyKey)}</p>
            </div>

            <div className="flex items-center justify-center gap-2" aria-hidden="true">
              {steps.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 rounded-full transition-all duration-200 ${
                    idx === step
                      ? 'w-7 bg-[var(--primary)]'
                      : 'w-2.5 bg-[var(--border-strong)]'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="btn-secondary min-h-[48px] px-4"
              >
                {t('visuals.tour.skip')}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (step < steps.length - 1) {
                    setStep((s) => s + 1);
                  } else {
                    onClose();
                  }
                }}
                className="btn-primary min-h-[48px] px-5"
              >
                <span>
                  {step < steps.length - 1
                    ? t('visuals.tour.next')
                    : t('visuals.tour.done')}
                </span>
                <NextArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
