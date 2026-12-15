import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

describe('Evaluation Results Safety Gate (evals/results.json)', () => {
  it('reports zero wrong-match and zero false-safe outcomes', () => {
    const resultsPath = path.resolve('evals/results.json');
    const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8')) as {
      matcher: {
        wrongMatchCount: number;
        falseSafeCount: number;
      };
    };

    assert.equal(
      results.matcher.wrongMatchCount,
      0,
      `Expected 0 wrong matches, got ${results.matcher.wrongMatchCount}`
    );
    assert.equal(
      results.matcher.falseSafeCount,
      0,
      `Expected 0 false-safe matches, got ${results.matcher.falseSafeCount}`
    );
  });
});
