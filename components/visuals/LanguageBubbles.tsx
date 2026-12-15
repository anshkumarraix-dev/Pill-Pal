'use client';

import type { KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '@/i18n/config';
import type { SupportedLanguage } from '@/types/medicine';

interface LanguageBubblesProps {
  value: SupportedLanguage;
  onChange: (lang: SupportedLanguage) => void;
}

const GREETINGS: Record<SupportedLanguage, string> = {
  en: 'Hello',
  es: 'Hola',
  fr: 'Bonjour',
  pt: 'Olá',
  hi: 'नमस्ते',
  ar: 'مرحبا',
};

export default function LanguageBubbles({
  value,
  onChange,
}: LanguageBubblesProps) {
  const { t } = useTranslation();

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const isRtl =
      typeof document !== 'undefined' &&
      document.documentElement.dir === 'rtl';
    let nextIndex = -1;

    if (e.key === 'ArrowRight') {
      nextIndex = isRtl
        ? (index - 1 + SUPPORTED_LANGUAGES.length) % SUPPORTED_LANGUAGES.length
        : (index + 1) % SUPPORTED_LANGUAGES.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = isRtl
        ? (index + 1) % SUPPORTED_LANGUAGES.length
        : (index - 1 + SUPPORTED_LANGUAGES.length) % SUPPORTED_LANGUAGES.length;
    } else if (e.key === 'ArrowDown') {
      nextIndex = (index + 1) % SUPPORTED_LANGUAGES.length;
    } else if (e.key === 'ArrowUp') {
      nextIndex =
        (index - 1 + SUPPORTED_LANGUAGES.length) % SUPPORTED_LANGUAGES.length;
    }

    if (nextIndex >= 0) {
      e.preventDefault();
      const target = SUPPORTED_LANGUAGES[nextIndex];
      onChange(target.code);
      const container = e.currentTarget.parentElement;
      const buttons = container?.querySelectorAll<HTMLButtonElement>(
        '[role="radio"]'
      );
      buttons?.[nextIndex]?.focus();
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={t('language.pickerLabel')}
      className="flex flex-wrap items-center gap-2"
    >
      {SUPPORTED_LANGUAGES.map((option, idx) => {
        const active = option.code === value;
        return (
          <button
            key={option.code}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.nativeName}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.code)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`min-h-[48px] px-3.5 py-2 rounded-full border-2 inline-flex items-center gap-2 text-[0.92rem] font-semibold cursor-pointer transition-colors duration-200 ${
              active
                ? 'border-[var(--primary)] bg-[var(--surface-tint)] text-[var(--ink)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--primary)]/60'
            }`}
          >
            <span lang={option.code} dir={option.dir}>
              {GREETINGS[option.code]}
            </span>
            <span className="clinic-mono text-[0.76rem] text-[var(--muted)] uppercase">
              {option.code}
            </span>
            {active && (
              <Check
                className="w-4 h-4 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
