import fs from 'node:fs';
import path from 'node:path';
import { parseExpiryDate } from '../services/expiry.ts';
import { matchExtractedLabel } from '../services/matcher.ts';
import type { ExtractedLabel, ScanMatchStatus } from '../types/medicine.ts';

interface MatcherCase {
  id: string;
  category: string;
  description: string;
  origin: 'hand-written' | 'ai-drafted';
  extracted: ExtractedLabel;
  expected: {
    status: ScanMatchStatus;
    inn?: string[];
  };
}

interface ExpiryCase {
  id: string;
  raw: string;
  expectedIso: string | null;
  expectedStatus: string;
}

interface FailureRecord {
  id: string;
  category: string;
  expected: string;
  actual: string;
  reason: string;
}

function normalizeInnSet(inns: readonly string[] | undefined): string[] {
  if (!inns) return [];
  return Array.from(new Set(inns.map((s) => s.trim().toLowerCase()))).sort();
}

function readPhotoTrialsCsv(filePath: string): {
  count: number;
  correctCount: number;
  correctRate: number | null;
} {
  if (!fs.existsSync(filePath)) {
    return { count: 0, correctCount: 0, correctRate: null };
  }
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length <= 1) {
    return { count: 0, correctCount: 0, correctRate: null };
  }
  const rows = lines.slice(1);
  let correctCount = 0;
  for (const row of rows) {
    const cols = row.split(',');
    const correctVal = (cols[4] ?? '').trim().toLowerCase();
    if (correctVal === 'yes') {
      correctCount += 1;
    }
  }
  return {
    count: rows.length,
    correctCount,
    correctRate: Number(((correctCount / rows.length) * 100).toFixed(1)),
  };
}

const evalsDir = path.resolve('evals');
const matcherRaw = JSON.parse(
  fs.readFileSync(path.join(evalsDir, 'matcher-cases.json'), 'utf8')
) as { cases: MatcherCase[] };
const expiryRaw = JSON.parse(
  fs.readFileSync(path.join(evalsDir, 'expiry-cases.json'), 'utf8')
) as { referenceDate: string; cases: ExpiryCase[] };

const categoryStats: Record<
  string,
  { total: number; passed: number; failed: number }
> = {};
const matcherFailures: FailureRecord[] = [];
let statusCorrectCount = 0;
let wrongMatchCount = 0;
let falseSafeCount = 0;

for (const c of matcherRaw.cases) {
  if (!categoryStats[c.category]) {
    categoryStats[c.category] = { total: 0, passed: 0, failed: 0 };
  }
  categoryStats[c.category].total += 1;

  const outcome = matchExtractedLabel(c.extracted);
  const actualInns = normalizeInnSet(
    outcome.matches
      .filter((m) => m.matched && m.inn)
      .map((m) => m.inn as string)
  );
  const expectedInns = normalizeInnSet(c.expected.inn);

  const statusMatches = outcome.status === c.expected.status;
  if (statusMatches) {
    statusCorrectCount += 1;
  }

  const isFalseSafe =
    outcome.status === 'matched' &&
    (c.expected.status === 'unknown' ||
      c.expected.status === 'partial-combo' ||
      c.expected.status === 'unreadable');

  const isWrongMatch =
    outcome.status === 'matched' &&
    c.expected.status === 'matched' &&
    expectedInns.length > 0 &&
    JSON.stringify(actualInns) !== JSON.stringify(expectedInns);

  if (isFalseSafe) {
    falseSafeCount += 1;
  }
  if (isWrongMatch) {
    wrongMatchCount += 1;
  }

  const innOk =
    c.expected.status !== 'matched' ||
    expectedInns.length === 0 ||
    JSON.stringify(actualInns) === JSON.stringify(expectedInns);

  if (statusMatches && innOk) {
    categoryStats[c.category].passed += 1;
  } else {
    categoryStats[c.category].failed += 1;
    matcherFailures.push({
      id: c.id,
      category: c.category,
      expected: `${c.expected.status}${
        expectedInns.length ? ` [${expectedInns.join(', ')}]` : ''
      }`,
      actual: `${outcome.status}${
        actualInns.length ? ` [${actualInns.join(', ')}]` : ''
      }`,
      reason: isFalseSafe
        ? 'FALSE_SAFE'
        : isWrongMatch
          ? 'WRONG_MATCH'
          : 'STATUS_OR_INN_MISMATCH',
    });
  }
}

const refDate = new Date(`${expiryRaw.referenceDate}T12:00:00Z`);
const expiryFailures: { id: string; raw: string; expected: string; actual: string }[] = [];
let expiryPassed = 0;

