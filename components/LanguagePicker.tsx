'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '@/i18n/config';
import type { SupportedLanguage } from '@/types/medicine';

interface LanguagePickerProps {
  value: SupportedLanguage;
  onChange: (lang: SupportedLanguage) => void;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
}

/**
 * Custom Modern Clinic Portal dropdown (z-[var(--z-dropdown)]) with full
 * keyboard navigation (ArrowUp/Down/Home/End/Escape), 48px targets, and
 * RTL-aware viewport clamping.
 */
export default function LanguagePicker({
  value,
  onChange,
}: LanguagePickerProps) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLUListElement | null>(null);
  const listboxId = useId();

  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(() =>
    Math.max(0, SUPPORTED_LANGUAGES.findIndex((l) => l.code === value))
  );
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const activeMeta = getLanguageMeta(value);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;

    function updatePosition() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const menuWidth = Math.max(rect.width, 196);
      const isRtlDoc = document.documentElement.dir === 'rtl';
      let left = isRtlDoc ? rect.left : rect.right - menuWidth;
      left = Math.max(12, Math.min(left, window.innerWidth - menuWidth - 12));
      setCoords({
        top: rect.bottom + 6,
        left,
        width: menuWidth,
      });
    }

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const focusTimer = window.setTimeout(() => {
      menuRef.current?.focus();
    }, 10);

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node | null;
      if (
        target &&
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }

    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  function selectLanguage(code: SupportedLanguage) {
    setOpen(false);
    onChange(code);
    triggerRef.current?.focus();
  }

  function handleMenuKeyDown(e: React.KeyboardEvent<HTMLUListElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % SUPPORTED_LANGUAGES.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(
        (i) => (i - 1 + SUPPORTED_LANGUAGES.length) % SUPPORTED_LANGUAGES.length
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIdx(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIdx(SUPPORTED_LANGUAGES.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const chosen = SUPPORTED_LANGUAGES[activeIdx];
      if (chosen) selectLanguage(chosen.code);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  }

  const portalMenu =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && coords && (
              <motion.ul
                ref={menuRef}
                id={listboxId}
                role="listbox"
                tabIndex={-1}
                aria-label={t('language.selectAria')}
                aria-activedescendant={`${listboxId}-${SUPPORTED_LANGUAGES[activeIdx]?.code}`}
                onKeyDown={handleMenuKeyDown}
                initial={
                  reduced ? { opacity: 0 } : { opacity: 0, y: -4 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.12 : 0.16 }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                }}
                className="z-[var(--z-dropdown)] bg-[var(--surface)] border border-[var(--border-strong)] rounded-[var(--r-control)] p-1.5 space-y-0.5 focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((lang, idx) => {
                  const isSelected = lang.code === value;
                  const isHighlighted = idx === activeIdx;
                  return (
                    <li
                      key={lang.code}
                      id={`${listboxId}-${lang.code}`}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => selectLanguage(lang.code)}
                      className={`min-h-[48px] px-3 rounded-[var(--r-inner)] flex items-center justify-between gap-2 text-[0.95rem] cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                          : isHighlighted
                            ? 'bg-[var(--surface-tint)] text-[var(--ink)] font-semibold'
                            : 'text-[var(--ink)] font-medium hover:bg-[var(--surface-tint)]'
                      }`}
                    >
                      <span lang={lang.code} dir={lang.dir}>
                        {lang.nativeName}
                      </span>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 shrink-0 text-[var(--primary)]"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div className="shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={t('language.selectAria')}
        onClick={() => {
          setActiveIdx(
            Math.max(
              0,
              SUPPORTED_LANGUAGES.findIndex((l) => l.code === value)
            )
          );
          setOpen((prev) => !prev);
        }}
        className="min-h-[48px] px-3 rounded-[var(--r-control)] border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-tint)] inline-flex items-center gap-2 text-[0.92rem] font-semibold text-[var(--ink)] cursor-pointer transition-colors"
      >
        <Globe
          className="w-4 h-4 shrink-0 text-[var(--primary)]"
          aria-hidden="true"
        />
        <span lang={activeMeta.code} dir={activeMeta.dir}>
          {activeMeta.nativeName}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[var(--muted)] transition-transform duration-150 ${
            open ? 'rotate-180' : 'rotate-0'
          }`}
          aria-hidden="true"
        />
      </button>

      {portalMenu}
    </div>
  );
}
