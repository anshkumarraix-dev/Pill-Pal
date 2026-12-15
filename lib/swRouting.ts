export type SwCacheStrategy =
  | 'bypass'
  | 'cache-first'
  | 'network-first'
  | 'stale-while-revalidate';

export interface SwRouteInput {
  method: string;
  urlPath: string;
  hasAuthHeader: boolean;
  mode?: string;
}

const BYPASS_API_PREFIXES = ['/api/scan', '/api/scan-multi', '/api/chat'];
const FONT_EXT_RE = /\.(?:woff2?|ttf|otf)$/i;

export function classifySwRequest(input: SwRouteInput): SwCacheStrategy {
  if (input.method.toUpperCase() !== 'GET') {
    return 'bypass';
  }
  if (input.hasAuthHeader) {
    return 'bypass';
  }

  for (const prefix of BYPASS_API_PREFIXES) {
    if (
      input.urlPath === prefix ||
      input.urlPath.startsWith(`${prefix}/`) ||
      input.urlPath.startsWith(`${prefix}?`)
    ) {
      return 'bypass';
    }
  }

  if (
    input.urlPath.startsWith('/_next/static/') ||
    input.urlPath.startsWith('/icons/') ||
    FONT_EXT_RE.test(input.urlPath)
  ) {
    return 'cache-first';
  }

  if (input.mode === 'navigate') {
    return 'network-first';
  }

  if (input.urlPath.startsWith('/api/medicines/')) {
    return 'stale-while-revalidate';
  }

  return 'bypass';
}
