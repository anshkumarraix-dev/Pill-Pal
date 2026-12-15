import { NextRequest } from 'next/server';
import { isChatEnabled } from '@/server/apiKeys';
import { apiJsonResponse, enforceSameOrigin } from '@/server/security';
import type { HealthApiResponse } from '@/types/medicine';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const originError = enforceSameOrigin(req);
  if (originError) return originError;

  const payload: HealthApiResponse = {
    ok: true,
    chatEnabled: isChatEnabled(),
  };
  return apiJsonResponse(req, payload, 200);
}
