import type { SavedMedicine, ScheduleSlot } from '../types/medicine.ts';

export const SAVED_MEDICINES_STORAGE_KEY = 'pillpal_saved_medicines_v1';

const VALID_SLOTS = new Set<ScheduleSlot>(['morning', 'afternoon', 'night']);
const ISO_DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface StorageLoadResult {
  medicines: SavedMedicine[];
  storageBlocked: boolean;
  recoveredFromCorruption: boolean;
}

export interface StorageSaveResult {
  saved: boolean;
  storageBlocked: boolean;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeStrengthKey(strength: string | null | undefined): string {
  if (!strength) return '';
  return strength.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isDuplicateMedicine(
  savedList: readonly SavedMedicine[],
  medicineId: string,
  strength: string | null | undefined
): boolean {
  const targetStrength = normalizeStrengthKey(strength);
  return savedList.some(
    (item) =>
      item.medicineId === medicineId &&
      normalizeStrengthKey(item.strength) === targetStrength
  );
}

export function createSavedMedicineId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `med-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeOptionalString(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function sanitizeSlots(raw: unknown): ScheduleSlot[] {
  if (!Array.isArray(raw)) return [];
  const unique: ScheduleSlot[] = [];
  for (const item of raw) {
    if (
      typeof item === 'string' &&
      VALID_SLOTS.has(item as ScheduleSlot) &&
      !unique.includes(item as ScheduleSlot)
    ) {
      unique.push(item as ScheduleSlot);
    }
  }
  return unique;
}

function sanitizeTakenDates(raw: unknown): Record<string, ScheduleSlot[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, ScheduleSlot[]> = {};
  for (const [dateKey, slotList] of Object.entries(raw as Record<string, unknown>)) {
    if (!ISO_DATE_KEY_RE.test(dateKey)) continue;
    const slots = sanitizeSlots(slotList);
    if (slots.length > 0) {
      clean[dateKey] = slots;
    }
  }
  return clean;
}

function sanitizeRecord(raw: unknown): SavedMedicine | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const rec = raw as Record<string, unknown>;
  const savedId = sanitizeOptionalString(rec.savedId, 120);
  const medicineId = sanitizeOptionalString(rec.medicineId, 120);
  const inn = sanitizeOptionalString(rec.inn, 200);

  if (!savedId || !medicineId || !inn) {
    return null;
  }

  const expiryISO = sanitizeOptionalString(rec.expiryISO, 20);
  const validExpiryISO =
    expiryISO && ISO_DATE_KEY_RE.test(expiryISO) ? expiryISO : null;

  const addedAt =
    sanitizeOptionalString(rec.addedAt, 40) ?? new Date().toISOString();

  return {
    savedId,
    medicineId,
    inn,
    brandLabel: sanitizeOptionalString(rec.brandLabel, 160),
    strength: sanitizeOptionalString(rec.strength, 120),
    expiryRaw: sanitizeOptionalString(rec.expiryRaw, 80),
    expiryISO: validExpiryISO,
    slots: sanitizeSlots(rec.slots),
    takenDates: sanitizeTakenDates(rec.takenDates),
    addedAt,
  };
}

export function loadSavedMedicines(): StorageLoadResult {
  if (typeof window === 'undefined') {
    return {
      medicines: [],
      storageBlocked: false,
      recoveredFromCorruption: false,
    };
  }

  let rawText: string | null = null;
  try {
    rawText = window.localStorage.getItem(SAVED_MEDICINES_STORAGE_KEY);
  } catch {
    return {
      medicines: [],
      storageBlocked: true,
      recoveredFromCorruption: false,
    };
  }

  if (rawText === null || rawText.trim() === '') {
    return {
      medicines: [],
      storageBlocked: false,
      recoveredFromCorruption: false,
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    if (!Array.isArray(parsed)) {
      throw new Error('Invalid saved medicines root');
    }

    const sanitized: SavedMedicine[] = [];
    let droppedAny = false;
    for (const item of parsed) {
      const clean = sanitizeRecord(item);
      if (clean) {
        sanitized.push(clean);
      } else {
        droppedAny = true;
      }
    }

    if (droppedAny) {
      try {
        window.localStorage.setItem(
          SAVED_MEDICINES_STORAGE_KEY,
          JSON.stringify(sanitized)
        );
      } catch {
        // Ignore secondary write error.
      }
    }

    return {
      medicines: sanitized,
      storageBlocked: false,
      recoveredFromCorruption: droppedAny,
    };
  } catch {
    try {
      window.localStorage.removeItem(SAVED_MEDICINES_STORAGE_KEY);
    } catch {
      // Ignore cleanup error if storage became unavailable.
    }
    return {
      medicines: [],
      storageBlocked: false,
      recoveredFromCorruption: true,
    };
  }
}

export function persistSavedMedicines(
  medicines: readonly SavedMedicine[]
): StorageSaveResult {
  if (typeof window === 'undefined') {
    return { saved: false, storageBlocked: false };
  }

  try {
    // Only ever serialize validated text fields — never images or extra keys.
    const cleanPayload: SavedMedicine[] = medicines.map((item) => ({
      savedId: item.savedId,
      medicineId: item.medicineId,
      inn: item.inn,
      brandLabel: item.brandLabel,
      strength: item.strength,
      expiryRaw: item.expiryRaw,
      expiryISO: item.expiryISO,
      slots: [...item.slots],
      takenDates: { ...item.takenDates },
      addedAt: item.addedAt,
    }));
    window.localStorage.setItem(
      SAVED_MEDICINES_STORAGE_KEY,
      JSON.stringify(cleanPayload)
    );
    return { saved: true, storageBlocked: false };
  } catch {
    return { saved: false, storageBlocked: true };
  }
}

export const BACKUP_VERSION = 1;
export const MAX_BACKUP_FILE_BYTES = 200 * 1024;
export const MAX_BACKUP_RECORDS = 100;

export type BackupErrorCode =
  | 'FILE_TOO_LARGE'
  | 'INVALID_JSON'
  | 'UNSUPPORTED_VERSION'
  | 'TOO_MANY_RECORDS'
  | 'INVALID_BACKUP_FORMAT'
  | 'NO_VALID_RECORDS';

export interface PillPalBackupPayload {
  version: number;
  exportedAt: string;
  medicines: SavedMedicine[];
}

export type BackupValidationResult =
  | { ok: true; medicines: SavedMedicine[]; skippedCount: number }
  | { ok: false; code: BackupErrorCode };

export function createBackupPayload(
  medicines: readonly SavedMedicine[],
  exportedAt: string = new Date().toISOString()
): PillPalBackupPayload {
  return {
    version: BACKUP_VERSION,
    exportedAt,
    medicines: medicines.map((item) => ({
      savedId: item.savedId,
      medicineId: item.medicineId,
      inn: item.inn,
      brandLabel: item.brandLabel,
      strength: item.strength,
      expiryRaw: item.expiryRaw,
      expiryISO: item.expiryISO,
      slots: [...item.slots],
      takenDates: { ...item.takenDates },
      addedAt: item.addedAt,
    })),
  };
}

export function validateBackupJson(
  rawText: string,
  validMedicineIds: ReadonlySet<string>,
  byteSize?: number
): BackupValidationResult {
  const actualBytes =
    typeof byteSize === 'number'
      ? byteSize
      : new TextEncoder().encode(rawText).length;
  if (actualBytes > MAX_BACKUP_FILE_BYTES) {
    return { ok: false, code: 'FILE_TOO_LARGE' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, code: 'INVALID_JSON' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, code: 'INVALID_BACKUP_FORMAT' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.version !== BACKUP_VERSION) {
    return { ok: false, code: 'UNSUPPORTED_VERSION' };
  }

  if (!Array.isArray(obj.medicines)) {
    return { ok: false, code: 'INVALID_BACKUP_FORMAT' };
  }

  if (obj.medicines.length > MAX_BACKUP_RECORDS) {
    return { ok: false, code: 'TOO_MANY_RECORDS' };
  }

  const cleanList: SavedMedicine[] = [];
  let skippedCount = 0;

  for (const item of obj.medicines) {
    const clean = sanitizeRecord(item);
    if (!clean || !validMedicineIds.has(clean.medicineId)) {
      skippedCount += 1;
      continue;
    }
    cleanList.push(clean);
  }

  if (cleanList.length === 0) {
    return { ok: false, code: 'NO_VALID_RECORDS' };
  }

  return {
    ok: true,
    medicines: cleanList,
    skippedCount,
  };
}

export function mergeBackupMedicines(
  existing: readonly SavedMedicine[],
  incoming: readonly SavedMedicine[]
): {
  merged: SavedMedicine[];
  addedCount: number;
  skippedDuplicates: number;
} {
  const existingIds = new Set(existing.map((m) => m.savedId));
  const toAdd: SavedMedicine[] = [];
  let skippedDuplicates = 0;

  for (const item of incoming) {
    const duplicate =
      existingIds.has(item.savedId) ||
      isDuplicateMedicine(existing, item.medicineId, item.strength) ||
      isDuplicateMedicine(toAdd, item.medicineId, item.strength);
    if (duplicate) {
      skippedDuplicates += 1;
      continue;
    }
    existingIds.add(item.savedId);
    toAdd.push(item);
  }

  return {
    merged: [...toAdd, ...existing],
    addedCount: toAdd.length,
    skippedDuplicates,
  };
}

export function requestPersistentStorage(): void {
  if (typeof navigator === 'undefined') return;
  try {
    void navigator.storage?.persist?.().catch(() => {});
  } catch {
    // Ignore unsupported or restricted storage persist calls.
  }
}

export function clearSavedMedicines(): StorageSaveResult {
  if (typeof window === 'undefined') {
    return { saved: false, storageBlocked: false };
  }

  try {
    window.localStorage.removeItem(SAVED_MEDICINES_STORAGE_KEY);
    return { saved: true, storageBlocked: false };
  } catch {
    return { saved: false, storageBlocked: true };
  }
}
