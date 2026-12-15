import { NextRequest } from 'next/server';
import { INTERACTIONS_CATALOG, hasMedicineId } from '@/server/catalog';
import { MAX_INTERACTION_IDS, MAX_SMALL_JSON_BYTES } from '@/server/config';
import {
  apiErrorResponse,
  apiJsonResponse,
  enforceSameOrigin,
  readBoundedJsonBody,
} from '@/server/security';
import type { InteractionCheckResult } from '@/types/medicine';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const originError = enforceSameOrigin(req);
  if (originError) return originError;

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

  const { ids } = parsedBody.data as { ids?: unknown };
  if (!Array.isArray(ids)) {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  if (ids.length > MAX_INTERACTION_IDS) {
    return apiErrorResponse(req, 'TOO_MANY_IDS', 400);
  }

  const normalizedSet = new Set<string>();
  for (const rawId of ids) {
    if (typeof rawId !== 'string') {
      return apiErrorResponse(req, 'INVALID_INPUT', 400);
    }
    const cleanId = rawId.trim().toLowerCase();
    if (!hasMedicineId(cleanId)) {
      return apiErrorResponse(req, 'UNKNOWN_MEDICINE_ID', 400);
    }
    normalizedSet.add(cleanId);
  }

  const matches: InteractionCheckResult[] = INTERACTIONS_CATALOG.filter(
    (rule) => normalizedSet.has(rule.a) && normalizedSet.has(rule.b)
  )
    .sort((a, b) => {
      if (a.severity === b.severity) return 0;
      return a.severity === 'red' ? -1 : 1;
    })
    .map((rule) => ({
      a: rule.a,
      b: rule.b,
      severity: rule.severity,
      message: rule.message,
      sourceStatus: rule.sourceStatus,
    }));

  return apiJsonResponse(req, matches, 200);
}
