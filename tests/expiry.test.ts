import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseExpiryDate } from '../services/expiry.ts';

const FIXED_TODAY = new Date('2026-12-14T00:00:00Z');

describe('Expiry Parser (services/expiry)', () => {
  it('resolves month-only formats to the last day of that month and preserves raw text', () => {
    const cases: Array<[string, string]> = [
      ['EXP 03/2027', '2027-03-31'],
      ['2027-03', '2027-03-31'],
      ['MAR 27', '2027-03-31'],
      ['MAR 2027', '2027-03-31'],
      ['03.2027', '2027-03-31'],
      ['Exp. date 03-27', '2027-03-31'],
    ];

    for (const [raw, expectedIso] of cases) {
      const parsed = parseExpiryDate(raw, FIXED_TODAY);
      assert.equal(parsed.raw, raw, `raw should remain untouched for "${raw}"`);
      assert.equal(parsed.iso, expectedIso, `failed for "${raw}"`);
      assert.equal(parsed.status, 'ok', `status should be ok for "${raw}"`);
    }
  });

  it('parses unambiguous day/month/year format 27/03/2027', () => {
    const parsed = parseExpiryDate('27/03/2027', FIXED_TODAY);
    assert.equal(parsed.raw, '27/03/2027');
    assert.equal(parsed.iso, '2027-03-27');
    assert.equal(parsed.status, 'ok');
  });

  it('parses Spanish, French, and Portuguese month names', () => {
    assert.equal(parseExpiryDate('ENE 2027', FIXED_TODAY).iso, '2027-01-31');
    assert.equal(parseExpiryDate('AVR 2027', FIXED_TODAY).iso, '2027-04-30');
    assert.equal(parseExpiryDate('OUT 27', FIXED_TODAY).iso, '2027-10-31');
    assert.equal(parseExpiryDate('DEZ 2027', FIXED_TODAY).iso, '2027-12-31');
    assert.equal(parseExpiryDate('DIC 2027', FIXED_TODAY).iso, '2027-12-31');
    assert.equal(parseExpiryDate('FEV 2027', FIXED_TODAY).iso, '2027-02-28');
  });

  it('resolves ambiguous numeric day/month dates conservatively to the EARLIER date', () => {
    const first = parseExpiryDate('03/04/2027', FIXED_TODAY);
    assert.equal(first.raw, '03/04/2027');
    assert.equal(first.iso, '2027-03-04');

    const swapped = parseExpiryDate('04/03/2027', FIXED_TODAY);
    assert.equal(swapped.raw, '04/03/2027');
    assert.equal(swapped.iso, '2027-03-04');
  });

  it('handles leap-year dates accurately and rejects invalid Feb 29 in non-leap years', () => {
    assert.equal(parseExpiryDate('02/2028', FIXED_TODAY).iso, '2028-02-29');
    assert.equal(parseExpiryDate('FEV 2028', FIXED_TODAY).iso, '2028-02-29');
    assert.equal(parseExpiryDate('29/02/2028', FIXED_TODAY).iso, '2028-02-29');
    assert.equal(parseExpiryDate('02/2027', FIXED_TODAY).iso, '2027-02-28');

    const invalidLeap = parseExpiryDate('29/02/2027', FIXED_TODAY);
    assert.equal(invalidLeap.raw, '29/02/2027');
    assert.equal(invalidLeap.iso, null);
    assert.equal(invalidLeap.status, 'unknown');
  });

  it('computes expired, expiring-soon (<=30 days), ok, and unknown statuses accurately', () => {
    assert.equal(parseExpiryDate('2026-12-13', FIXED_TODAY).status, 'expired');
    assert.equal(parseExpiryDate('2026-11', FIXED_TODAY).status, 'expired');
    assert.equal(parseExpiryDate('2026-12-14', FIXED_TODAY).status, 'expiring-soon');
    assert.equal(parseExpiryDate('2027-01-13', FIXED_TODAY).status, 'expiring-soon');
    assert.equal(parseExpiryDate('2027-01-14', FIXED_TODAY).status, 'ok');

    const unparseable = parseExpiryDate('LOT 98421A', FIXED_TODAY);
    assert.equal(unparseable.raw, 'LOT 98421A');
    assert.equal(unparseable.iso, null);
    assert.equal(unparseable.status, 'unknown');

    const missing = parseExpiryDate(null, FIXED_TODAY);
    assert.equal(missing.raw, null);
    assert.equal(missing.iso, null);
    assert.equal(missing.status, 'unknown');
  });
});
