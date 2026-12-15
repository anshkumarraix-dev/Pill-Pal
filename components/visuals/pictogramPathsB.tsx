import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import type { InstructionPictogramId } from '@/types/medicine';

export function renderPictogramPathsB(
  id: InstructionPictogramId,
  shouldAnimate: boolean
): ReactNode {
  switch (id) {
    case 'no-alcohol':
      return (
        <>
          <path d="M22 14h20l-2 12a8 8 0 0 1-16 0l-2-12Z" fill="#FFFFFF" />
          <line x1="32" y1="34" x2="32" y2="48" />
          <line x1="23" y1="48" x2="41" y2="48" />
          <circle cx="32" cy="32" r="21" stroke="#E8806B" strokeWidth="2.6" />
          <motion.line
            x1="17"
            y1="17"
            x2="47"
            y2="47"
            stroke="#E8806B"
            strokeWidth="2.8"
            initial={shouldAnimate ? { pathLength: 0 } : undefined}
            animate={shouldAnimate ? { pathLength: 1 } : undefined}
            transition={{ duration: 0.24 }}
          />
        </>
      );
    case 'may-cause-drowsiness':
      return (
        <>
          <path d="M12 34c6-8 14-12 20-12s14 4 20 12" fill="#FFFFFF" />
          <path d="M12 34c6 7 14 10 20 10s14-3 20-10" stroke="#0B1F24" />
          <line x1="22" y1="42" x2="19" y2="47" stroke="#0B1F24" />
          <line x1="32" y1="44" x2="32" y2="50" stroke="#0B1F24" />
          <line x1="42" y1="42" x2="45" y2="47" stroke="#0B1F24" />
        </>
      );
    case 'avoid-driving':
      return (
        <>
          <circle cx="32" cy="32" r="16" fill="#FFFFFF" stroke="#0B1F24" />
          <circle cx="32" cy="32" r="4" fill="#CFEFEA" stroke="#0B1F24" />
          <line x1="16" y1="32" x2="28" y2="32" stroke="#0B1F24" />
          <line x1="36" y1="32" x2="48" y2="32" stroke="#0B1F24" />
          <line x1="32" y1="36" x2="32" y2="48" stroke="#0B1F24" />
          <line x1="16" y1="16" x2="48" y2="48" stroke="#E8806B" strokeWidth="3" />
        </>
      );
    case 'shake-well':
      return (
        <>
          <rect x="26" y="13" width="12" height="6" rx="2" fill="#CFEFEA" />
          <rect x="22" y="19" width="20" height="31" rx="4" fill="#FFFFFF" />
          <path d="M14 24c-2 4-2 12 0 16" stroke="#F2B84B" />
          <path d="M50 24c2 4 2 12 0 16" stroke="#F2B84B" />
          <line x1="26" y1="33" x2="38" y2="33" />
        </>
      );
    case 'keep-cold':
      return (
        <>
          <line x1="32" y1="12" x2="32" y2="52" />
          <line x1="12" y1="32" x2="52" y2="32" />
          <line x1="18" y1="18" x2="46" y2="46" />
          <line x1="46" y1="18" x2="18" y2="46" />
          <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
        </>
      );
    case 'keep-away-from-children':
      return (
        <>
          <rect x="18" y="14" width="28" height="20" rx="4" fill="#FFFFFF" />
          <path d="M26 14v-3a6 6 0 0 1 12 0v3" stroke="#0B1F24" />
          <circle cx="32" cy="24" r="3" fill="#0B6E6E" />
          <line x1="12" y1="42" x2="52" y2="42" stroke="#E8806B" strokeWidth="2.6" />
          <circle cx="32" cy="49" r="3" fill="#1F3A5F" stroke="none" />
          <path d="M26 57c1-4 11-4 12 0" stroke="#1F3A5F" />
        </>
      );
    case 'complete-the-course':
      return (
        <>
          <rect x="14" y="16" width="36" height="34" rx="5" fill="#FFFFFF" />
          <line x1="14" y1="25" x2="50" y2="25" />
          <line x1="23" y1="12" x2="23" y2="20" />
          <line x1="41" y1="12" x2="41" y2="20" />
          <path d="M23 37l6 6 12-12" stroke="#0B6E6E" strokeWidth="2.8" />
        </>
      );
    case 'do-not-crush':
      return (
        <>
          <path d="M28 19a13 13 0 1 0 0 26V19Z" fill="#FFFFFF" />
          <path d="M36 19v26a13 13 0 1 0 0-26Z" fill="#CFEFEA" />
          <circle cx="32" cy="32" r="21" stroke="#E8806B" strokeWidth="2.6" />
          <line x1="17" y1="17" x2="47" y2="47" stroke="#E8806B" strokeWidth="2.8" />
        </>
      );
    default:
      return null;
  }
}
