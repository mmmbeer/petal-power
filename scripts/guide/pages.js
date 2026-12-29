import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { flowerIds, profiles } from '../../src/catalog/species.js';
import { bloomPlans, centerRatio } from '../../src/catalog/plans.js';
import { slug } from '../../src/catalog/slug.js';
import { modes, naturalColors } from '../../src/editor/state.js';
import { references } from './references.js';
import { notes } from './notes.js';
import { assets, discovery, escape, field, fieldAlt, home, metadata, origin } from './search.js';

const nameOf = id => profiles[id][0];
const label = id => id === 16 ? 'Cherry Blossom' : nameOf(id);
const path = id => '/flowers/' + slug(id) + '/';
const image = id => assets + slug(id) + '.webp';
const flowers = [...flowerIds].sort((a,b) => label(a).localeCompare(label(b), 'en'));
const about = {
  path: '/about/', type: 'CollectionPage', title: 'About PetalPower | Illustrated Flower Guide',
  description: `Browse ${flowers.length} illustrated flowers. Learn to recognize their petals, centers and leaves, then follow the watercolor steps to paint each one in PetalPower.`,
  image: field, alt: fieldAlt,
  crumbs: [['Studio','/'],['About','/about/']],
  data: { mainEntity: { '@type': 'ItemList', numberOfItems: flowers.length,
    itemListElement: flowers.map((id,i) => ({
      '@type': 'ListItem', position: i+1, name: label(id), url: origin + path(id),
    })) } },
};

