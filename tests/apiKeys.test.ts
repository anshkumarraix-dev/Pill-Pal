import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODEL,
  createGeminiClient,
  getApiKeyStatus,
  getAppUrl,
  getGeminiApiKey,
  getGeminiModelCandidates,
  getGeminiModels,
  isFallbackEligibleGeminiError,
  sanitizeGeminiModelName,
} from '../server/apiKeys.ts';

const SAVED_ENV = { ...process.env };

afterEach(() => {
  for (const key of ['GEMINI_API_KEY', 'GEMINI_MODEL', 'APP_URL']) {
    if (SAVED_ENV[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = SAVED_ENV[key];
    }
  }
});

describe('Centralized API Keys Registry (server/apiKeys)', () => {
  it('returns null when GEMINI_API_KEY is unset or whitespace-only', () => {
    delete process.env.GEMINI_API_KEY;
    assert.equal(getGeminiApiKey(), null);
    assert.equal(createGeminiClient(), null);

    process.env.GEMINI_API_KEY = '   ';
    assert.equal(getGeminiApiKey(), null);
    assert.equal(createGeminiClient(), null);
  });

  it('trims GEMINI_API_KEY and strips accidental wrapping quotes', () => {
    process.env.GEMINI_API_KEY = '  "test-key-value"  ';
    assert.equal(getGeminiApiKey(), 'test-key-value');
    const client = createGeminiClient();
    assert.ok(client !== null);
  });

  it('resolves default, quoted, and prefixed Gemini models cleanly', () => {
    delete process.env.GEMINI_MODEL;
    delete process.env.GEMINI_CHAT_MODEL;
    assert.deepEqual(getGeminiModels(), {
      ocr: DEFAULT_GEMINI_MODEL,
      chat: DEFAULT_GEMINI_MODEL,
    });

    process.env.GEMINI_MODEL = '"models/gemini-4-hydrogen"';
    assert.deepEqual(getGeminiModels(), {
      ocr: 'gemini-4-hydrogen',
      chat: 'gemini-4-hydrogen',
    });
  });

  it('rejects malformed, placeholder, pasted-key, and deprecated model names safely', () => {
    assert.equal(
      sanitizeGeminiModelName('AIzaSyFakeKeyPastedIntoModelVar'),
      DEFAULT_GEMINI_MODEL
    );
    assert.equal(
      sanitizeGeminiModelName('MY_GEMINI_MODEL'),
      DEFAULT_GEMINI_MODEL
    );
    assert.equal(
      sanitizeGeminiModelName('gemini-1.5-flash'),
      DEFAULT_GEMINI_MODEL
    );
    assert.equal(
      sanitizeGeminiModelName('gemini-2.0-flash'),
      DEFAULT_GEMINI_MODEL
    );
    assert.equal(
      sanitizeGeminiModelName('gemini 4 hydrogen'),
      DEFAULT_GEMINI_MODEL
    );
  });

  it('builds deduplicated fallback model candidates and identifies retryable errors', () => {
    delete process.env.GEMINI_MODEL;
    assert.deepEqual(getGeminiModelCandidates('ocr'), [
      DEFAULT_GEMINI_MODEL,
      FALLBACK_GEMINI_MODEL,
    ]);

    process.env.GEMINI_MODEL = FALLBACK_GEMINI_MODEL;
    assert.deepEqual(getGeminiModelCandidates('ocr'), [FALLBACK_GEMINI_MODEL]);

    assert.equal(
      isFallbackEligibleGeminiError({
        status: 503,
        message: 'This model is currently experiencing high demand',
      }),
      true
    );
    assert.equal(
      isFallbackEligibleGeminiError({
        status: 400,
        message: '* GenerateContentRequest.model: unexpected model name format',
      }),
      true
    );
    assert.equal(
      isFallbackEligibleGeminiError({
        status: 403,
        message: 'PERMISSION_DENIED',
      }),
      false
    );
  });

  it('reports boolean-only API key status', () => {
    process.env.GEMINI_API_KEY = 'secret-value';
    process.env.APP_URL = 'https://example.test';

    assert.equal(getAppUrl(), 'https://example.test');
    assert.deepEqual(getApiKeyStatus(), {
      geminiConfigured: true,
      appUrlConfigured: true,
    });
  });
});
