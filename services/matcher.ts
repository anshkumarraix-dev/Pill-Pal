import { MEDICINES_CATALOG } from '../server/catalog.ts';
import type {
  ExtractedLabel,
  IngredientMatchResult,
  MatchSource,
  MedicineEntry,
  ScanMatchStatus,
} from '../types/medicine.ts';

export const CONFIDENCE_THRESHOLD = 0.6;

const TRAILING_SALT_AND_FORM_PHRASES: readonly string[] = [
  'acid tartrate',
  'sodium phosphate',
  'potassium clavulanate',
  'extended release',
  'sustained release',
  'modified release',
  'delayed release',
  'controlled release',
  'gastro resistant',
  'enteric coated',
  'film coated',
  'dihydrochloride',
  'hydrochloride',
  'monohydrate',
  'dihydrate',
  'trihydrate',
  'hemihydrate',
  'anhydrous',
  'bitartrate',
  'tartrate',
  'besylate',
  'besilate',
  'maleate',
  'mesylate',
  'sulfate',
  'sulphate',
  'phosphate',
  'acetate',
  'succinate',
  'fumarate',
  'citrate',
  'gluconate',
  'benzoate',
  'carbonate',
  'bicarbonate',
  'bromide',
  'chloride',
  'nitrate',
  'oxide',
  'stearate',
  'sodium',
  'potassium',
  'calcium',
  'magnesium',
  'lysine',
  'arginine',
  'hcl',
  'tablets',
  'tablet',
  'capsules',
  'capsule',
  'caplets',
  'caplet',
  'syrup',
  'suspension',
  'inhaler',
  'aerosol',
  'solution',
  'powder',
  'sachet',
  'sachets',
  'injection',
  'drops',
  'bp',
  'usp',
  'ip',
  'nf',
  'ph eur',
  'ep',
];

export function normalizeIngredientName(raw: string): string {
  const base = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|ug|µg|g|ml|iu|%|w\/v|w\/w)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!base) return '';

  let current = base;
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of TRAILING_SALT_AND_FORM_PHRASES) {
      const ending = ` ${suffix}`;
      if (current.endsWith(ending)) {
        const candidate = current.slice(0, -ending.length).trim();
        if (candidate.length > 0) {
          current = candidate;
          changed = true;
          break;
        }
      }
    }
  }

  return current;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const aChar = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j += 1) {
      const cost = aChar === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    const swap = prev;
    prev = curr;
    curr = swap;
  }

  return prev[b.length];
}

function scorePair(
  normalizedInput: string,
  normalizedCandidate: string,
  exactWeight: number,
  fuzzyWeight: number
): number {
  if (!normalizedInput || !normalizedCandidate) return 0;
  if (normalizedInput === normalizedCandidate) return exactWeight;

  const maxLen = Math.max(normalizedInput.length, normalizedCandidate.length);
  const minLen = Math.min(normalizedInput.length, normalizedCandidate.length);
  if (minLen < 4) return 0;

  const dist = levenshteinDistance(normalizedInput, normalizedCandidate);
  // Allow at most 1-character OCR edit to prevent look-alike drug confusion (e.g. prednisone vs prednisolone).
  if (dist > 1) return 0;

  // Reject same-length final-character substitutions (e.g. ibuprofex vs ibuprofen).
  if (
    normalizedInput.length === normalizedCandidate.length &&
    normalizedInput.slice(-1) !== normalizedCandidate.slice(-1)
  ) {
    return 0;
  }

  const similarity = 1 - dist / maxLen;
  if (similarity < 0.8) return 0;

  return Number((similarity * fuzzyWeight).toFixed(3));
}

export function matchSingleIngredient(
  inputName: string,
  strength: string | null = null,
  catalog: readonly MedicineEntry[] = MEDICINES_CATALOG
): IngredientMatchResult {
  const normalized = normalizeIngredientName(inputName);
  if (!normalized) {
    return {
      inputName,
      normalized: '',
      strength,
      matched: false,
      medicineId: null,
      inn: null,
      confidence: 0,
      matchedBy: 'none',
    };
  }

  let bestEntry: MedicineEntry | null = null;
  let bestScore = 0;
  let bestSource: MatchSource = 'none';

  for (const entry of catalog) {
    const innNorm = normalizeIngredientName(entry.inn);
    const innScore = scorePair(normalized, innNorm, 1.0, 0.96);
    if (innScore > bestScore) {
      bestScore = innScore;
      bestEntry = entry;
      bestSource = 'inn';
    }

    for (const alias of entry.aliases) {
      const aliasNorm = normalizeIngredientName(alias);
      const aliasScore = scorePair(normalized, aliasNorm, 0.95, 0.92);
      if (aliasScore > bestScore) {
        bestScore = aliasScore;
        bestEntry = entry;
        bestSource = 'alias';
      }
    }

    for (const brand of entry.brandExamples) {
      const brandNorm = normalizeIngredientName(brand);
      const brandScore = scorePair(normalized, brandNorm, 0.72, 0.7);
      if (brandScore > bestScore) {
        bestScore = brandScore;
        bestEntry = entry;
        bestSource = 'brand';
      }
    }
  }

  if (!bestEntry || bestScore < CONFIDENCE_THRESHOLD) {
    return {
      inputName,
      normalized,
      strength,
      matched: false,
      medicineId: null,
      inn: null,
      confidence: Number(bestScore.toFixed(3)),
      matchedBy: 'none',
    };
  }

  return {
    inputName,
    normalized,
    strength,
    matched: true,
    medicineId: bestEntry.id,
    inn: bestEntry.inn,
    confidence: Number(bestScore.toFixed(3)),
    matchedBy: bestSource,
  };
}

