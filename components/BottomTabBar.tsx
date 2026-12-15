'use client';

import {
  Camera,
  Clock,
  Info,
  MessageSquare,
  Pill,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppTab } from '@/types/medicine';

interface BottomTabBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  chatEnabled: boolean;
}

const ALL_TAB_ITEMS: readonly {
  id: AppTab;
  Icon: typeof Camera;
}[] = [
  { id: 'scan', Icon: Camera },
  { id: 'medicines', Icon: Pill },
  { id: 'schedule', Icon: Clock },
  { id: 'ask', Icon: MessageSquare },
  { id: 'about', Icon: Info },
];

export default function BottomTabBar({
  activeTab,
  onSelectTab,
  chatEnabled,
}: BottomTabBarProps) {
  const { t } = useTranslation();
  const tabItems = chatEnabled
    ? ALL_TAB_ITEMS
    : ALL_TAB_ITEMS.filter((item) => item.id !== 'ask');

  return (
    <nav
      aria-label={t('nav.mobileLabel')}
      className="md:hidden fixed bottom-0 inset-x-0 z-[var(--z-sticky)] bg-[var(--surface)] border-t border-[var(--border)] pb-safe"
    >
      <div className={`grid ${chatEnabled ? 'grid-cols-5' : 'grid-cols-4'} items-stretch`}>
        {tabItems.map(({ id, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[60px] py-2 px-0.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                isActive
                  ? 'text-[var(--primary)] bg-[var(--surface-tint)]/55'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-1.5 h-[3px] bg-[var(--primary)] rounded-b-[2px]"
                />
              )}
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span
                className={`text-[0.68rem] leading-tight whitespace-nowrap truncate max-w-full ${
                  isActive ? 'font-bold' : 'font-semibold'
                }`}
              >
                {t(`nav.${id}`)}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
