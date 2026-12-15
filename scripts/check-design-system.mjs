import { readFile } from 'node:fs/promises';
import { sourceFiles } from './lib/source-files.mjs';
import { designViolations } from './lib/design-rules.mjs';

const tokenPath = 'src/styles/tokens.css';
const definitions = await readFile(tokenPath, 'utf8');
const tokens = new Set([...definitions.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]));
const violations = [];
for (const { path, content } of await sourceFiles()) {
  if (path === tokenPath) continue;
  // Valide CSS de interface sem confundir as ilustrações SVG com estilos.
  const blocks = path.endsWith('.astro')
    ? content.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)
    : [[null, content]];
  for (const block of blocks) {
    const offset = block.index ? content.slice(0, block.index).split('\n').length - 1 : 0;
    for (const { line, message } of designViolations(block[1], tokens)) {
      violations.push(`${path}:${offset + line}: ${message}`);
    }
  }
}
if (violations.length) {
  console.error(violations.join('\n'));
  process.exitCode = 1;
} else console.log('Design system gate passed: semantic colors and defined tokens.');
