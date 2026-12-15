import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKUP_VERSION,
  MAX_BACKUP_FILE_BYTES,
  MAX_BACKUP_RECORDS,
  createBackupPayload,
  mergeBackupMedicines,
  validateBackupJson,
} from '../lib/storage.ts';
import type { SavedMedicine } from '../types/medicine.ts';

const VALID_IDS = new Set(['paracetamol', 'ibuprofen', 'amoxicillin']);

function makeRecord(overrides: Partial<SavedMedicine> = {}): SavedMedicine {
  return {
    savedId: 'id-1',
    medicineId: 'paracetamol',
    inn: 'Paracetamol',
    brandLabel: 'Panadol',
    strength: '500 mg',
    expiryRaw: '12/2027',
    expiryISO: '2027-12-31',
    slots: ['morning'],
    takenDates: {},
    addedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('Backup Export & Import Validator (lib/storage)', () => {
  it('validates a valid backup file, trims strings, and drops unknown fields', () => {
    const payload = createBackupPayload([
      makeRecord({ inn: '  Paracetamol  ', brandLabel: '  Panadol  ' }),
    ]);
    const withExtra = {
      ...payload,
      medicines: [
        {
          ...payload.medicines[0],
          injectedHtml: '<script>alert(1)</script>',
        },
      ],
    };

    const res = validateBackupJson(JSON.stringify(withExtra), VALID_IDS);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.medicines.length, 1);
      assert.equal(res.medicines[0].inn, 'Paracetamol');
      assert.equal(res.medicines[0].brandLabel, 'Panadol');
      assert.equal('injectedHtml' in res.medicines[0], false);
    }
  });

  it('rejects wrong backup version', () => {
    const res = validateBackupJson(
      JSON.stringify({ version: BACKUP_VERSION + 1, medicines: [makeRecord()] }),
      VALID_IDS
    );
    assert.deepEqual(res, { ok: false, code: 'UNSUPPORTED_VERSION' });
  });

  it('rejects more than MAX_BACKUP_RECORDS records', () => {
    const tooMany = Array.from({ length: MAX_BACKUP_RECORDS + 1 }, (_, i) =>
      makeRecord({ savedId: `id-${i}` })
    );
    const res = validateBackupJson(
      JSON.stringify(createBackupPayload(tooMany)),
      VALID_IDS
    );
    assert.deepEqual(res, { ok: false, code: 'TOO_MANY_RECORDS' });
  });

  it('rejects unknown medicineId records', () => {
    const res = validateBackupJson(
      JSON.stringify(
        createBackupPayload([makeRecord({ medicineId: 'not-in-catalog' })])
      ),
      VALID_IDS
    );
    assert.deepEqual(res, { ok: false, code: 'NO_VALID_RECORDS' });
  });

  it('rejects malformed JSON', () => {
    const res = validateBackupJson('{not valid json', VALID_IDS);
    assert.deepEqual(res, { ok: false, code: 'INVALID_JSON' });
  });

  it('rejects oversized files (> 200 KB)', () => {
    const res = validateBackupJson(
      '{}',
      VALID_IDS,
      MAX_BACKUP_FILE_BYTES + 1
    );
    assert.deepEqual(res, { ok: false, code: 'FILE_TOO_LARGE' });
  });

  it('skips duplicate medicines when merging into existing list', () => {
    const existing = [
      makeRecord({ savedId: 'id-1', medicineId: 'paracetamol', strength: '500 mg' }),
    ];
    const incoming = [
      makeRecord({ savedId: 'id-99', medicineId: 'paracetamol', strength: ' 500   MG ' }),
      makeRecord({ savedId: 'id-2', medicineId: 'ibuprofen', inn: 'Ibuprofen', strength: '400 mg' }),
    ];

    const merged = mergeBackupMedicines(existing, incoming);
    assert.equal(merged.addedCount, 1);
    assert.equal(merged.skippedDuplicates, 1);
    assert.equal(merged.merged.length, 2);
  });
});
