import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { after, test } from 'node:test';
import { build } from '../scripts/site.js';
import { origin } from '../scripts/guide/search.js';
import { flowerIds } from '../src/catalog/species.js';
import { slug } from '../src/catalog/slug.js';

const root = pathToFileURL(mkdtempSync(join(tmpdir(), 'petal-test-')) + '/');
after(() => rmSync(root, { recursive: true, force: true }));
build(root);

function checkReferences(file, pattern) {
  const source = readFileSync(file, 'utf8');
  const urls = [];
  for (const [, path] of source.matchAll(pattern)) {
    const url = path.startsWith('/') ? new URL('.' + path, root) : new URL(path, file);
    if (url.protocol !== 'file:') continue;
    if (url.href.startsWith(root.href) && url.pathname.endsWith('/')) url.pathname += 'index.html';
    assert.ok(existsSync(url), `Missing ${path} linked from ${file.pathname}`);
    if (url.hash && url.pathname.endsWith('.html')) assert.ok(readFileSync(url, 'utf8').includes(`id="${url.hash.slice(1)}"`));
    urls.push(url);
  }
  return urls;
}

const read = path => readFileSync(new URL(path, root), 'utf8');
const paths = ['/', '/about/', ...flowerIds.map(id => '/flowers/' + slug(id) + '/')];

test('built studio and guide pages load their links, illustrations and style assets', () => {
  const sheets = new Set();
  for (const path of [...paths.map(p => p + 'index.html'), '/404.html']) {
    const files = checkReferences(new URL('.' + path, root), /(?:href|src)="([^"]+)"/g);
    for (const file of files) if (file.pathname.endsWith('.css')) sheets.add(file.href);
  }
  for (const file of sheets) checkReferences(new URL(file), /url\(['"]?([^'")]+)['"]?\)/g);
});

test('each brush has a linked static lesson, matching image, and studio shortcut', () => {
  const about = read('about/index.html');
  assert.match(read('index.html'), /class="about" href="\/about\/"/);
  assert.equal(new Set(paths).size, paths.length);
  for (const id of flowerIds) {
    const key = slug(id);
    const page = read('flowers/' + key + '/index.html');
    assert.ok(about.includes(`href="/flowers/${key}/"`));
    assert.ok(page.includes(`href="/?flower=${key}"`));
    assert.ok(page.includes(`src="/assets/flowers/${key}.webp"`));
    assert.ok(page.includes(`src="/assets/flowers/${key}-steps.webp"`));
    assert.match(page, /Botanical sources/);
    const citations = JSON.parse(page.match(/type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'][1].citation;
    assert.ok(citations.length >= 2);
    assert.equal(new URL(citations[0].url).hostname, 'en.wikipedia.org');
    assert.notEqual(new URL(citations[1].url).hostname, 'en.wikipedia.org');
    citations.forEach(({url},i) => {
      assert.ok(page.includes('href="' + url + '"'));
      assert.ok(page.includes('href="#source-' + (i+1) + '"'));
    });
    assert.ok(page.includes('class="botany"'));
    assert.doesNotMatch(page, /undefined|NaN/);
  }
});

test('canonical pages, social cards, structured data and image sitemap agree', () => {
  const sitemap = read('sitemap.xml');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(locations.sort(), paths.map(p => origin + p).sort());
  assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.match(read('404.html'), /content="noindex"/);
  const titles = new Set(), descriptions = new Set();
  for (const path of paths) {
    const html = read('.' + path + 'index.html');
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
    const graph = JSON.parse(html.match(/type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
    const url = origin + path;
    assert.equal(graph[1].url, url);
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(html.includes(`property="og:url" content="${url}"`));
    const image = graph[1].image;
    assert.equal(new URL(image).origin, origin);
    assert.ok(existsSync(new URL('.' + new URL(image).pathname,root)));
    assert.ok(html.includes(`property="og:image" content="${image}"`));
    assert.ok(html.includes(`name="twitter:image" content="${image}"`));
    assert.ok(sitemap.includes(`<loc>${url}</loc><image:image><image:loc>${image}</image:loc>`));
    if (path !== '/') assert.equal(graph[2].itemListElement.at(-1).item, url);
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
});

test('documentation links and screenshots exist', () => {
  for (const path of ['README.md', 'docs/guide.md', 'docs/code-map.md', 'SECURITY.md']) {
    checkReferences(new URL('../' + path, import.meta.url), /\]\(([^)]+)\)/g);
  }
});
