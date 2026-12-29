import { botany } from './botany.js';
import { escape } from './search.js';

export function references(name, { botanical, source, observation }) {
  const { topic, url, heading, first, second, further } = botany[name];
  const publisher = {
    'hort.extension.wisc.edu': 'University of Wisconsin–Madison Extension',
    'naturescalendar.woodlandtrust.org.uk': 'Woodland Trust, Nature’s Calendar',
    'plants.ces.ncsu.edu': 'NC State Extension, Plant Toolbox',
  }[new URL(source).hostname];
  const title = { Cosmos: 'Cosmos', Peony: 'Herbaceous peonies', Bluebell: 'Bluebell' }[name] || botanical;
  const sources = [['Wikipedia', topic, url], [publisher, title, source], ...further];
  const citation = sources.map(([publisher, title, url]) => ({
    '@type': 'WebPage', name: title, url, publisher: { '@type': 'Organization', name: publisher },
  }));
  function cited(text) {
    return escape(text).replace(/\[(\d+)\]/g, (_, n) => {
      const entry = sources[n - 1];
      if (!entry) throw Error('Unknown source for ' + name);
      return `<sup><a href="#source-${n}" aria-label="Source ${n}, ${escape(entry[0])}">[${n}]</a></sup>`;
    });
  }
  const links = sources.map(([publisher, title, url], i) =>
    `<li id="source-${i+1}"><a href="${escape(url)}">${escape(title)}</a> · ${escape(publisher)}</li>`);
  return {
    citation, intro: cited(observation + ' [1][2]'),
    story: `<section class="botany"><h2>${escape(heading)}</h2>
      <div><p>${cited(first)}</p><p>${cited(second)}</p></div></section>`,
    list: `<section class="sources"><h2>Botanical sources</h2><ol>${links.join('\n')}</ol></section>`,
  };
}
