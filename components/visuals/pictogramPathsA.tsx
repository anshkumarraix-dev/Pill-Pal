import type { ReactNode } from 'react';
import type { InstructionPictogramId } from '@/types/medicine';

export function renderPictogramPathsA(id: InstructionPictogramId): ReactNode {
  switch (id) {
    case 'with-food':
      return (
        <>
          <path d="M14 34h36a18 18 0 0 1-36 0Z" fill="#FFFFFF" />
          <path d="M22 34c2-6 8-8 14-6 4 1 6 3 7 6" fill="#F2B84B" />
          <path d="M44 16c3 0 5 2 5 5s-2 5-5 5v18" stroke="#0B1F24" />
          <line x1="20" y1="52" x2="44" y2="52" />
        </>
      );
    case 'empty-stomach':
      return (
        <>
          <path d="M14 36h36a18 18 0 0 1-36 0Z" fill="#FFFFFF" />
          <line x1="22" y1="24" x2="42" y2="24" stroke="#9FC2BD" strokeDasharray="4 4" />
          <line x1="20" y1="54" x2="44" y2="54" />
        </>
      );
    case 'morning':
      return (
        <>
          <path d="M18 42a14 14 0 0 1 28 0" fill="#F2B84B" />
          <line x1="32" y1="14" x2="32" y2="21" />
          <line x1="16" y1="24" x2="21" y2="28" />
          <line x1="48" y1="24" x2="43" y2="28" />
          <line x1="10" y1="42" x2="54" y2="42" stroke="#0B1F24" />
        </>
      );
    case 'afternoon':
      return (
        <>
          <circle cx="32" cy="32" r="11" fill="#F2B84B" />
          <line x1="32" y1="12" x2="32" y2="17" />
          <line x1="32" y1="47" x2="32" y2="52" />
          <line x1="12" y1="32" x2="17" y2="32" />
          <line x1="47" y1="32" x2="52" y2="32" />
          <line x1="18" y1="18" x2="21.5" y2="21.5" />
          <line x1="42.5" y1="42.5" x2="46" y2="46" />
          <line x1="46" y1="18" x2="42.5" y2="21.5" />
          <line x1="21.5" y1="42.5" x2="18" y2="46" />
        </>
      );
    case 'night':
      return (
        <>
          <path d="M38 16a16 16 0 1 0 12 25 13 13 0 1 1-12-25Z" fill="#1F3A5F" stroke="#0B1F24" />
          <circle cx="44" cy="20" r="2" fill="#F2B84B" stroke="none" />
          <circle cx="20" cy="22" r="1.8" fill="#0B6E6E" stroke="none" />
        </>
      );
    case 'before-sleep':
      return (
        <>
          <path d="M40 12a9 9 0 1 0 7 14 7 7 0 1 1-7-14Z" fill="#F2B84B" />
          <rect x="12" y="34" width="40" height="14" rx="5" fill="#FFFFFF" />
          <path d="M16 40c5-3 11-3 16 0s11 3 16 0" stroke="#9FC2BD" />
          <line x1="10" y1="52" x2="54" y2="52" stroke="#0B1F24" />
        </>
      );
    case 'twice-daily':
      return (
        <>
          <circle cx="22" cy="26" r="8" fill="#F2B84B" />
          <path d="M44 20a9 9 0 1 0 6 15 7 7 0 1 1-6-15Z" fill="#1F3A5F" stroke="#0B1F24" />
          <line x1="32" y1="14" x2="32" y2="50" stroke="#9FC2BD" strokeDasharray="3 3" />
          <circle cx="22" cy="46" r="3" fill="#0B6E6E" />
          <circle cx="42" cy="46" r="3" fill="#0B6E6E" />
        </>
      );
    case 'with-water':
      return (
        <>
          <path d="M19 16h26l-4 34H23l-4-34Z" fill="#FFFFFF" />
          <path d="M21 30h22l-2 20H23l-2-20Z" fill="#CFEFEA" />
          <path d="M22 30c3-2 7 2 10 0s7-2 10 0" />
        </>
      );
    default:
      return null;
  }
}
