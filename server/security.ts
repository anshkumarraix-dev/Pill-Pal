import { NextRequest, NextResponse } from 'next/server';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  type AllowedImageMimeType,
} from './config';
import type { ApiErrorBody, ApiErrorCode } from '@/types/medicine';

const ALLOWED_MIME_SET = new Set<string>(ALLOWED_IMAGE_MIME_TYPES);
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

function buildSecurityHeaders(
  req: NextRequest,
  extraHeaders?: Record<string, string>
): Headers {
  const headers = new Headers(extraHeaders);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Cache-Control', 'no-store');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set('Vary', 'Origin');

  const origin = req.headers.get('origin');
  if (origin && isSameOrigin(req, origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
  }
  return headers;
}

export function isSameOrigin(req: NextRequest, originHeader: string): boolean {
  try {
    const parsedOrigin = new URL(originHeader);
    const forwardedHost = req.headers
      .get('x-forwarded-host')
      ?.split(',')[0]
      ?.trim()
      .toLowerCase();
    const hostHeader = req.headers.get('host')?.trim().toLowerCase();
    const expectedHost = forwardedHost || hostHeader;
    if (!expectedHost) return false;
    return parsedOrigin.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

export function enforceSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin');
  if (!origin) return null;
  if (!isSameOrigin(req, origin)) {
    return apiErrorResponse(req, 'FORBIDDEN_ORIGIN', 403);
  }
  return null;
}

export function apiJsonResponse<T>(
  req: NextRequest,
  data: T,
  status: number = 200,
  extraHeaders?: Record<string, string>
): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: buildSecurityHeaders(req, extraHeaders),
  });
}

export function apiErrorResponse(
  req: NextRequest,
  code: ApiErrorCode,
  status: number,
  extraHeaders?: Record<string, string>
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code } },
    {
      status,
      headers: buildSecurityHeaders(req, extraHeaders),
    }
  );
}

export async function readBoundedJsonBody(
  req: NextRequest,
  maxBytes: number
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; code: 'PAYLOAD_TOO_LARGE' | 'INVALID_JSON'; status: number }
> {
  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false, code: 'PAYLOAD_TOO_LARGE', status: 413 };
    }
  }

  let rawBytes: Uint8Array;
  try {
    if (req.body) {
      const reader = req.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel();
            return { ok: false, code: 'PAYLOAD_TOO_LARGE', status: 413 };
          }
          chunks.push(value);
        }
      }

      rawBytes = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        rawBytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
    } else {
      const buf = new Uint8Array(await req.arrayBuffer());
      if (buf.byteLength > maxBytes) {
        return { ok: false, code: 'PAYLOAD_TOO_LARGE', status: 413 };
      }
      rawBytes = buf;
    }
  } catch {
    return { ok: false, code: 'INVALID_JSON', status: 400 };
  }

  if (rawBytes.byteLength === 0) {
    return { ok: false, code: 'INVALID_JSON', status: 400 };
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(rawBytes);
    const parsed: unknown = JSON.parse(text);
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, code: 'INVALID_JSON', status: 400 };
  }
}

function matchesImageMagicBytes(
  buffer: Buffer,
  mimeType: AllowedImageMimeType
): boolean {
  if (mimeType === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function validateScanImagePayload(
  imageBase64: unknown,
  mimeType: unknown
):
  | {
      ok: true;
      cleanBase64: string;
      mimeType: AllowedImageMimeType;
      byteLength: number;
    }
  | { ok: false; code: ApiErrorCode; status: number } {
  if (typeof mimeType !== 'string' || !ALLOWED_MIME_SET.has(mimeType)) {
    return { ok: false, code: 'INVALID_MIME_TYPE', status: 400 };
  }

  if (typeof imageBase64 !== 'string') {
    return { ok: false, code: 'INVALID_BASE64', status: 400 };
  }

  const cleaned = imageBase64.replace(/\s+/g, '');
  if (
    cleaned.length === 0 ||
    cleaned.length % 4 !== 0 ||
    !BASE64_PATTERN.test(cleaned)
  ) {
    return { ok: false, code: 'INVALID_BASE64', status: 400 };
  }

  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  const estimatedBytes = Math.floor((cleaned.length * 3) / 4) - padding;
  if (estimatedBytes <= 0) {
    return { ok: false, code: 'INVALID_BASE64', status: 400 };
  }
  if (estimatedBytes > MAX_IMAGE_BYTES) {
    return { ok: false, code: 'IMAGE_TOO_LARGE', status: 413 };
  }

  const decoded = Buffer.from(cleaned, 'base64');
  if (decoded.byteLength === 0) {
    return { ok: false, code: 'INVALID_BASE64', status: 400 };
  }
  if (decoded.byteLength > MAX_IMAGE_BYTES) {
    return { ok: false, code: 'IMAGE_TOO_LARGE', status: 413 };
  }

  const typedMime = mimeType as AllowedImageMimeType;
  if (!matchesImageMagicBytes(decoded, typedMime)) {
    return { ok: false, code: 'INVALID_IMAGE_DATA', status: 400 };
  }

  return {
    ok: true,
    cleanBase64: cleaned,
    mimeType: typedMime,
    byteLength: decoded.byteLength,
  };
}
