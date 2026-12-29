import { writeGuide } from './guide/pages.js';
import { home, metadata } from './guide/search.js';
import { daisyMarkup } from '../src/ui/daisy.js';
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const source = new URL('../src/', import.meta.url);
export function build(output) {
  rmSync(output, { recursive: true, force: true });
  // Keep original paths available to tabs that still have the previous index.
  cpSync(source, output, { recursive: true });

  // Relative imports (including worker imports) resolve under a single release
  // directory. A cached module from an earlier build cannot join this graph.
  const scripts = readdirSync(source, { recursive: true })
    .filter((file) => file.endsWith('.js'))
    .sort();
  const hash = createHash('sha256');
  for (const file of scripts)
    hash
      .update(file)
      .update('\0')
      .update(readFileSync(new URL(file, source)));
  const release = 'modules-' + hash.digest('hex').slice(0, 16);
  for (const file of scripts) cpSync(new URL(file, source), new URL(release + '/' + file, output));
  const index = new URL('index.html', output);
  const html = readFileSync(index, 'utf8')
    .replace(/<!--search-->[\s\S]*?<!--\/search-->/, metadata(home))
    .replace('<!--daisy-->', daisyMarkup());
  if (!html.includes('src="main.js"')) throw new Error('Missing module entry point');
  writeFileSync(index, html.replace('src="main.js"', 'src="' + release + '/main.js"'));
  writeGuide(output);
}
