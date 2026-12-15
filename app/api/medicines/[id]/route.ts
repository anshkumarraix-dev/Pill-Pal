import { NextRequest } from 'next/server';
import { getMedicineById } from '@/server/catalog';
import {
  apiErrorResponse,
  apiJsonResponse,
  enforceSameOrigin,
} from '@/server/security';

export const runtime = 'nodejs';

const SAFE_ID_PATTERN = /^[a-z0-9-]{1,64}$/;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = enforceSameOrigin(req);
  if (originError) return originError;

  const { id } = await context.params;
  const trimmed = typeof id === 'string' ? id.trim().toLowerCase() : '';
  if (!SAFE_ID_PATTERN.test(trimmed)) {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  const entry = getMedicineById(trimmed);
  if (!entry) {
    return apiErrorResponse(req, 'NOT_FOUND', 404);
  }

  return apiJsonResponse(req, entry, 200);
}
