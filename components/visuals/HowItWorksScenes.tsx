'use client';

import { useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';

export default function HowItWorksScenes() {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState<number | null>(null);

  const steps = [
    {
      num: '01',
      titleKey: 'visuals.howItWorks.step1Title',
      descKey: 'visuals.howItWorks.step1Desc',
      altKey: 'visuals.howItWorks.step1Alt',
    },
    {
      num: '02',
      titleKey: 'visuals.howItWorks.step2Title',
      descKey: 'visuals.howItWorks.step2Desc',
      altKey: 'visuals.howItWorks.step2Alt',
    },
    {
      num: '03',
      titleKey: 'visuals.howItWorks.step3Title',
      descKey: 'visuals.howItWorks.step3Desc',
      altKey: 'visuals.howItWorks.step3Alt',
    },
  ];

  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="pt-8 border-t border-[var(--border)]"
    >
      <h2 id="how-it-works-heading" className="clinic-h2 mb-4">
        {t('visuals.howItWorks.heading')}
      </h2>

      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => {
          const isActive = !prefersReducedMotion && activeStep === index;
          return (
            <div
              key={step.num}
              tabIndex={0}
              onMouseEnter={() => setActiveStep(index)}
              onMouseLeave={() => setActiveStep(null)}
              onFocus={() => setActiveStep(index)}
              onBlur={() => setActiveStep(null)}
              onClick={() => setActiveStep((prev) => (prev === index ? null : index))}
              className="clinic-card p-4 flex flex-col gap-3 focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
            >
              <div className="h-[160px] w-full rounded-[var(--r-inner)] bg-[var(--surface-tint)] flex items-center justify-center overflow-hidden">
                {index === 0 && (
                  <svg
                    viewBox="0 0 180 130"
                    fill="none"
                    role="img"
                    aria-label={t(step.altKey)}
                    className="h-[140px] w-auto"
                  >
                    <rect
                      x="38"
                      y="72"
                      width="104"
                      height="38"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#0B6E6E"
                      strokeWidth="2"
                    />
                    <circle cx="62" cy="91" r="7" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="2" />
                    <circle cx="90" cy="91" r="7" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="2" />
                    <circle cx="118" cy="91" r="7" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="2" />
                    <rect
                      x="68"
                      y="18"
                      width="44"
                      height="64"
                      rx="8"
                      fill="#FFFFFF"
                      stroke="#1F3A5F"
                      strokeWidth="2"
                    />
                    <rect x="74" y="26" width="32" height="44" rx="4" fill="#E3F4F2" />
                    <g
                      className="transition-transform duration-300 ease-out"
                      style={{
                        transform: isActive ? 'scale(0.92)' : 'scale(1)',
                        transformOrigin: '90px 48px',
                      }}
                      stroke="#0B6E6E"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <path d="M78 38v-6h6M96 32h6v6M78 58v6h6M96 64h6v-6" />
                    </g>
                  </svg>
                )}

                {index === 1 && (
                  <svg
                    viewBox="0 0 180 130"
                    fill="none"
                    role="img"
                    aria-label={t(step.altKey)}
                    className="h-[140px] w-auto"
                  >
                    <rect
                      x="44"
                      y="16"
                      width="92"
                      height="98"
                      rx="10"
                      fill="#FFFFFF"
                      stroke="#0B6E6E"
                      strokeWidth="2"
                    />
                    <rect x="56" y="30" width="24" height="24" rx="6" fill="#E3F4F2" stroke="#0B6E6E" strokeWidth="2" />
                    <path d="M64 42h8M68 38v8" stroke="#0B6E6E" strokeWidth="2" strokeLinecap="round" />
                    <path d="M90 36h34M90 46h26M56 68h68M56 80h54" stroke="#1F3A5F" strokeWidth="2" strokeLinecap="round" />
                    <circle
                      cx="122"
                      cy="94"
                      r="16"
                      fill="#F2B84B"
                      stroke="#0B6E6E"
                      strokeWidth="2"
                    />
                    <path
                      d="M115 94l5 5 10-10"
                      stroke="#0B1F24"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-transform duration-300 ease-out"
                      style={{
                        transform: isActive ? 'scale(1.12)' : 'scale(1)',
                        transformOrigin: '122px 94px',
                      }}
                    />
                  </svg>
                )}

                {index === 2 && (
                  <svg
                    viewBox="0 0 180 130"
                    fill="none"
                    role="img"
                    aria-label={t(step.altKey)}
                    className="h-[140px] w-auto"
                  >
                    <circle cx="54" cy="46" r="14" fill="#E8806B" stroke="#0B1F24" strokeWidth="2" />
                    <path
                      d="M32 104c0-14 10-24 22-24s22 10 22 24"
                      fill="#FFFFFF"
                      stroke="#1F3A5F"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M92 56h12l16-12v42l-16-12H92V56Z"
                      fill="#FFFFFF"
                      stroke="#0B6E6E"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    <g
                      className="transition-transform duration-300 ease-out"
                      style={{
                        transform: isActive ? 'translateX(4px) scale(1.06)' : 'translateX(0) scale(1)',
                        transformOrigin: '132px 65px',
                      }}
                      stroke="#0B6E6E"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    >
                      <path d="M128 54a14 14 0 0 1 0 22" />
                      <path d="M137 46a24 24 0 0 1 0 38" />
                    </g>
                  </svg>
                )}
              </div>

              <div className="space-y-1">
                <span className="clinic-mono text-[0.82rem] font-bold text-[var(--primary)]">
                  {step.num}
                </span>
                <h3 className="font-bold text-[1.05rem] text-[var(--ink)]">
                  {t(step.titleKey)}
                </h3>
                <p className="text-[0.94rem] text-[var(--muted)] leading-relaxed">
                  {t(step.descKey)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
