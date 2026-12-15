import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  matchExtractedLabel,
  matchSingleIngredient,
  normalizeIngredientName,
  searchMedicinesCatalog,
} from '../services/matcher.ts';
import type { ExtractedLabel } from '../types/medicine.ts';

describe('INN Matcher (services/matcher)', () => {
  it('normalizes diacritics, punctuation, and pharmaceutical salt suffixes', () => {
    assert.equal(normalizeIngredientName('Metformin Hydrochloride'), 'metformin');
    assert.equal(normalizeIngredientName('Amlodipine Besylate BP'), 'amlodipine');
    assert.equal(normalizeIngredientName('Ácido Acetilsalicílico'), 'acido acetilsalicilico');
    assert.equal(normalizeIngredientName('Amoxicillin Trihydrate 500 mg Capsules'), 'amoxicillin');
    assert.equal(normalizeIngredientName('Adrenaline Acid Tartrate'), 'adrenaline');
  });

  it('maps acetaminophen to paracetamol', () => {
    const result = matchSingleIngredient('acetaminophen', '500 mg');
    assert.equal(result.matched, true);
    assert.equal(result.medicineId, 'paracetamol');
    assert.equal(result.inn, 'Paracetamol');
    assert.equal(result.matchedBy, 'alias');
    assert.ok(result.confidence >= 0.9);
  });

  it('maps both salbutamol and albuterol to salbutamol', () => {
    const sal = matchSingleIngredient('salbutamol');
    const alb = matchSingleIngredient('Albuterol Sulfate');
    assert.equal(sal.matched, true);
    assert.equal(sal.medicineId, 'salbutamol');
    assert.equal(alb.matched, true);
    assert.equal(alb.medicineId, 'salbutamol');
  });

  it('maps both adrenaline and epinephrine to epinephrine', () => {
    const epi = matchSingleIngredient('epinephrine');
    const adr = matchSingleIngredient('Adrenaline');
    assert.equal(epi.matched, true);
    assert.equal(epi.medicineId, 'epinephrine');
    assert.equal(adr.matched, true);
    assert.equal(adr.medicineId, 'epinephrine');
  });

  it('matches "Metformin Hydrochloride" to metformin', () => {
    const result = matchSingleIngredient('Metformin Hydrochloride', '500 mg');
    assert.equal(result.matched, true);
    assert.equal(result.medicineId, 'metformin');
    assert.equal(result.matchedBy, 'inn');
    assert.equal(result.confidence, 1);
  });

  it('returns unknown with null entry for an unknown drug', () => {
    const extracted: ExtractedLabel = {
      brandName: 'MysteryMed',
      ingredients: [{ name: 'Zylopharmacine', strength: '25 mg' }],
      strengthRaw: '25 mg',
      expiryRaw: null,
      detectedLanguage: 'en',
      legibility: 'clear',
    };
    const outcome = matchExtractedLabel(extracted);
    assert.equal(outcome.status, 'unknown');
    assert.equal(outcome.entry, null);
    assert.equal(outcome.matches.length, 1);
    assert.equal(outcome.matches[0].matched, false);
  });

  it('returns partial-combo with NO guidance entry when any combination ingredient is unknown', () => {
    const extracted: ExtractedLabel = {
      brandName: 'Co-Codamol',
      ingredients: [
        { name: 'Paracetamol', strength: '500 mg' },
        { name: 'Codeine Phosphate', strength: '30 mg' },
      ],
      strengthRaw: '500 mg / 30 mg',
      expiryRaw: 'EXP 08/2027',
      detectedLanguage: 'en',
      legibility: 'clear',
    };
    const outcome = matchExtractedLabel(extracted);
    assert.equal(outcome.status, 'partial-combo');
    assert.equal(outcome.entry, null);
    assert.equal(outcome.matches.length, 2);
    assert.equal(outcome.matches[0].matched, true);
    assert.equal(outcome.matches[0].medicineId, 'paracetamol');
    assert.equal(outcome.matches[1].matched, false);
    assert.equal(outcome.matches[1].inputName, 'Codeine Phosphate');
  });

  it('fuzzy-matches minor OCR typos like "paracetmol"', () => {
    const result = matchSingleIngredient('paracetmol', '500 mg');
    assert.equal(result.matched, true);
    assert.equal(result.medicineId, 'paracetamol');
    assert.ok(result.confidence >= 0.6);
  });

  it('uses brand name as a weaker fallback signal when ingredients are absent', () => {
    const extracted: ExtractedLabel = {
      brandName: 'Panadol',
      ingredients: [],
      strengthRaw: '500 mg',
      expiryRaw: null,
      detectedLanguage: 'en',
      legibility: 'partial',
    };
    const outcome = matchExtractedLabel(extracted);
    assert.equal(outcome.status, 'matched');
    assert.equal(outcome.entry?.id, 'paracetamol');
    assert.equal(outcome.matches[0].matchedBy, 'brand');
    assert.ok(outcome.matches[0].confidence >= 0.6 && outcome.matches[0].confidence < 0.85);
  });

  it('returns unreadable when OCR legibility is unreadable', () => {
    const extracted: ExtractedLabel = {
      brandName: null,
      ingredients: [],
      strengthRaw: null,
      expiryRaw: null,
      detectedLanguage: null,
      legibility: 'unreadable',
    };
    const outcome = matchExtractedLabel(extracted);
    assert.equal(outcome.status, 'unreadable');
    assert.equal(outcome.entry, null);
  });

  it('searches local catalog by INN, alias, and brand without Gemini', () => {
    assert.equal(searchMedicinesCatalog('a').length, 0);
    const byAlias = searchMedicinesCatalog('acetaminophen');
    assert.equal(byAlias[0]?.id, 'paracetamol');
    const byBrand = searchMedicinesCatalog('ventolin');
    assert.equal(byBrand[0]?.id, 'salbutamol');
  });
});
