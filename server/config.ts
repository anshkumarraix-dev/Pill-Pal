import {
  createGeminiClient,
  getGeminiApiKey,
  getGeminiModels,
} from './apiKeys.ts';

export { createGeminiClient, getGeminiApiKey, getGeminiModels };

export const GEMINI_MODEL: string = getGeminiModels().ocr;

export const GEMINI_TIMEOUT_MS = 15_000;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB decoded image cap
export const MAX_SCAN_BODY_BYTES = 4_200_000; // ~3 MB base64 + JSON envelope (under 4.5 MB host limit)
export const MAX_SMALL_JSON_BYTES = 16 * 1024; // 16 KB for small JSON bodies

export const SCAN_RATE_LIMIT_MAX = 10;
export const SCAN_RATE_LIMIT_WINDOW_MS = 60_000;

export const CHAT_RATE_LIMIT_MAX = 12;
export const CHAT_RATE_LIMIT_WINDOW_MS = 60_000;
export const CHAT_MESSAGE_MAX_LENGTH = 300;

export const MULTI_SCAN_RATE_LIMIT_MAX = 6;
export const MULTI_SCAN_RATE_LIMIT_WINDOW_MS = 60_000;
export const MAX_MULTI_SCAN_ITEMS = 6;

export const MAX_INTERACTION_IDS = 20;
export const MAX_SEARCH_RESULTS = 10;
export const MIN_SEARCH_QUERY_LENGTH = 2;
export const MAX_SEARCH_QUERY_LENGTH = 100;
