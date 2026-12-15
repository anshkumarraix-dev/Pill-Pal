'use client';

import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ShieldAlert,
  Stethoscope,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DisclaimerModalProps {
  open: boolean;
  acknowledged: boolean;
  onAcknowledge: () => void;
  onClose: () => void;
  onOpenSafetyPage: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function DisclaimerModal({
  open,
  acknowledged,
  onAcknowledge,
  onClose,
  onOpenSafetyPage,
}: DisclaimerModalProps) {
  const { t } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      const firstFocusable =
        dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      firstFocusable?.focus();
    }, 20);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && acknowledged) {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [open, acknowledged, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="clinic-disclaimer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.14 : 0.2 }}
          onClick={() => {
            if (acknowledged) onClose();
          }}
          className="fixed inset-0 z-[var(--z-modal)] bg-[#0B1F24]/55 flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            onClick={(e) => e.stopPropagation()}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: 10 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.98, y: 6 }
            }
            transition={{
              duration: shouldReduceMotion ? 0.14 : 0.22,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="w-full max-w-xl my-auto bg-[var(--surface)] border-2 border-[var(--border-strong)] rounded-[var(--r-outer)] clinic-modal-shadow p-6 sm:p-7 text-start max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="space-y-2 min-w-0">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[var(--r-inner)] bg-[var(--caution-bg)] border border-[var(--caution-ink)] text-[var(--caution-ink)] text-[0.82rem] font-semibold">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('legal.disclaimer.badge')}</span>
                </div>
                <h2 id={titleId} className="clinic-h2 break-words">
                  {t('legal.disclaimer.title')}
                </h2>
              </div>

              {acknowledged && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('dialog.closeAria')}
                  className="min-w-[48px] min-h-[48px] -me-2 -mt-2 inline-flex items-center justify-center rounded-[var(--r-control)] text-[var(--muted)] hover:bg-[var(--surface-tint)] hover:text-[var(--ink)] cursor-pointer shrink-0"
                >
                  <X className="w-6 h-6" aria-hidden="true" />
                </button>
              )}
            </div>

            <p id={descId} className="text-[0.98rem] text-[var(--muted)] leading-relaxed mb-5 break-words">
              {t('legal.disclaimer.subtitle')}
            </p>

            <div className="space-y-3 mb-6">
              <div className="flex items-start gap-3.5 p-4 rounded-[var(--r-control)] bg-[var(--surface-tint)] border border-[var(--border)]">
                <span className="w-10 h-10 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border)] inline-flex items-center justify-center shrink-0 text-[var(--primary)]">
                  <Stethoscope className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-[1rem] font-bold text-[var(--ink)]">
                    {t('legal.disclaimer.point1Title')}
                  </h3>
                  <p className="text-[0.92rem] text-[var(--muted)] leading-relaxed break-words">
                    {t('legal.disclaimer.point1Body')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-[var(--r-control)] bg-[var(--surface-tint)] border border-[var(--border)]">
                <span className="w-10 h-10 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--border)] inline-flex items-center justify-center shrink-0 text-[var(--primary)]">
                  <Bot className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-[1rem] font-bold text-[var(--ink)]">
                    {t('legal.disclaimer.point2Title')}
                  </h3>
                  <p className="text-[0.92rem] text-[var(--muted)] leading-relaxed break-words">
                    {t('legal.disclaimer.point2Body')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-[var(--r-control)] bg-[var(--danger-bg)] border-2 border-[var(--danger-ink)]">
                <span className="w-10 h-10 rounded-[var(--r-inner)] bg-[var(--surface)] border border-[var(--danger-ink)] inline-flex items-center justify-center shrink-0 text-[var(--danger-ink)]">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-[1rem] font-bold text-[var(--danger-ink)]">
                    {t('legal.disclaimer.point3Title')}
                  </h3>
                  <p className="text-[0.92rem] text-[var(--danger-ink)] leading-relaxed break-words">
                    {t('legal.disclaimer.point3Body')}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={onOpenSafetyPage}
                className="btn-link min-h-[48px] justify-start text-start"
              >
                {t('legal.disclaimer.safetyLink')}
              </button>

              <button
                type="button"
                onClick={acknowledged ? onClose : onAcknowledge}
                className="btn-primary min-h-[48px] w-full sm:w-auto"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {acknowledged
                    ? t('legal.disclaimer.closeCta')
                    : t('legal.disclaimer.acceptCta')}
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
