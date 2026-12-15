import { NextRequest } from 'next/server';
import { MAX_SMALL_JSON_BYTES } from '@/server/config';
import {
  DEMO_SAMPLES,
  isValidDemoSampleId,
  type DemoSampleId,
} from '@/server/demoSamples';
import {
  apiErrorResponse,
  apiJsonResponse,
  enforceSameOrigin,
  readBoundedJsonBody,
} from '@/server/security';
import { parseExpiryDate } from '@/services/expiry';
import { matchExtractedLabel } from '@/services/matcher';
import type { ExtractedLabel, ScanApiResponse } from '@/types/medicine';

export const runtime = 'nodejs';

export interface DemoSampleApiResponse {
  isDemoSample: true;
  sampleId: DemoSampleId;
  primary: ScanApiResponse;
  pair?: ScanApiResponse[];
}

function runPipelineForLabel(extracted: ExtractedLabel): ScanApiResponse {
  const matchOutcome = matchExtractedLabel(extracted);
  const expiry = parseExpiryDate(extracted.expiryRaw);
  return {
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
}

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

  const { sampleId } = parsedBody.data as { sampleId?: unknown };
  if (!isValidDemoSampleId(sampleId)) {
    return apiErrorResponse(req, 'INVALID_INPUT', 400);
  }

  const preset = DEMO_SAMPLES[sampleId];
  const response: DemoSampleApiResponse = {
    isDemoSample: true,
    sampleId,
    primary: runPipelineForLabel(preset.primary),
    ...(preset.pair
      ? { pair: preset.pair.map((item) => runPipelineForLabel(item)) }
      : {}),
  };

  return apiJsonResponse(req, response, 200);
}
