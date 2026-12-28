import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';

function checkReferences(file, pattern) {
  const source = readFileSync(file, 'utf8');
  const urls = [];
  for (const [, path] of source.matchAll(pattern)) {
    const url = new URL(path, file);
    if (url.protocol !== 'file:') continue;
    assert.ok(existsSync(url), `Missing ${path} linked from ${file.pathname}`);
    urls.push(url);
  }
  return urls;
}

test('the page and its styles load their local assets', () => {
  const page = new URL('../src/index.html', import.meta.url);
  const files = checkReferences(page, /(?:href|src)="([^"]+)"/g);
  for (const file of files.filter((url) => url.pathname.endsWith('.css'))) {
    checkReferences(file, /url\(['"]?([^'")]+)['"]?\)/g);
  }
});

test('documentation links and screenshots exist', () => {
  for (const path of ['README.md', 'docs/guide.md', 'docs/code-map.md', 'SECURITY.md']) {
    checkReferences(new URL('../' + path, import.meta.url), /\]\(([^)]+)\)/g);
  }
});
