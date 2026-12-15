import type { ExtractedLabel } from '../types/medicine.ts';

export type DemoSampleId =
  | 'expired-amoxicillin'
  | 'intl-acetaminophen'
  | 'interacting-pair'
  | 'combo-unknown';

export interface DemoSampleDefinition {
  id: DemoSampleId;
  primary: ExtractedLabel;
  pair?: ExtractedLabel[];
}

export const DEMO_SAMPLES: Readonly<Record<DemoSampleId, DemoSampleDefinition>> = {
  'expired-amoxicillin': {
    id: 'expired-amoxicillin',
    primary: {
      brandName: 'Amoxil',
      ingredients: [{ name: 'Amoxicillin Trihydrate', strength: '500 mg' }],
      strengthRaw: '500 mg',
      expiryRaw: 'EXP 03/2024',
      detectedLanguage: 'en',
      legibility: 'clear',
    },
  },
  'intl-acetaminophen': {
    id: 'intl-acetaminophen',
    primary: {
      brandName: 'Tylenol Extra Strength',
      ingredients: [{ name: 'Acetaminophen', strength: '500 mg' }],
      strengthRaw: '500 mg',
      expiryRaw: 'MAR 28',
      detectedLanguage: 'en',
      legibility: 'clear',
    },
  },
  'interacting-pair': {
    id: 'interacting-pair',
    primary: {
      brandName: 'Coumadin',
      ingredients: [{ name: 'Warfarin Sodium', strength: '5 mg' }],
      strengthRaw: '5 mg',
      expiryRaw: '03/04/2028',
      detectedLanguage: 'en',
      legibility: 'clear',
    },
    pair: [
      {
        brandName: 'Coumadin',
        ingredients: [{ name: 'Warfarin Sodium', strength: '5 mg' }],
        strengthRaw: '5 mg',
        expiryRaw: '03/04/2028',
        detectedLanguage: 'en',
        legibility: 'clear',
      },
      {
        brandName: 'Advil',
        ingredients: [{ name: 'Ibuprofen', strength: '400 mg' }],
        strengthRaw: '400 mg',
        expiryRaw: 'EXP 11/2027',
        detectedLanguage: 'en',
        legibility: 'clear',
      },
    ],
  },
  'combo-unknown': {
    id: 'combo-unknown',
    primary: {
      brandName: 'Co-Codamol',
      ingredients: [
        { name: 'Paracetamol', strength: '500 mg' },
        { name: 'Codeine Phosphate', strength: '30 mg' },
      ],
      strengthRaw: '500 mg / 30 mg',
      expiryRaw: '03.2028',
      detectedLanguage: 'en',
      legibility: 'clear',
    },
  },
};

export function isValidDemoSampleId(value: unknown): value is DemoSampleId {
  return typeof value === 'string' && value in DEMO_SAMPLES;
}
