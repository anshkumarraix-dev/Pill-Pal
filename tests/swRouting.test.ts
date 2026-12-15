import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifySwRequest } from '../lib/swRouting.ts';

describe('Service Worker Cache Routing (lib/swRouting)', () => {
  it('uses cache-first for static assets, icons, and fonts', () => {
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/_next/static/chunks/main.js',
        hasAuthHeader: false,
      }),
      'cache-first'
    );
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/icons/icon-192.png',
        hasAuthHeader: false,
      }),
      'cache-first'
    );
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/fonts/figtree.woff2',
        hasAuthHeader: false,
      }),
      'cache-first'
    );
  });

  it('uses network-first for page navigations', () => {
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/',
        hasAuthHeader: false,
        mode: 'navigate',
      }),
      'network-first'
    );
  });

  it('uses stale-while-revalidate for GET medicines API calls', () => {
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/api/medicines/search',
        hasAuthHeader: false,
      }),
      'stale-while-revalidate'
    );
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/api/medicines/paracetamol',
        hasAuthHeader: false,
      }),
      'stale-while-revalidate'
    );
  });

  it('bypasses POST /api/scan, /api/scan-multi, and /api/chat', () => {
    assert.equal(
      classifySwRequest({
        method: 'POST',
        urlPath: '/api/scan',
        hasAuthHeader: false,
      }),
      'bypass'
    );
    assert.equal(
      classifySwRequest({
        method: 'POST',
        urlPath: '/api/scan-multi',
        hasAuthHeader: false,
      }),
      'bypass'
    );
    assert.equal(
      classifySwRequest({
        method: 'POST',
        urlPath: '/api/chat',
        hasAuthHeader: false,
      }),
      'bypass'
    );
  });

  it('bypasses any request with an Authorization header', () => {
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/api/medicines/paracetamol',
        hasAuthHeader: true,
      }),
      'bypass'
    );
    assert.equal(
      classifySwRequest({
        method: 'GET',
        urlPath: '/_next/static/chunks/main.js',
        hasAuthHeader: true,
      }),
      'bypass'
    );
  });
});
