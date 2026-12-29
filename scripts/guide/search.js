import { writeFileSync } from 'node:fs';
import { flowerIds } from '../../src/catalog/species.js';
import { modes } from '../../src/editor/state.js';

export const origin = 'https://petals.fairway3games.com';
export const assets = '/assets/flowers/';
export const field = assets + 'field.jpg';
export const fieldAlt = 'Watercolor field of pink cosmos, poppies, sunflowers, violets and white daisies painted in PetalPower';
export const home = {
  path: '/', title: 'PetalPower | Free Online Flower Drawing Studio',
  description: `Draw flowers online with ${flowerIds.length} petal brushes. Paint in watercolor, pencil and ${modes.length - 2} more styles. Edit each stroke and export a transparent PNG or editable SVG.`,
  type: 'WebApplication', image: field, alt: fieldAlt,
  data: {
    name: 'PetalPower', applicationCategory: 'DesignApplication', operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript and HTML Canvas',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: [...modes, 'Layer editing', 'PNG and SVG export'],
    sameAs: 'https://github.com/mmmbeer/petal-power',
  },
};

export function escape(value) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}

export function metadata({ title, path, description, type, image, alt, data, crumbs }) {
  const url = origin + path;
  const wide = image === field;
  const site = { '@type': 'WebSite', '@id': origin + '/#site', url: origin + '/', name: 'PetalPower', inLanguage: 'en' };
  const graph = [site, {
    '@type': type, '@id': url + '#main', url, name: title, description, inLanguage: 'en',
    isPartOf: { '@id': site['@id'] }, image: origin + image, ...data,
  }];
  if (crumbs) graph.push({
    '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, href], i) =>
      ({ '@type': 'ListItem', position: i + 1, name, item: origin + href })),
  });
  return `<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/png" sizes="48x48" href="${assets}icon-48.png">
<link rel="icon" type="image/png" sizes="512x512" href="${assets}icon-512.png">
<link rel="apple-touch-icon" href="${assets}icon-180.png">
<meta property="og:site_name" content="PetalPower">
<meta property="og:type" content="${type === 'Article' ? 'article' : 'website'}">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${origin + image}">
<meta property="og:image:type" content="image/${wide ? 'jpeg' : 'webp'}">
<meta property="og:image:width" content="${wide ? 1200 : 560}">
<meta property="og:image:height" content="${wide ? 630 : 560}">
<meta property="og:image:alt" content="${escape(alt)}">
<meta name="twitter:card" content="${wide ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${escape(title)}">
<meta name="twitter:description" content="${escape(description)}">
<meta name="twitter:image" content="${origin + image}">
<meta name="twitter:image:alt" content="${escape(alt)}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<','\\u003c')}</script>`;
}

export function discovery(root, pages) {
  const entries = pages.map(({path, image}) =>
    `  <url><loc>${origin + path}</loc><image:image><image:loc>${origin + image}</image:loc></image:image></url>`);
  writeFileSync(new URL('sitemap.xml',root), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>\n`);
  writeFileSync(new URL('robots.txt', root), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
}
