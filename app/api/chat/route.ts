import { NextRequest } from 'next/server';
import { isChatEnabled } from '@/server/apiKeys';
import {
  CHAT_MESSAGE_MAX_LENGTH,
  CHAT_RATE_LIMIT_MAX,
  CHAT_RATE_LIMIT_WINDOW_MS,
  MAX_SMALL_JSON_BYTES,
} from '@/server/config';
import {
  checkSlidingWindowRateLimit,
  extractClientIp,
} from '@/server/rateLimit';
import {
  apiErrorResponse,
  apiJsonResponse,
  enforceSameOrigin,
  readBoundedJsonBody,
} from '@/server/security';
import { handleChatMessage } from '@/services/chat';
import type { SupportedLanguage } from '@/types/medicine';

export const runtime = 'nodejs';
export const maxDuration = 30;

const VALID_LANGUAGES = new Set<SupportedLanguage>([
  'en',
  'es',
  'fr',
  'pt',
  'hi',
  'ar',
]);

export async function POST(req: NextRequest) {
  const originError = enforceSameOrigin(req);
  if (originError) return originError;

  if (!isChatEnabled()) {
    return apiErrorResponse(req, 'CHAT_DISABLED', 503);
  }

  const clientIp = extractClientIp(req.headers);
  const limit = checkSlidingWindowRateLimit(
    `chat:${clientIp}`,
    Date.now(),
    CHAT_RATE_LIMIT_MAX,
    CHAT_RATE_LIMIT_WINDOW_MS
  );
  if (!limit.allowed) {
    return apiErrorResponse(req, 'RATE_LIMITED', 429, {
      'Retry-After': String(limit.retryAfterSeconds),
    });
  }

  const parsedBody = await readBoundedJsonBody(req, MAX_SMALL_JSON_BYTES);
  if (!parsedBody.ok) {
    return apiErrorResponse(req, parsedBody.code, parsedBody.status);
  }

  if (
    !parsedBody.data ||
    typeof parsedBody.data !== 'object' ||
    Array.isArray(parsedBody.data)
  ) {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  const { message, language, contextMedicineId } = parsedBody.data as {
    message?: unknown;
    language?: unknown;
    contextMedicineId?: unknown;
  };

  if (typeof message !== 'string') {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  const trimmedMessage = message.trim();
  if (
    trimmedMessage.length < 1 ||
    trimmedMessage.length > CHAT_MESSAGE_MAX_LENGTH
  ) {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  if (
    typeof language !== 'string' ||
    !VALID_LANGUAGES.has(language as SupportedLanguage)
  ) {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  if (
    contextMedicineId !== undefined &&
    typeof contextMedicineId !== 'string'
  ) {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  const cleanContextId =
    typeof contextMedicineId === 'string' && contextMedicineId.trim().length > 0
      ? contextMedicineId.trim().toLowerCase()
      : undefined;

  const result = await handleChatMessage({
    message: trimmedMessage,
    language: language as SupportedLanguage,
    contextMedicineId: cleanContextId,
  });

  return apiJsonResponse(req, result, 200, {
    'X-RateLimit-Remaining': String(limit.remaining),
  });
}
