'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, WifiOff, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { searchMedicinesWithOfflineFallback } from '@/lib/apiClient';
import type { MedicineEntry } from '@/types/medicine';

interface ManualSearchProps {
  medicines: MedicineEntry[];
  isRtl: boolean;
  onSelectMedicine: (entry: MedicineEntry) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export default function ManualSearch({
  medicines,
  isRtl,
  onSelectMedicine,
  inputRef,
}: ManualSearchProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MedicineEntry[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [offlineUsed, setOfflineUsed] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);

  const listboxId = useId();
  const inputId = useId();
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const resolvedInputRef = inputRef ?? localInputRef;
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await searchMedicinesWithOfflineFallback(
          trimmed,
          medicines,
          controller.signal
        );
        setResults(res.results);
        setOfflineUsed(res.offlineUsed);
        setHasSearched(true);
        setActiveIndex(res.results.length > 0 ? 0 : -1);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setResults([]);
        setHasSearched(true);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, medicines]);

  function handleQueryChange(next: string) {
    setQuery(next);
    if (next.trim().length < 2) {
      setResults([]);
      setHasSearched(false);
      setIsSearching(false);
      setOfflineUsed(false);
      setActiveIndex(-1);
    }
  }

  function handleClear() {
    handleQueryChange('');
    resolvedInputRef.current?.focus();
  }

  function handleSelect(entry: MedicineEntry) {
    onSelectMedicine(entry);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) {
      if (e.key === 'Escape' && query) {
        e.preventDefault();
        handleClear();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClear();
    }
  }

  const isExpanded = trimmed.length >= 2 && results.length > 0;
  const activeOptionId =
    isExpanded && activeIndex >= 0 && results[activeIndex]
      ? `${listboxId}-opt-${results[activeIndex].id}`
      : undefined;

  return (
    <section
      id="pillpal-manual-search"
      aria-labelledby="manual-search-heading"
      className="mt-12 pt-10 border-t border-[var(--border)]"
    >
      <p className="clinic-label text-[var(--primary)] mb-2">
        {t('search.sectionLabel')}
      </p>
      <h2 id="manual-search-heading" className="clinic-h2 mb-5 max-w-3xl">
        {t('search.heading')}
      </h2>

      <div className="max-w-3xl">
        <label htmlFor={inputId} className="sr-only">
          {t('search.inputLabel')}
        </label>

        <div className="relative flex items-center bg-[var(--surface)] border border-[var(--border-strong)] rounded-[var(--r-control)] px-3.5 focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary-soft)]">
          <Search
            className="w-5 h-5 shrink-0 me-3 text-[var(--primary)]"
            aria-hidden="true"
          />
          <input
            ref={resolvedInputRef}
            id={inputId}
            type="search"
            role="combobox"
            aria-expanded={isExpanded}
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('search.placeholder')}
            className="w-full min-h-[52px] bg-transparent text-[var(--ink)] placeholder:text-[var(--muted)] text-[1rem] focus:outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={t('search.clearAria')}
              className="min-w-[48px] min-h-[48px] -me-2 inline-flex items-center justify-center shrink-0 cursor-pointer text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-3 min-h-[28px]" aria-live="polite">
          {trimmed.length > 0 && trimmed.length < 2 && (
            <p className="text-[0.95rem] text-[var(--muted)]">
              {t('search.minCharsHint')}
            </p>
          )}

          {isSearching && (
            <p className="text-[0.95rem] font-medium text-[var(--primary)] inline-flex items-center gap-2.5">
              <span className="loading-dot" aria-hidden="true" />
              <span>{t('search.searching')}</span>
            </p>
          )}

          {!isSearching && offlineUsed && trimmed.length >= 2 && (
            <p className="text-[0.95rem] inline-flex items-center gap-2 text-[var(--muted)]">
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('search.offlineNote')}</span>
            </p>
          )}
        </div>

        {isExpanded && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label={t('search.resultsLabel')}
            className="mt-3 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--r-outer)] divide-y divide-[var(--border)] overflow-hidden"
          >
            {results.map((entry, idx) => {
              const isSelected = idx === activeIndex;
              const secondaryNames = [
                ...entry.aliases.slice(0, 2),
                ...entry.brandExamples.slice(0, 3),
              ].join(' · ');

              return (
                <li
                  key={entry.id}
                  id={`${listboxId}-opt-${entry.id}`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <button
                    type="button"
                    onClick={() => handleSelect(entry)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`w-full min-h-[60px] py-3.5 px-4 flex items-center justify-between gap-4 text-start cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--surface-tint)]'
                        : 'hover:bg-[var(--surface-tint)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="clinic-h3 break-words">
                          {entry.inn}
                        </span>
                        <span className="clinic-mono text-[0.88rem] text-[var(--muted)]">
                          {entry.atcCode}
                        </span>
                      </div>
                      {secondaryNames && (
                        <p className="text-[0.92rem] text-[var(--muted)] mt-0.5 break-words">
                          {secondaryNames}
                        </p>
                      )}
                    </div>
                    <DirArrow
                      className="w-5 h-5 shrink-0 text-[var(--primary)]"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {!isSearching &&
          hasSearched &&
          trimmed.length >= 2 &&
          results.length === 0 && (
            <p className="mt-3 clinic-muted" role="status">
              {t('search.emptyState', { query: trimmed })}
            </p>
          )}
      </div>
    </section>
  );
}
