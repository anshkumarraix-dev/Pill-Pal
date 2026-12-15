import { NextRequest } from 'next/server';
import {
  MAX_SEARCH_QUERY_LENGTH,
  MAX_SEARCH_RESULTS,
  MIN_SEARCH_QUERY_LENGTH,
} from '@/server/config';
import {
  apiErrorResponse,
  apiJsonResponse,
  enforceSameOrigin,
} from '@/server/security';
import { searchMedicinesCatalog } from '@/services/matcher';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const originError = enforceSameOrigin(req);
  if (originError) return originError;

  const rawQuery = req.nextUrl.searchParams.get('q');
  const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';

  if (query.length < MIN_SEARCH_QUERY_LENGTH) {
    return apiErrorResponse(req, 'QUERY_TOO_SHORT', 400);
  }

  if (query.length > MAX_SEARCH_QUERY_LENGTH) {
    return apiErrorResponse(req, 'QUERY_TOO_LONG', 400);
  }

  const results = searchMedicinesCatalog(query, MAX_SEARCH_RESULTS);
  return apiJsonResponse(req, results, 200);
}
