import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MEDICINES_CATALOG } from '../server/catalog.ts';
import { evaluateMultiScanItems } from '../services/multiScan.ts';
import type { ExtractedLabel } from '../types/medicine.ts';

function label(
  name: string,
  opts: Partial<ExtractedLabel> = {}
): ExtractedLabel {
  return {
    brandName: null,
    ingredients: [{ name, strength: '500 mg' }],
    strengthRaw: '500 mg',
    expiryRaw: '12/2027',
    detectedLanguage: 'en',
    legibility: 'clear',
    ...opts,
  };
}

describe('Multi-Scan Evaluation (services/multiScan)', () => {
  it('detects a red interaction across three matched items', () => {
    const res = evaluateMultiScanItems(
      [label('Ibuprofen'), label('Warfarin'), label('Paracetamol')],
      3
    );

    assert.equal(res.items.length, 3);
    assert.equal(res.unchecked, 0);
    assert.ok(
      res.interactions.some(
        (r) =>
          r.severity === 'red' &&
          ((r.a === 'ibuprofen' && r.b === 'warfarin') ||
            (r.a === 'warfarin' && r.b === 'ibuprofen'))
      )
    );
    assert.equal(/\bsafe\b/i.test(JSON.stringify(res)), false);
  });

  it('flags the same medicine twice as a duplicate alert', () => {
    const res = evaluateMultiScanItems(
      [
        label('Paracetamol'),
        label('Acetaminophen', { brandName: 'Tylenol' }),
      ],
      2
    );

    assert.equal(res.duplicates.length, 1);
    assert.equal(res.duplicates[0].type, 'same-medicine');
    assert.deepEqual(res.duplicates[0].medicineIds, ['paracetamol']);
    assert.deepEqual(res.duplicates[0].indices, [0, 1]);
  });

  it('flags two medicines sharing the same 5-char ATC chemical subgroup', () => {
    const customCatalog = [
      { ...MEDICINES_CATALOG[0], id: 'med-a', inn: 'MedA', atcCode: 'M01AE01' },
      { ...MEDICINES_CATALOG[1], id: 'med-b', inn: 'MedB', atcCode: 'M01AE02' },
    ];
    const res = evaluateMultiScanItems(
      [label('MedA'), label('MedB')],
      2,
      customCatalog,
      []
    );

    const subgroupAlert = res.duplicates.find(
      (d) => d.type === 'same-atc-subgroup'
    );
    assert.ok(subgroupAlert);
    assert.equal(subgroupAlert.atcSubgroup, 'M01AE');
    assert.deepEqual(subgroupAlert.medicineIds, ['med-a', 'med-b']);
  });

  it('counts unknown items as unchecked with no partial guidance', () => {
    const res = evaluateMultiScanItems(
      [label('Paracetamol'), label('MysteryCompoundXYZ')],
      2
    );

    assert.equal(res.unchecked, 1);
    assert.equal(res.items[1].status, 'unknown');
    assert.equal(res.items[1].entry, null);
  });

  it('caps evaluation at 6 items', () => {
    const seven = Array.from({ length: 7 }, () => label('Paracetamol'));
    const res = evaluateMultiScanItems(seven, 7);

    assert.equal(res.items.length, 6);
  });

  it('handles zero items cleanly', () => {
    const res = evaluateMultiScanItems([], 0);

    assert.equal(res.items.length, 0);
    assert.equal(res.interactions.length, 0);
    assert.equal(res.duplicates.length, 0);
    assert.equal(res.unchecked, 0);
    assert.equal(/\bsafe\b/i.test(JSON.stringify(res)), false);
  });

  it('gates combination products with an unknown ingredient as partial-combo and unchecked', () => {
    const combo: ExtractedLabel = {
      brandName: 'Panadol Extra',
      ingredients: [
        { name: 'Paracetamol', strength: '500 mg' },
        { name: 'Caffeine', strength: '65 mg' },
      ],
      strengthRaw: '500 mg / 65 mg',
      expiryRaw: null,
      detectedLanguage: 'en',
      legibility: 'clear',
    };
    const res = evaluateMultiScanItems([combo], 1);

    assert.equal(res.items[0].status, 'partial-combo');
    assert.equal(res.items[0].entry, null);
    assert.equal(res.unchecked, 1);
  });

  it('never emits a "safe" statement in any response path', () => {
    const res = evaluateMultiScanItems(
      [label('Paracetamol'), label('Cetirizine')],
      2
    );
    assert.equal(/\bsafe\b/i.test(JSON.stringify(res)), false);
  });
});