function layout(page, body) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#f9f7eb">
${page ? metadata(page) : '<title>Page not found | PetalPower</title><meta name="robots" content="noindex">'}
<link rel="stylesheet" href="/styles/guide.css">
</head>
<body>
<header><a class="brand" href="/"><img src="${assets}icon-180.png" alt="" width="50" height="50">PetalPower</a>
<nav aria-label="Main"><a href="/about/#flowers">Flower guide</a><a href="/">Open studio <span aria-hidden="true">↗</span></a></nav></header>
<main>${body}</main>
<footer><a href="/about/">About PetalPower</a><a href="/about/#flowers">All flowers</a>
<a href="https://github.com/mmmbeer/petal-power">GitHub</a></footer>
</body></html>\n`;
}

function directory() {
  const entries = flowers.map((id,i) => `<li><a href="${path(id)}">
    <img src="${image(id)}" width="560" height="560" ${i<5?'':'loading="lazy"'} alt="${escape(notes[nameOf(id)].alt)}">
    ${label(id)}</a></li>`);
  return layout(about, `<section class="intro">
    <div><h1>About PetalPower</h1>
    <p>PetalPower is a free flower drawing studio. Draw one petal, then tap its base to build a bloom. Each stroke stays editable, from the curve of a stem to the color of a single petal.</p>
    <p>Try ${modes.length} illustration styles on the same drawing. Your browser saves your work on this device. Export a PNG or SVG to take it with you.</p>
    <a class="paint" href="/">Start painting <span aria-hidden="true">↗</span></a></div>
    <figure><img src="${field}" alt="${fieldAlt}" width="1200" height="630">
    <figcaption>Wildflower field · Watercolor in PetalPower</figcaption></figure>
  </section>
  <section id="flowers"><h2>Flower guide</h2>
    <p>Choose one of ${flowers.length} flowers to learn about the plant and follow its brush strokes in the studio.</p>
    <ul class="garden">${entries.join('\n')}</ul></section>`);
}

function lesson(id) {
  const petals = id === 8 ? 4 : bloomPlans[nameOf(id)].length;
  const total = petals + Number(!!centerRatio[id]);
  const middle = Math.ceil(total / 2);
  const direction = id === 26 ? 'down' : [19,24].includes(id) ? 'up and to the left' : 'up';
  const finish = {
    8: 'Tap once more to close the cup with the front petal.',
    31: 'Tap three more times to wrap the last folds around the bud.',
    26: 'Tap three more times to complete the hanging bell.',
  }[id] || (petals === middle ? 'Tap once more to add the center.'
    : `Add ${petals-middle} more ${petals-middle === 1 ? 'petal' : 'petals'}, then tap once for the center.`);
  return `<section class="lesson"><h2>Paint it in three stages</h2>
  <p>Use the <strong>${nameOf(id)}</strong> petal brush with Watercolor. Keep <strong>Snap to bases &amp; stems</strong> on.</p>
  <ol>
    <li><span class="frame"><img loading="lazy" src="${assets + slug(id)}-steps.webp" width="400" height="200" alt=""></span>
    <strong>First stroke</strong>Drag ${direction} from the base to set the ${id===31?'bud height':'petal length'}.</li>
    <li><span class="frame middle"><img loading="lazy" src="${assets + slug(id)}-steps.webp" width="400" height="200" alt=""></span>
    <strong>Build the shape</strong>Tap the ring at the base ${middle-1 === 1?'once':middle === 3 ? 'twice' : (middle-1)+' times'}. Each tap adds one stroke.</li>
    <li><span class="frame"><img src="${image(id)}" width="560" height="560" alt=""></span>
    <strong>Finish the bloom</strong>${finish}</li>
  </ol></section>`;
}

function flower(id, i) {
  const note = notes[nameOf(id)];
  const { botanical, source, alt, exercise, compare } = note;
  const { intro, citation, story, list } = references(nameOf(id), note);
  const other = flowers.find(k => nameOf(k) === compare);
  const title = label(id);
  const article = /^[AEIOU]/.test(title) ? 'an' : 'a';
  const headline = `How to Draw ${article} ${title} in Watercolor`;
  const page = {
    path: path(id), type: 'Article', image: image(id), alt,
    title: `${headline} | PetalPower`,
    description: `Explore ${title.toLowerCase()} flowers and learn to paint them in three watercolor stages. ${alt}.`,
    crumbs: [...about.crumbs, [title,path(id)]],
    data: { headline, about: { '@type': 'Thing', name: title, subjectOf: { '@type': 'WebPage', url: source } },
      author: { '@type': 'Organization', name: 'PetalPower', url: origin + '/' }, citation },
  };
  const colors = naturalColors(id);
  const palette = [['Petal',colors.brush],['Center',colors.center],['Leaf',colors.leaf]]
    .map(([part,color]) => `<li><i style="background-color:${color}"></i>${part} <span>${color}</span></li>`).join('');
  const content = `<article>
    <nav class="trail" aria-label="Breadcrumb"><a href="/">Studio</a> / <a href="/about/">About</a> / ${title}</nav>
    <div class="study">
      <figure><img src="${page.image}" alt="${escape(alt)}" width="560" height="560" fetchpriority="high">
      <figcaption>Plate ${String(i+1).padStart(2,'0')} · PetalPower watercolor</figcaption></figure>
      <div><h1>${title}</h1><p class="latin"><i>${botanical}</i></p>
      <p>${intro}</p>
      <ul aria-label="Brush colors" class="colors">${palette}</ul>
      <a class="paint" href="/?flower=${slug(id)}">Paint with ${nameOf(id)} <span aria-hidden="true">↗</span></a></div>
    </div>
    ${story}
    ${lesson(id)}
    <section class="practice"><div><h2>Try this variation</h2><p>${escape(exercise)}</p></div>
      <a class="compare" href="${path(other)}"><img loading="lazy" src="${image(other)}" alt="" width="560" height="560">
      <span>Compare with<br><strong>${label(other)} →</strong></span></a></section>
    ${list}
  </article>`;
  return { page, html: layout(page,content) };
}

export function writeGuide(root) {
  const pages = [home];
  function save(page, html) {
    const dir = new URL('.' + page.path,root);
    mkdirSync(dir, { recursive:true });
    writeFileSync(new URL('index.html',dir),html);
    pages.push(page);
  }
  save(about, directory());
  flowers.forEach((id,i) => {
    for (const suffix of ['.webp','-steps.webp']) {
      const file = assets + slug(id) + suffix;
      if (!existsSync(new URL('.' + file,root))) throw Error('Missing guide illustration ' + file);
    }
    const {page,html} = flower(id,i);
    save(page,html);
  });
  discovery(root,pages);
  writeFileSync(new URL('404.html',root),layout(null,`<h1>Page not found</h1>
    <p>Try the <a href="/about/#flowers">flower guide</a> or <a href="/">open the studio</a>.</p>`));
}
