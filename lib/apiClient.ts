import type {
  ApiErrorCode,
  ChatApiRequest,
  ChatApiResponse,
  HealthApiResponse,
  InteractionCheckResult,
  MedicineEntry,
  MultiScanApiResponse,
  ScanApiResponse,
} from '@/types/medicine';
import type { DemoSampleId } from '@/server/demoSamples';

export type ClientRequestErrorCode =
  | ApiErrorCode
  | 'OFFLINE'
  | 'NETWORK_ERROR'
  | 'CAMERA_PERMISSION_DENIED';

export class ClientApiError extends Error {
  public readonly code: ClientRequestErrorCode;

  constructor(code: ClientRequestErrorCode) {
    super(code);
    this.name = 'ClientApiError';
    this.code = code;
  }
}

export interface DemoSampleClientResult {
  isDemoSample: true;
  sampleId: DemoSampleId;
  primary: ScanApiResponse;
  pair?: ScanApiResponse[];
}

async function parseErrorCode(res: Response): Promise<ClientRequestErrorCode> {
  try {
    const body = (await res.json()) as { error?: { code?: ApiErrorCode } };
    if (body?.error?.code) {
      return body.error.code;
    }
  } catch {
    // Fall back to HTTP status mapping below.
  }

  if (res.status === 429) return 'RATE_LIMITED';
  if (res.status === 413) return 'PAYLOAD_TOO_LARGE';
  if (res.status === 504) return 'TIMEOUT';
  if (res.status === 422) return 'UNREADABLE';
  return 'UPSTREAM_ERROR';
}

export async function postScanImage(
  imageBase64: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
): Promise<ScanApiResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ClientApiError('OFFLINE');
  }

  let res: Response;
  try {
    res = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType }),
    });
  } catch {
    throw new ClientApiError(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'OFFLINE'
        : 'NETWORK_ERROR'
    );
  }

  if (!res.ok) {
    throw new ClientApiError(await parseErrorCode(res));
  }

  return (await res.json()) as ScanApiResponse;
}

export async function postScanMultiImage(
  imageBase64: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp'
): Promise<MultiScanApiResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ClientApiError('OFFLINE');
  }

  let res: Response;
  try {
    res = await fetch('/api/scan-multi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType }),
    });
  } catch {
    throw new ClientApiError(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'OFFLINE'
        : 'NETWORK_ERROR'
    );
  }

  if (!res.ok) {
    throw new ClientApiError(await parseErrorCode(res));
  }

  return (await res.json()) as MultiScanApiResponse;
}

export async function postDemoSample(
  sampleId: DemoSampleId
): Promise<DemoSampleClientResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ClientApiError('OFFLINE');
  }

  let res: Response;
  try {
    res = await fetch('/api/demo-sample', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sampleId }),
    });
  } catch {
    throw new ClientApiError(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'OFFLINE'
        : 'NETWORK_ERROR'
    );
  }

  if (!res.ok) {
    throw new ClientApiError(await parseErrorCode(res));
  }

  return (await res.json()) as DemoSampleClientResult;
}

function localFilterMedicines(
  query: string,
  catalog: readonly MedicineEntry[]
): MedicineEntry[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  return catalog
    .filter((entry) => {
      if (entry.inn.toLowerCase().includes(q)) return true;
      if (entry.atcCode.toLowerCase().includes(q)) return true;
      if (entry.aliases.some((alias) => alias.toLowerCase().includes(q))) return true;
      if (entry.brandExamples.some((brand) => brand.toLowerCase().includes(q)))
        return true;
      return false;
    })
    .slice(0, 10);
}

export async function searchMedicinesWithOfflineFallback(
  query: string,
  fallbackCatalog: readonly MedicineEntry[],
  signal?: AbortSignal
): Promise<{ results: MedicineEntry[]; offlineUsed: boolean }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { results: [], offlineUsed: false };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      results: localFilterMedicines(trimmed, fallbackCatalog),
      offlineUsed: true,
    };
  }

  try {
    const res = await fetch(
      `/api/medicines/search?q=${encodeURIComponent(trimmed)}`,
      { signal }
    );
    if (!res.ok) {
      return {
        results: localFilterMedicines(trimmed, fallbackCatalog),
        offlineUsed: true,
      };
    }
    const data = (await res.json()) as MedicineEntry[];
    return { results: data, offlineUsed: false };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      results: localFilterMedicines(trimmed, fallbackCatalog),
      offlineUsed: true,
    };
  }
}

export async function postInteractionsCheck(
  ids: string[],
  signal?: AbortSignal
): Promise<InteractionCheckResult[]> {
  if (ids.length < 2) {
    return [];
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ClientApiError('OFFLINE');
  }

  let res: Response;
  try {
    res = await fetch('/api/interactions/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ClientApiError(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'OFFLINE'
        : 'NETWORK_ERROR'
    );
  }

  if (!res.ok) {
    throw new ClientApiError(await parseErrorCode(res));
  }

  return (await res.json()) as InteractionCheckResult[];
}

export async function fetchHealthStatus(
  signal?: AbortSignal
): Promise<HealthApiResponse> {
  const res = await fetch('/api/health', { signal });
  if (!res.ok) {
    return { ok: false, chatEnabled: false };
  }
  return (await res.json()) as HealthApiResponse;
}

export async function postChatMessage(
  payload: ChatApiRequest,
  signal?: AbortSignal
): Promise<ChatApiResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ClientApiError('OFFLINE');
  }

  let res: Response;
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ClientApiError(
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'OFFLINE'
        : 'NETWORK_ERROR'
    );
  }

  if (!res.ok) {
    throw new ClientApiError(await parseErrorCode(res));
  }

  return (await res.json()) as ChatApiResponse;
}

