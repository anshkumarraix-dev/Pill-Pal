import { GoogleGenAI } from '@google/genai';

/**
 * Centralized Server-Only API Key & Service Configuration Registry
 * ----------------------------------------------------------------
 * All external service credentials and model identifiers are read strictly
 * from server-side environment variables (`process.env`) here and routed
 * across API routes and backend services.
 *
 * Never import this module from a `'use client'` component and never hardcode
 * literal secrets in source code. Configure values via `.env.local` locally or
 * Settings -> Secrets in deployment (see `.env.example`).
 */

export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export type GeminiCapability = 'ocr' | 'chat';

const VALID_GEMINI_MODEL_RE = /^gemini-[a-z0-9][a-z0-9.-]{1,60}$/i;
const DEPRECATED_GEMINI_MODEL_RE =
  /^(gemini-1\.5-|gemini-2\.0-|gemini-pro$)/i;

function stripWrappingQuotes(raw: string): string {
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function readEnv(name: string): string | null {
  const raw = process.env[name];
  if (typeof raw !== 'string') return null;
  const cleaned = stripWrappingQuotes(raw);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Sanitizes and validates a Gemini model name from environment variables.
 * Rejects malformed strings, placeholder values, accidentally pasted keys,
 * and deprecated model IDs—falling back safely to `fallback`.
 */
export function sanitizeGeminiModelName(
  raw: string | null | undefined,
  fallback: string = DEFAULT_GEMINI_MODEL
): string {
  if (!raw) return fallback;
  const stripped = stripWrappingQuotes(raw).replace(/^models\//i, '').trim();
  if (
    !VALID_GEMINI_MODEL_RE.test(stripped) ||
    DEPRECATED_GEMINI_MODEL_RE.test(stripped)
  ) {
    return fallback;
  }
  return stripped;
}

/**
 * Server-only Gemini API key used by the OCR scanning route.
 */
export function getGeminiApiKey(): string | null {
  return readEnv('GEMINI_API_KEY');
}

/**
 * Validated model identifiers for Gemini OCR and Ask PillPal classification.
 * Defaults to `gemini-4-hydrogen` unless overridden via `GEMINI_MODEL` / `GEMINI_CHAT_MODEL`.
 */
export function getGeminiModels(): {
  ocr: string;
  chat: string;
} {
  const baseModel = sanitizeGeminiModelName(
    readEnv('GEMINI_MODEL'),
    DEFAULT_GEMINI_MODEL
  );
  return {
    ocr: baseModel,
    chat: sanitizeGeminiModelName(readEnv('GEMINI_CHAT_MODEL'), baseModel),
  };
}

/**
 * Kill switch for Ask PillPal chat: requires CHAT_ENABLED="true" and a Gemini API key.
 */
export function isChatEnabled(): boolean {
  return process.env['CHAT_ENABLED'] === 'true' && Boolean(getGeminiApiKey());
}

/**
 * Ordered list of validated Gemini model candidates for a capability,
 * placing the configured primary model first and a fast fallback model second
 * to handle temporary upstream 503 high-demand spikes gracefully.
 */
export function getGeminiModelCandidates(
  capability: GeminiCapability
): string[] {
  const primary = getGeminiModels()[capability];
  return primary === FALLBACK_GEMINI_MODEL
    ? [primary]
    : [primary, FALLBACK_GEMINI_MODEL];
}

/**
 * Determines whether a Gemini SDK error should trigger an automatic fallback
 * attempt to the secondary model (e.g. 503 UNAVAILABLE demand spikes,
 * 404 model unavailable, or unexpected model name format).
 */
export function isFallbackEligibleGeminiError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const rec = error as { status?: unknown; code?: unknown; message?: unknown };
  const status = typeof rec.status === 'number' ? rec.status : Number(rec.code);
  const message =
    typeof rec.message === 'string' ? rec.message.toLowerCase() : '';

  if (status === 503 || status === 500 || status === 504 || status === 404) {
    return true;
  }
  if (
    message.includes('unavailable') ||
    message.includes('high demand') ||
    message.includes('overloaded') ||
    message.includes('unexpected model name format') ||
    message.includes('is not found')
  ) {
    return true;
  }
  return false;
}

/**
 * Maps Gemini API error payloads into clear user-facing HTTP status + message
 * without exposing internal secrets.
 */
export function classifyGeminiApiError(error: unknown): {
  status: number;
  message: string;
} {
  const rec = (error ?? {}) as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
  };
  const code = typeof rec.status === 'number' ? rec.status : Number(rec.code);
  const msg = typeof rec.message === 'string' ? rec.message.toLowerCase() : '';

  if (
    code === 429 ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota')
  ) {
    return {
      status: 429,
      message:
        'Your Gemini API quota limit has been reached. Please update GEMINI_API_KEY in Settings > Secrets or try again shortly.',
    };
  }
  if (
    code === 403 ||
    code === 401 ||
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied')
  ) {
    return {
      status: 403,
      message:
        'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message:
      'Label scanning is temporarily unavailable due to high demand. Please try again shortly.',
  };
}

/**
 * Shared server-side `@google/genai` client factory with required telemetry
 * headers. Returns `null` when `GEMINI_API_KEY` is not configured.
 */
export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Optional deployed application origin URL (`APP_URL`).
 */
export function getAppUrl(): string | null {
  return readEnv('APP_URL');
}

/**
 * Non-sensitive boolean availability check (safe for diagnostics; never returns values).
 */
export function getApiKeyStatus(): {
  geminiConfigured: boolean;
  appUrlConfigured: boolean;
} {
  return {
    geminiConfigured: Boolean(getGeminiApiKey()),
    appUrlConfigured: Boolean(getAppUrl()),
  };
}