export interface LabelMatchOutcome {
  status: ScanMatchStatus;
  matches: IngredientMatchResult[];
  entry: MedicineEntry | null;
}

export function matchExtractedLabel(
  extracted: ExtractedLabel,
  catalog: readonly MedicineEntry[] = MEDICINES_CATALOG
): LabelMatchOutcome {
  if (extracted.legibility === 'unreadable') {
    return { status: 'unreadable', matches: [], entry: null };
  }

  const cleanedIngredients = (extracted.ingredients ?? []).filter(
    (item) => typeof item?.name === 'string' && item.name.trim().length > 0
  );

  // Fallback to brandName ONLY when no active ingredients were printed/extracted
  if (cleanedIngredients.length === 0) {
    if (extracted.brandName && extracted.brandName.trim().length > 0) {
      const brandMatch = matchSingleIngredient(
        extracted.brandName.trim(),
        extracted.strengthRaw,
        catalog
      );
      if (brandMatch.matched && brandMatch.medicineId) {
        const entry =
          catalog.find((item) => item.id === brandMatch.medicineId) ?? null;
        return {
          status: entry ? 'matched' : 'unknown',
          matches: [brandMatch],
          entry,
        };
      }
      return {
        status: 'unknown',
        matches: [brandMatch],
        entry: null,
      };
    }
    return { status: 'unknown', matches: [], entry: null };
  }

  const matches = cleanedIngredients.map((item) =>
    matchSingleIngredient(item.name.trim(), item.strength ?? null, catalog)
  );

  const matchedItems = matches.filter((m) => m.matched && m.medicineId);
  const unmatchedItems = matches.filter((m) => !m.matched);

  if (matchedItems.length === 0) {
    return { status: 'unknown', matches, entry: null };
  }

  // Safety rule: combination product with ANY unmatched ingredient -> partial-combo, NO guidance entry
  if (unmatchedItems.length > 0) {
    return { status: 'partial-combo', matches, entry: null };
  }

  const primaryId = matchedItems[0].medicineId;
  const primaryEntry =
    catalog.find((item) => item.id === primaryId) ?? null;

  return {
    status: primaryEntry ? 'matched' : 'unknown',
    matches,
    entry: primaryEntry,
  };
}

export function searchMedicinesCatalog(
  query: string,
  limit: number = 10,
  catalog: readonly MedicineEntry[] = MEDICINES_CATALOG
): MedicineEntry[] {
  const normalizedQuery = normalizeIngredientName(query);
  const rawLower = query.trim().toLowerCase();
  if (rawLower.length < 2) return [];

  const scored: { entry: MedicineEntry; score: number }[] = [];

  for (const entry of catalog) {
    let best = 0;

    const innNorm = normalizeIngredientName(entry.inn);
    if (innNorm === normalizedQuery) best = Math.max(best, 100);
    else if (innNorm.startsWith(normalizedQuery) && normalizedQuery.length >= 2)
      best = Math.max(best, 90);
    else if (innNorm.includes(normalizedQuery) && normalizedQuery.length >= 2)
      best = Math.max(best, 75);
    else {
      const fuzzy = scorePair(normalizedQuery, innNorm, 1.0, 0.96);
      if (fuzzy >= CONFIDENCE_THRESHOLD) best = Math.max(best, fuzzy * 70);
    }

    for (const alias of entry.aliases) {
      const aliasNorm = normalizeIngredientName(alias);
      if (aliasNorm === normalizedQuery) best = Math.max(best, 95);
      else if (aliasNorm.startsWith(normalizedQuery) && normalizedQuery.length >= 2)
        best = Math.max(best, 85);
      else if (aliasNorm.includes(normalizedQuery) && normalizedQuery.length >= 2)
        best = Math.max(best, 70);
      else {
        const fuzzy = scorePair(normalizedQuery, aliasNorm, 0.95, 0.92);
        if (fuzzy >= CONFIDENCE_THRESHOLD) best = Math.max(best, fuzzy * 65);
      }
    }

    for (const brand of entry.brandExamples) {
      const brandNorm = normalizeIngredientName(brand);
      if (brandNorm === normalizedQuery) best = Math.max(best, 72);
      else if (brandNorm.startsWith(normalizedQuery) && normalizedQuery.length >= 2)
        best = Math.max(best, 64);
      else if (brandNorm.includes(normalizedQuery) && normalizedQuery.length >= 2)
        best = Math.max(best, 55);
      else {
        const fuzzy = scorePair(normalizedQuery, brandNorm, 0.72, 0.7);
        if (fuzzy >= CONFIDENCE_THRESHOLD) best = Math.max(best, fuzzy * 50);
      }
    }

    if (entry.atcCode.toLowerCase().includes(rawLower)) {
      best = Math.max(best, 50);
    }

    if (best > 0) {
      scored.push({ entry, score: best });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.entry.inn.localeCompare(b.entry.inn))
    .slice(0, limit)
    .map((item) => item.entry);
}
