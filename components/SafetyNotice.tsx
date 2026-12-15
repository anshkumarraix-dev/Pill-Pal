'use client';

import { AlertTriangle, Info, OctagonAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';

export type SafetyVariant = 'danger' | 'caution' | 'safe' | 'info';

interface SafetyNoticeProps {
  variant: SafetyVariant;
  title?: string;
  children: ReactNode;
  role?: 'alert' | 'status' | 'note';
  compact?: boolean;
}

const VARIANT_CONFIG: Record<
  SafetyVariant,
  {
    className: string;
    labelKey: string;
    Icon: typeof OctagonAlert;
  }
> = {
  danger: {
    className: 'clinic-danger',
    labelKey: 'safety.dangerLabel',
    Icon: OctagonAlert,
  },
  caution: {
    className: 'clinic-caution',
    labelKey: 'safety.cautionLabel',
    Icon: AlertTriangle,
  },
  safe: {
    className: 'clinic-safe',
    labelKey: 'safety.safeLabel',
    Icon: ShieldCheck,
  },
  info: {
    className: 'clinic-info',
    labelKey: 'safety.infoLabel',
    Icon: Info,
  },
};

export default function SafetyNotice({
  variant,
  title,
  children,
  role = 'note',
  compact = false,
}: SafetyNoticeProps) {
  const { t } = useTranslation();
  const { className, labelKey, Icon } = VARIANT_CONFIG[variant];

  return (
    <div
      role={role}
      className={`${className} clinic-alert-enter ${
        compact ? 'px-3.5 py-2.5' : 'p-4 sm:p-5'
      } text-start min-w-0`}
    >
      <div
        className={`flex items-start gap-2.5 ${compact ? 'mb-1' : 'mb-2'} min-w-0`}
      >
        <Icon
          className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} shrink-0 mt-0.5`}
          aria-hidden="true"
        />
        <span className="clinic-label !text-current break-words">
          {title ?? t(labelKey)}
        </span>
      </div>
      <div
        className={`${
          compact ? 'text-[0.95rem]' : 'text-[1rem]'
        } leading-[1.55] font-normal break-words`}
      >
        {children}
      </div>
    </div>
  );
}
