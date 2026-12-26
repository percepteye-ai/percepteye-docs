// The page's table of contents and search text (PAGES and SEARCH in index.html),
// read from the articles themselves, so neither can fall behind the words on the page.

import { parse } from 'node-html-parser';

const PARSE = { blockTextElements: { script: true, style: true } };
const DATA = /const PAGES=(\[[^\n]*?\]);const SEARCH=(\{[^\n]*?\});/;

const text = (el) => el.text.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export function refreshPageData(html) {
  const doc = parse(html, PARSE);
  const pages = JSON.parse(html.match(DATA)[1]);
  const search = {};
  for (const page of pages) {
    const article = doc.querySelector(`#p-${page.id}`);
    if (!article) throw new Error(`page "${page.id}" is listed in PAGES but has no <article id="p-${page.id}">`);
    article.querySelectorAll('svg, .hl-bar, .crumb, .pn').forEach((el) => el.remove());
    page.toc = article.querySelectorAll('.prose h2').map((h) => [h.getAttribute('data-a'), text(h)]);
    // Block ends become spaces, or the last word of one cell joins the first of the next.
    const words = parse(article.toString().replace(/<\/(p|li|td|th|h[1-6]|div|pre|b)>/g, ' $&'), PARSE);
    search[page.id] = text(words).toLowerCase();
  }
  const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  return html.replace(DATA, () => `const PAGES=${json(pages)};const SEARCH=${json(search)};`);
}
