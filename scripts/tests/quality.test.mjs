import assert from 'node:assert/strict';
import { test } from 'node:test';
import { designViolations } from '../lib/design-rules.mjs';
import { findDuplicates } from '../lib/duplicate-rules.mjs';

const tokens = new Set(['--color-canvas', '--color-primary', '--font-display']);

test('accepts CSS variables and rejects literal colors and unknown tokens', () => {
  assert.deepEqual(
    designViolations('color: var(--color-primary); font-family: var(--font-display)', tokens),
    [],
  );
  for (const value of ['color: #fff;', 'rgb(0 0 0)', 'color: navy;', 'var(--color-missing)']) {
    assert.ok(designViolations(value, tokens).length, value);
  }
});

const block = Array.from(
  { length: 8 },
  (_, index) => `const item${index} = calculateTotal(invoice${index}, taxRate);`,
).join('\n');

test('detects duplicates between files and within one file despite whitespace', () => {
  assert.equal(
    findDuplicates([
      { path: 'a.ts', content: block },
      { path: 'b.astro', content: block.replaceAll(' = ', '  =  ') },
    ]).length,
    1,
  );
  assert.equal(findDuplicates([{ path: 'a.ts', content: `${block}\n\n${block}` }]).length, 1);
});

test('allows short idioms, imports and unique blocks', () => {
  assert.deepEqual(findDuplicates([{ path: 'a.ts', content: 'const x = 1;\nconst x = 1;' }]), []);
  assert.deepEqual(findDuplicates([{ path: 'a.ts', content: block }]), []);
  assert.deepEqual(
    findDuplicates([
      { path: 'a.ts', content: Array(20).fill("import { value } from './module';").join('\n') },
    ]),
    [],
  );
});
