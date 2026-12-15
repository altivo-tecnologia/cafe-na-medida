import ts from 'typescript';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function buildOffline({ dir }: { dir: URL }) {
  const root = fileURLToPath(dir);
  const source = await readFile(new URL('./sw.ts', import.meta.url), 'utf8');
  const worker = ts.transpile(source, { target: ts.ScriptTarget.ES2022 });
  const hash = createHash('sha256').update(worker);
  const files = (await readdir(root, { recursive: true }))
    .filter(
      (file) =>
        /\.(html|css|js|woff2|png|svg|webmanifest)$/.test(file) &&
        !['sw.js', 'og-cafe.png'].includes(file),
    )
    .sort();
  const assets = [];
  for (const file of files) {
    hash.update(file).update(await readFile(join(root, file)));
    // Use as URLs de navegação para evitar redirecionamentos no GitHub Pages.
    assets.push('./' + file.replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1'));
  }
  const version = hash.digest('hex').slice(0, 20);
  await writeFile(
    join(root, 'sw.js'),
    `const VERSION = "${version}";\nconst ASSETS = ${JSON.stringify(assets)};\n${worker}`,
  );
}