for (const ec of expiryRaw.cases) {
  const parsed = parseExpiryDate(ec.raw, refDate);
  if (parsed.iso === ec.expectedIso && parsed.status === ec.expectedStatus) {
    expiryPassed += 1;
  } else {
    expiryFailures.push({
      id: ec.id,
      raw: ec.raw,
      expected: `${ec.expectedIso} (${ec.expectedStatus})`,
      actual: `${parsed.iso} (${parsed.status})`,
    });
  }
}

const photoTrials = readPhotoTrialsCsv(path.join(evalsDir, 'photo-trials.csv'));
const totalMatcherCases = matcherRaw.cases.length;
const correctStatusRate = Number(
  ((statusCorrectCount / totalMatcherCases) * 100).toFixed(1)
);
const totalExpiryCases = expiryRaw.cases.length;
const expiryPassRate = Number(
  ((expiryPassed / totalExpiryCases) * 100).toFixed(1)
);
const runAt = new Date().toISOString();

const resultsPayload = {
  runAt,
  matcher: {
    totalCases: totalMatcherCases,
    statusCorrectCount,
    correctStatusRate,
    wrongMatchCount,
    falseSafeCount,
    categories: categoryStats,
    failures: matcherFailures,
  },
  expiry: {
    totalCases: totalExpiryCases,
    passedCount: expiryPassed,
    passRate: expiryPassRate,
    failures: expiryFailures,
  },
  realPhotoTrials: photoTrials,
};

fs.writeFileSync(
  path.join(evalsDir, 'results.json'),
  `${JSON.stringify(resultsPayload, null, 2)}\n`,
  'utf8'
);

const mdLines: string[] = [
  '# PillPal Evaluation Results',
  '',
  `Last run: \`${runAt}\``,
  '',
  '## Safety & Accuracy Summary',
  '',
  `- **Matcher cases**: ${totalMatcherCases}`,
  `- **Correct-status rate**: ${correctStatusRate}% (${statusCorrectCount}/${totalMatcherCases})`,
  `- **WRONG MATCH count**: **${wrongMatchCount}**`,
  `- **FALSE SAFE count**: **${falseSafeCount}**`,
  `- **Expiry cases**: ${expiryPassed}/${totalExpiryCases} (${expiryPassRate}%)`,
  `- **Real photo trials**: ${photoTrials.count}${
    photoTrials.correctRate !== null
      ? ` (${photoTrials.correctRate}% correct)`
      : ' (none logged yet)'
  }`,
  '',
  '## Matcher Per-Category Breakdown',
  '',
  '| Category | Total | Passed | Failed |',
  '| --- | ---: | ---: | ---: |',
  ...Object.entries(categoryStats).map(
    ([cat, s]) => `| ${cat} | ${s.total} | ${s.passed} | ${s.failed} |`
  ),
  '',
];

if (matcherFailures.length > 0) {
  mdLines.push('## Failing Matcher Cases', '');
  mdLines.push('| ID | Category | Reason | Expected | Actual |');
  mdLines.push('| --- | --- | --- | --- | --- |');
  for (const f of matcherFailures) {
    mdLines.push(
      `| ${f.id} | ${f.category} | ${f.reason} | ${f.expected} | ${f.actual} |`
    );
  }
  mdLines.push('');
}

if (expiryFailures.length > 0) {
  mdLines.push('## Failing Expiry Cases', '');
  mdLines.push('| ID | Raw | Expected | Actual |');
  mdLines.push('| --- | --- | --- | --- |');
  for (const f of expiryFailures) {
    mdLines.push(`| ${f.id} | ${f.raw} | ${f.expected} | ${f.actual} |`);
  }
  mdLines.push('');
}

fs.writeFileSync(
  path.join(evalsDir, 'RESULTS.md'),
  `${mdLines.join('\n')}`,
  'utf8'
);

console.log(`PillPal Eval (${runAt})`);
console.log(
  `Matcher: ${totalMatcherCases} cases | Correct-status: ${correctStatusRate}% | WRONG MATCH: ${wrongMatchCount} | FALSE SAFE: ${falseSafeCount}`
);
console.log(
  `Expiry: ${expiryPassed}/${totalExpiryCases} (${expiryPassRate}%)`
);
console.log(
  `Real photo trials: ${photoTrials.count}${
    photoTrials.correctRate !== null ? ` (${photoTrials.correctRate}% correct)` : ''
  }`
);

if (matcherFailures.length > 0) {
  console.log('\nFailing matcher cases:');
  for (const f of matcherFailures) {
    console.log(
      `  - ${f.id} (${f.category}) [${f.reason}]: expected ${f.expected}, got ${f.actual}`
    );
  }
}

if (wrongMatchCount > 0 || falseSafeCount > 0) {
  process.exit(1);
}
