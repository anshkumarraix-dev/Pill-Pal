import type { ExpiryStatus, ParsedExpiry } from '../types/medicine.ts';

const EXPIRING_SOON_DAYS = 30;
const MS_PER_DAY = 86_400_000;

const MONTH_NAME_MAP: Readonly<Record<string, number>> = {
  // English
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
  // Spanish
  ene: 1,
  enero: 1,
  febrero: 2,
  marzo: 3,
  abr: 4,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  ago: 8,
  agosto: 8,
  set: 9,
  septiembre: 9,
  octubre: 10,
  noviembre: 11,
  dic: 12,
  diciembre: 12,
  // French
  janv: 1,
  janvier: 1,
  fev: 2,
  fevr: 2,
  fevrier: 2,
  mars: 3,
  avr: 4,
  avril: 4,
  mai: 5,
  juin: 6,
  juil: 7,
  juillet: 7,
  aou: 8,
  aout: 8,
  septembre: 9,
  octobre: 10,
  novembre: 11,
  decembre: 12,
  // Portuguese
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  maio: 5,
  junho: 6,
  julho: 7,
  setembro: 9,
  out: 10,
  outubro: 10,
  novembro: 11,
  dez: 12,
  dezembro: 12,
};

function expandYear(yearStr: string): number | null {
  const num = Number(yearStr);
  if (!Number.isInteger(num)) return null;
  if (yearStr.length === 2) {
    return 2000 + num;
  }
  if (yearStr.length === 4 && num >= 1990 && num <= 2150) {
    return num;
  }
  return null;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeExpiryStatus(
  iso: string | null,
  referenceDate: Date = new Date()
): ExpiryStatus {
  if (!iso) return 'unknown';

  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) {
    return 'unknown';
  }

  const expiryUtcMs = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const todayUtcMs = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );

  const diffDays = Math.round((expiryUtcMs - todayUtcMs) / MS_PER_DAY);
  if (diffDays < 0) return 'expired';
  if (diffDays <= EXPIRING_SOON_DAYS) return 'expiring-soon';
  return 'ok';
}

function preprocessExpiryInput(raw: string): string {
  let text = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  // If both MFG and EXP appear in one string, focus on the part starting at EXP/CAD/VAL/VENC
  const expAnchor = text.match(
    /\b(?:exp(?:iry|iration)?(?:\.?\s*date)?|use\s*by|best\s*before|cad(?:ucidad)?|val(?:idade)?|venc(?:imiento)?|bbe)\b\s*[:.\-]?\s*(.+)$/i
  );
  if (expAnchor?.[1]) {
    text = expAnchor[1].trim();
  }

  return text
    .replace(/[,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseToIso(cleaned: string): string | null {
  if (!cleaned) return null;

  // 1. ISO full date: YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD
  const ymd = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymd) {
    const year = expandYear(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (year && isValidCalendarDate(year, month, day)) {
      return formatIsoDate(year, month, day);
    }
    return null;
  }

  // 2. ISO month-only: YYYY-MM, YYYY/MM, YYYY.MM -> last day of month
  const ym = cleaned.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (ym) {
    const year = expandYear(ym[1]);
    const month = Number(ym[2]);
    if (year && month >= 1 && month <= 12) {
      return formatIsoDate(year, month, lastDayOfMonth(year, month));
    }
    return null;
  }

  // 3. Numeric 3-part date: DD/MM/YYYY, MM/DD/YYYY, DD.MM.YY, etc.
  const dmy = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (dmy) {
    const first = Number(dmy[1]);
    const second = Number(dmy[2]);
    const year = expandYear(dmy[3]);
    if (!year) return null;

    const candidates: string[] = [];
    // Interpret as DD/MM/YYYY
    if (isValidCalendarDate(year, second, first)) {
      candidates.push(formatIsoDate(year, second, first));
    }
    // Interpret as MM/DD/YYYY
    if (isValidCalendarDate(year, first, second)) {
      const iso = formatIsoDate(year, first, second);
      if (!candidates.includes(iso)) {
        candidates.push(iso);
      }
    }

    if (candidates.length === 0) return null;
    // Conservative rule: when ambiguous (both values <= 12), pick the EARLIER valid date
    candidates.sort();
    return candidates[0];
  }

  // 4. Numeric month-only: MM/YYYY, MM.YYYY, MM-YY, MM/YY -> last day of month
  const my = cleaned.match(/^(\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (my) {
    const month = Number(my[1]);
    const year = expandYear(my[2]);
    if (year && month >= 1 && month <= 12) {
      return formatIsoDate(year, month, lastDayOfMonth(year, month));
    }
    return null;
  }

  // 5. Named month with day: DD MON YYYY or DD-MON-YY
  const dMonY = cleaned.match(
    /^(\d{1,2})[\s\-./]+([a-zA-Z]{3,12})\.?[\s\-./]+(\d{2}|\d{4})$/
  );
  if (dMonY) {
    const day = Number(dMonY[1]);
    const month = MONTH_NAME_MAP[dMonY[2].toLowerCase()];
    const year = expandYear(dMonY[3]);
    if (year && month && isValidCalendarDate(year, month, day)) {
      return formatIsoDate(year, month, day);
    }
    return null;
  }

  // 6. Named month first with day: MON DD YYYY
  const monDY = cleaned.match(
    /^([a-zA-Z]{3,12})\.?[\s\-./]+(\d{1,2})[\s\-./]+(\d{2}|\d{4})$/
  );
  if (monDY) {
    const month = MONTH_NAME_MAP[monDY[1].toLowerCase()];
    const day = Number(monDY[2]);
    const year = expandYear(monDY[3]);
    if (year && month && isValidCalendarDate(year, month, day)) {
      return formatIsoDate(year, month, day);
    }
    return null;
  }

  // 7. Named month-only: MAR 27, MAR 2027, ENE 2027, AVR-28 -> last day of month
  const monY = cleaned.match(
    /^([a-zA-Z]{3,12})\.?[\s\-./]+(\d{2}|\d{4})$/
  );
  if (monY) {
    const month = MONTH_NAME_MAP[monY[1].toLowerCase()];
    const year = expandYear(monY[2]);
    if (year && month) {
      return formatIsoDate(year, month, lastDayOfMonth(year, month));
    }
    return null;
  }

  // 8. Year then named month: 2027 MAR -> last day of month
  const yMon = cleaned.match(/^(\d{4})[\s\-./]+([a-zA-Z]{3,12})\.?$/);
  if (yMon) {
    const year = expandYear(yMon[1]);
    const month = MONTH_NAME_MAP[yMon[2].toLowerCase()];
    if (year && month) {
      return formatIsoDate(year, month, lastDayOfMonth(year, month));
    }
    return null;
  }

  return null;
}

export function parseExpiryDate(
  expiryRaw: string | null | undefined,
  referenceDate: Date = new Date()
): ParsedExpiry {
  const raw = typeof expiryRaw === 'string' && expiryRaw.trim().length > 0
    ? expiryRaw
    : null;

  if (!raw) {
    return { raw: null, iso: null, status: 'unknown' };
  }

  const cleaned = preprocessExpiryInput(raw);
  const iso = parseToIso(cleaned);
  const status = computeExpiryStatus(iso, referenceDate);

  return { raw, iso, status };
}
