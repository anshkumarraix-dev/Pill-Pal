import medicinesJson from '../data/medicines.json' with { type: 'json' };
import interactionsJson from '../data/interactions.json' with { type: 'json' };
import type { InteractionRule, MedicineEntry } from '../types/medicine';

export const MEDICINES_CATALOG: readonly MedicineEntry[] =
  medicinesJson as MedicineEntry[];

export const INTERACTIONS_CATALOG: readonly InteractionRule[] =
  interactionsJson as InteractionRule[];

const MEDICINES_BY_ID = new Map<string, MedicineEntry>(
  MEDICINES_CATALOG.map((entry) => [entry.id, entry])
);

export function getMedicineById(id: string): MedicineEntry | null {
  return MEDICINES_BY_ID.get(id) ?? null;
}

export function hasMedicineId(id: string): boolean {
  return MEDICINES_BY_ID.has(id);
}
