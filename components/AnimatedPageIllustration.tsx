'use client';

import { useEffect, useState } from 'react';
import Image, { type StaticImageData } from 'next/image';
import { motion, useReducedMotion } from 'motion/react';
import { Heart, Sparkles, Star, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import buddyMedicinesShelf from '@/src/assets/images/buddy_medicines_shelf_1797317640335.jpg';
import buddyResultGuide from '@/src/assets/images/buddy_result_guide_1797317644746.jpg';
import buddySafetyFamily from '@/src/assets/images/buddy_safety_family_1797317641305.jpg';
import buddyScanHero from '@/src/assets/images/buddy_scan_hero_1797317637454.jpg';
import buddyScheduleSunMoon from '@/src/assets/images/buddy_schedule_sun_moon_1797317639868.jpg';

export type AnimatedIllustrationVariant =
  | 'scan'
  | 'medicines'
  | 'schedule'
  | 'about'
  | 'result'
  | 'notFound';

export type AnimatedIllustrationSize = 'hero' | 'banner' | 'compact' | 'avatar';

interface VariantConfig {
  src: StaticImageData;
  altKey: string;
  captionKey: string;
  aspectClass: string;
  imageClassName?: string;
  accentColor: string;
  AccentIcon: typeof Sparkles;
}

const VARIANT_CONFIG: Record<AnimatedIllustrationVariant, VariantConfig> = {
  scan: {
    src: buddyScanHero,
    altKey: 'animatedArt.scanAlt',
    captionKey: 'animatedArt.scanCaption',
    aspectClass: 'aspect-[4/3]',
    accentColor: 'text-[#F4B84A]',
    AccentIcon: Sparkles,
  },
  medicines: {
    src: buddyMedicinesShelf,
    altKey: 'animatedArt.medicinesAlt',
    captionKey: 'animatedArt.medicinesCaption',
    aspectClass: 'aspect-[4/3]',
    // Crop cleanly past the right-side palette bar while keeping the shelf & mascot centered
    imageClassName: 'object-left scale-[1.24] origin-left',
    accentColor: 'text-[#0B6E6E]',
    AccentIcon: Heart,
  },
  schedule: {
    src: buddyScheduleSunMoon,
    altKey: 'animatedArt.scheduleAlt',
    captionKey: 'animatedArt.scheduleCaption',
    aspectClass: 'aspect-[4/3]',
    accentColor: 'text-[#F4B84A]',
    AccentIcon: Sun,
  },
  about: {
    src: buddySafetyFamily,
    altKey: 'animatedArt.aboutAlt',
    captionKey: 'animatedArt.aboutCaption',
    aspectClass: 'aspect-[4/3]',
    accentColor: 'text-[#0B6E6E]',
    AccentIcon: Star,
  },
  result: {
    src: buddyResultGuide,
    altKey: 'animatedArt.resultAlt',
    captionKey: 'animatedArt.resultCaption',
    aspectClass: 'aspect-[4/3]',
    accentColor: 'text-[#F4B84A]',
    AccentIcon: Sparkles,
  },
  notFound: {
    src: buddyResultGuide,
    altKey: 'animatedArt.notFoundAlt',
    captionKey: 'animatedArt.notFoundCaption',
    aspectClass: 'aspect-[4/3]',
    accentColor: 'text-[#18A0FB]',
    AccentIcon: Star,
  },
};

const SIZE_CLASSES: Record<AnimatedIllustrationSize, string> = {
  hero: 'w-full max-w-[360px]',
  banner: 'w-full max-w-[260px] sm:max-w-[280px]',
  compact: 'w-full max-w-[200px] sm:max-w-[220px]',
  avatar: 'w-16 h-16 sm:w-20 sm:h-20',
};

interface AnimatedPageIllustrationProps {
  variant: AnimatedIllustrationVariant;
  size?: AnimatedIllustrationSize;
  showCaption?: boolean;
  priority?: boolean;
  className?: string;
}

export default function AnimatedPageIllustration({
  variant,
  size = 'banner',
  showCaption = true,
  priority = false,
  className = '',
}: AnimatedPageIllustrationProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const config = VARIANT_CONFIG[variant];
  const AccentIcon = config.AccentIcon;
  const isAvatar = size === 'avatar';
  const shouldAnimate = mounted && !prefersReducedMotion;

  return (
    <figure
      className={`relative shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {/* Floating outer motion frame — starts gently after hydration so SSR and client match cleanly */}
      <motion.div
        initial={false}
        animate={
          shouldAnimate
            ? {
                y: [0, isAvatar ? -3 : -6, 0],
                rotate: isAvatar ? [-0.8, 0.8, -0.8] : [-0.6, 0.6, -0.6],
              }
            : undefined
        }
        transition={
          shouldAnimate
            ? {
                y: {
                  duration: isAvatar ? 3.2 : 4.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
                rotate: {
                  duration: isAvatar ? 3.8 : 5.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
              }
            : undefined
        }
        whileHover={shouldAnimate ? { scale: 1.03, rotate: 0.8 } : undefined}
        className={`relative overflow-hidden border-2 border-[var(--border)] bg-[#EAF6F4] shadow-sm ${
          isAvatar
            ? 'rounded-[18px] w-full h-full'
            : 'rounded-[22px] w-full ' + config.aspectClass
        }`}
      >
        {!failed ? (
          <Image
            src={config.src}
            alt={t(config.altKey)}
            fill
            priority={priority}
            sizes={
              isAvatar
                ? '80px'
                : size === 'hero'
                  ? '(max-width: 768px) 90vw, 360px'
                  : '280px'
            }
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`object-cover ${config.imageClassName ?? 'object-center'}`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[var(--surface-tint)] text-[var(--primary)]">
            <AccentIcon className="w-10 h-10" aria-hidden="true" />
          </div>
        )}

        {/* Gentle playful animated sparkle accent in corner (mounted-only for hydration safety) */}
        {!isAvatar && shouldAnimate && (
          <>
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.75, 1, 0.75],
                scale: [0.92, 1.12, 0.92],
              }}
              transition={{
                duration: 2.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className={`pointer-events-none absolute top-2.5 end-2.5 w-7 h-7 rounded-full bg-white/85 border border-[var(--border)] flex items-center justify-center shadow-xs ${config.accentColor}`}
            >
              <AccentIcon className="w-4 h-4" />
            </motion.span>

            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{
                y: [0, 4, 0],
                opacity: [0.65, 1, 0.65],
                scale: [0.9, 1.08, 0.9],
              }}
              transition={{
                duration: 3.4,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: 0.6,
              }}
              className="pointer-events-none absolute bottom-2.5 start-2.5 w-6 h-6 rounded-full bg-white/85 border border-[var(--border)] flex items-center justify-center text-[#E87A64] shadow-xs"
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
            </motion.span>
          </>
        )}
      </motion.div>

      {showCaption && !isAvatar && (
        <figcaption className="mt-2 text-center text-[0.82rem] font-semibold text-[var(--muted)] leading-snug">
          {t(config.captionKey)}
        </figcaption>
      )}
    </figure>
  );
}
