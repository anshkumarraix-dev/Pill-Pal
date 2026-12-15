import { NextRequest } from 'next/server';
import { MAX_SCAN_BODY_BYTES } from '@/server/config';
import {
  checkSlidingWindowRateLimit,
  extractClientIp,
} from '@/server/rateLimit';
import {
  apiErrorResponse,
  apiJsonResponse,
  enforceSameOrigin,
  readBoundedJsonBody,
  validateScanImagePayload,
} from '@/server/security';
import { parseExpiryDate } from '@/services/expiry';
import {
  GeminiOcrError,
  extractMedicineLabelWithGemini,
} from '@/services/gemini';
import { matchExtractedLabel } from '@/services/matcher';
import type { ScanApiResponse } from '@/types/medicine';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const originError = enforceSameOrigin(req);
  if (originError) return originError;

  const clientIp = extractClientIp(req.headers);
  const limit = checkSlidingWindowRateLimit(clientIp);
  if (!limit.allowed) {
    return apiErrorResponse(req, 'RATE_LIMITED', 429, {
      'Retry-After': String(limit.retryAfterSeconds),
    });
  }

  const parsedBody = await readBoundedJsonBody(req, MAX_SCAN_BODY_BYTES);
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

  const { imageBase64, mimeType } = parsedBody.data as {
    imageBase64?: unknown;
    mimeType?: unknown;
  };

  const validated = validateScanImagePayload(imageBase64, mimeType);
  if (!validated.ok) {
    return apiErrorResponse(req, validated.code, validated.status);
  }

  let extracted;
  try {
    extracted = await extractMedicineLabelWithGemini(
      validated.cleanBase64,
      validated.mimeType
    );
  } catch (err) {
    if (err instanceof GeminiOcrError) {
      if (err.code === 'TIMEOUT') {
        return apiErrorResponse(req, 'TIMEOUT', 504);
      }
      if (err.code === 'UNREADABLE') {
        return apiErrorResponse(req, 'UNREADABLE', 422);
      }
      return apiErrorResponse(req, 'UPSTREAM_ERROR', 502);
    }
    return apiErrorResponse(req, 'UPSTREAM_ERROR', 502);
  }

  const matchOutcome = matchExtractedLabel(extracted);
  const expiry = parseExpiryDate(extracted.expiryRaw);

  const responsePayload: ScanApiResponse = {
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

  return apiJsonResponse(req, responsePayload, 200, {
    'X-RateLimit-Remaining': String(limit.remaining),
  });
}
