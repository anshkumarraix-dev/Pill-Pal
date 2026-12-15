'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { InstructionPictogramId } from '@/types/medicine';
import { renderPictogramPathsA } from './pictogramPathsA';
import { renderPictogramPathsB } from './pictogramPathsB';

interface InstructionPictogramProps {
  id: InstructionPictogramId;
  size?: number;
  animateOnMount?: boolean;
  decorative?: boolean;
  className?: string;
}

/**
 * 16 culturally neutral, flat 2px rounded-stroke inline SVG pictograms.
 */
export default function InstructionPictogram({
  id,
  size = 96,
  animateOnMount = false,
  decorative = false,
  className = '',
}: InstructionPictogramProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animateOnMount && !prefersReducedMotion;
  const alt = t(`visuals.pictograms.items.${id}.alt`);

  const motionProps = shouldAnimate
    ? id === 'morning'
      ? { initial: { y: 8, opacity: 0.4 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.24 } }
      : id === 'night' || id === 'before-sleep'
        ? { initial: { y: -6, opacity: 0.4 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.24 } }
        : id === 'shake-well'
          ? { initial: { x: 0 }, animate: { x: [0, -6, 6, 0] }, transition: { duration: 0.24 } }
          : { initial: { opacity: 0.25 }, animate: { opacity: 1 }, transition: { duration: 0.24 } }
    : {};

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden={decorative ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : alt}
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="12" fill="#E3F4F2" />
      <motion.g
        {...motionProps}
        stroke="#0B6E6E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {renderPictogramPathsA(id) ?? renderPictogramPathsB(id, shouldAnimate)}
      </motion.g>
    </svg>
  );
}
