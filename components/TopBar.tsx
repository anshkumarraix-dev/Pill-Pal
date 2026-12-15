'use client';

import {
  Camera,
  Clock,
  Info,
  MessageSquare,
  Pill,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppTab, SupportedLanguage } from '@/types/medicine';
import { PillPalLogoMark } from './BrandMark';
import LanguagePicker from './LanguagePicker';
import TextSizeControl, { type TextSizePx } from './TextSizeControl';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  language: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  textSize: TextSizePx;
  onChangeTextSize: (next: TextSizePx) => void;
  chatEnabled: boolean;
}

const ALL_NAV_TABS: readonly { id: AppTab; Icon: typeof Camera }[] = [
  { id: 'scan', Icon: Camera },
  { id: 'medicines', Icon: Pill },
  { id: 'schedule', Icon: Clock },
  { id: 'ask', Icon: MessageSquare },
  { id: 'about', Icon: Info },
];

export default function TopBar({
  activeTab,
  onSelectTab,
  language,
  onChangeLanguage,
  textSize,
  onChangeTextSize,
  chatEnabled,
}: TopBarProps) {
  const { t } = useTranslation();
  const navTabs = chatEnabled
    ? ALL_NAV_TABS
    : ALL_NAV_TABS.filter((tab) => tab.id !== 'ask');

  return (
    <header className="sticky top-0 z-[var(--z-sticky)] bg-[var(--surface)] border-b border-[var(--border)] pt-safe">
      <div className="clinic-container flex items-center justify-between gap-2 md:gap-4 min-h-[64px] md:min-h-[72px]">
        {/* Zone 1: Brand logo */}
        <button
          type="button"
          onClick={() => onSelectTab('scan')}
          aria-label={t('app.name')}
          className="min-h-[48px] inline-flex items-center rounded-[var(--r-control)] shrink-0 cursor-pointer"
        >
          <PillPalLogoMark alt={t('app.name')} />
        </button>

        {/* Zone 2: Desktop nav links */}
        <nav
          aria-label={t('nav.primaryLabel')}
          className="hidden xl:flex items-center gap-4"
        >
          {navTabs.map(({ id, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[48px] px-1 inline-flex items-center gap-1.5 text-[0.92rem] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-[3px] ${
                  isActive
                    ? 'border-[var(--primary)] text-[var(--primary)]'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t(`nav.${id}`)}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Text-size control + Language Picker */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <TextSizeControl value={textSize} onChange={onChangeTextSize} />
          <LanguagePicker value={language} onChange={onChangeLanguage} />
        </div>
      </div>

      {/* Tablet / mid-desktop secondary nav row (md to xl) */}
      <nav
        aria-label={t('nav.primaryLabel')}
        className="hidden md:flex xl:hidden clinic-container items-center gap-5 overflow-x-auto border-t border-[var(--border)]"
      >
        {navTabs.map(({ id, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] px-1 inline-flex items-center gap-1.5 text-[0.9rem] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-[3px] ${
                isActive
                  ? 'border-[var(--primary)] text-[var(--primary)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t(`nav.${id}`)}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
