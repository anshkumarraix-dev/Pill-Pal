import {
  INTERACTIONS_CATALOG,
  MEDICINES_CATALOG,
} from '../server/catalog.ts';
import { MAX_MULTI_SCAN_ITEMS } from '../server/config.ts';
import type {
  ExtractedLabel,
  InteractionCheckResult,
  InteractionRule,
  MedicineEntry,
  MultiScanApiResponse,
  MultiScanDuplicateAlert,
  MultiScanItemResult,
} from '../types/medicine.ts';
import { parseExpiryDate } from './expiry.ts';
import { matchExtractedLabel } from './matcher.ts';

export function evaluateMultiScanItems(
  rawItems: readonly ExtractedLabel[],
  packagesVisible: number,
  catalog: readonly MedicineEntry[] = MEDICINES_CATALOG,
  interactionsCatalog: readonly InteractionRule[] = INTERACTIONS_CATALOG
): MultiScanApiResponse {
  const capped = rawItems.slice(0, MAX_MULTI_SCAN_ITEMS);

  const items: MultiScanItemResult[] = capped.map((extracted, index) => {
    const matchOutcome = matchExtractedLabel(extracted, catalog);
    const expiry = parseExpiryDate(extracted.expiryRaw);
    return {
      index,
      extracted,
      status: matchOutcome.status,
      matches: matchOutcome.matches,
      entry: matchOutcome.entry,
      expiry: {
        raw: expiry.raw,
        iso: expiry.iso,
        status: expiry.status,
      },
    };
  });

  const matchedItems = items.filter(
    (item): item is MultiScanItemResult & { entry: MedicineEntry } =>
      item.status === 'matched' && item.entry !== null
  );
  const unchecked = items.length - matchedItems.length;

  const matchedIdSet = new Set(matchedItems.map((m) => m.entry.id));
  const interactions: InteractionCheckResult[] = interactionsCatalog
    .filter((rule) => matchedIdSet.has(rule.a) && matchedIdSet.has(rule.b))
    .sort((a, b) => {
      if (a.severity === b.severity) return 0;
      return a.severity === 'red' ? -1 : 1;
    })
    .map((rule) => ({
      a: rule.a,
      b: rule.b,
      severity: rule.severity,
      message: rule.message,
      sourceStatus: rule.sourceStatus,
    }));

  const duplicates: MultiScanDuplicateAlert[] = [];

  // (b.1) Same medicine id appearing 2+ times
  const byMedicineId = new Map<
    string,
    { inn: string; indices: number[] }
  >();
  for (const item of matchedItems) {
    const existing = byMedicineId.get(item.entry.id);
    if (existing) {
      existing.indices.push(item.index);
    } else {
      byMedicineId.set(item.entry.id, {
        inn: item.entry.inn,
        indices: [item.index],
      });
    }
  }
  for (const [medId, info] of byMedicineId.entries()) {
    if (info.indices.length >= 2) {
      duplicates.push({
        type: 'same-medicine',
        medicineIds: [medId],
        inns: [info.inn],
        indices: info.indices,
      });
    }
  }

  // (b.2) Different medicines sharing the same 5-char ATC chemical subgroup
  const byAtcSubgroup = new Map<
    string,
    { medicineIds: Set<string>; inns: Set<string>; indices: number[] }
  >();
  for (const item of matchedItems) {
    const code = item.entry.atcCode.trim().toUpperCase();
    if (code.length < 5) continue;
    const subgroup = code.slice(0, 5);
    const existing = byAtcSubgroup.get(subgroup);
    if (existing) {
      existing.medicineIds.add(item.entry.id);
      existing.inns.add(item.entry.inn);
      existing.indices.push(item.index);
    } else {
      byAtcSubgroup.set(subgroup, {
        medicineIds: new Set([item.entry.id]),
        inns: new Set([item.entry.inn]),
        indices: [item.index],
      });
    }
  }
  for (const [subgroup, group] of byAtcSubgroup.entries()) {
    if (group.medicineIds.size >= 2) {
      duplicates.push({
        type: 'same-atc-subgroup',
        atcSubgroup: subgroup,
        medicineIds: Array.from(group.medicineIds),
        inns: Array.from(group.inns),
        indices: group.indices,
      });
    }
  }

  return {
    items,
    interactions,
    duplicates,
    unchecked,
    packagesVisible: Math.max(0, packagesVisible),
  };
}
