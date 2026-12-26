// Drafts the docs change for a new Agent Flywheel SDK release.
//
// When PyPI and npm both serve a version newer than the one on the page, this
// sets the version badges, adds the SDK's changelog entries to the Changelog
// page, and writes the pull request's text to $PR_BODY. Otherwise it changes
// nothing. .github/workflows/sdk-release.yml runs it and opens the pull request.

import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { marked } from 'marked';
import { refreshPageData } from './page-data.mjs';

const REPOS = ['percepteye-ai/agent-flywheel', 'percepteye-ai/agent-flywheel-node'];

async function get(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'docs-release-check' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}

export function newer(a, b) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
}

// The changelog's sections after `from`, up to and including `to`, newest first.
export function sections(changelog, from, to) {
  return changelog.split(/^## /m).slice(1)
    .map((s) => ({ version: s.match(/^\d+\.\d+\.\d+/)?.[0], md: s.slice(s.indexOf('\n') + 1).trim() }))
    .filter((s) => s.version && newer(s.version, from) && !newer(s.version, to));
}

// One section as the Changelog page writes it, without the commit hashes.
export function entry({ version, md }) {
  const n = version.replaceAll('.', '');
  const body = marked.parse(md.replace(/\s*\((?:Node )?[0-9a-f]{7}\b[^)]*\)/g, ''))
    .replace(/<h3>(.*?)<\/h3>/g, (_, t) => {
      const a = `${t.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${n}`;
      return `<h3 id="changelog--${a}" data-a="${a}">${t}</h3>`;
    });
  return `<h2 id="changelog--${n}" data-a="${n}">${version}</h2>\n${body}`;
}

export function updatePage(html, from, to, changelog) {
  const found = sections(changelog, from, to);
  if (found[0]?.version !== to) throw new Error(`the SDK's CHANGELOG.md has no ${to} entry`);
  const first = html.search(/<h2 id="changelog--/);
  if (first < 0) throw new Error('index.html has no Changelog entries');
  const page = html.slice(0, first) + found.map(entry).join('') + html.slice(first);
  return refreshPageData(page.replaceAll(`v${from}</span>`, `v${to}</span>`).replaceAll(`· v${from} ·`, `· v${to} ·`));
}

// The SDK's own docs that changed in the release: what the pages here may need too.
async function docsChanged(repo, from, to) {
  const { files = [] } = await (await get(`https://api.github.com/repos/${repo}/compare/v${from}...v${to}`)).json();
  const names = files.map((f) => f.filename).filter((f) => /^(README\.md|docs\/.*\.md|website\/docs\/.*\.md|types\/.*)$/.test(f));
  const list = names.map((f) => `  - [\`${f}\`](https://github.com/${repo}/blob/v${to}/${f})`).join('\n');
  return `- [${repo}](https://github.com/${repo}/compare/v${from}...v${to})${names.length ? `\n${list}` : ': no docs changed'}`;
}

async function main() {
  const html = readFileSync('index.html', 'utf8');
  const from = html.match(/class="ver">v([\d.]+)</)[1];
  const pypi = (await (await get('https://pypi.org/pypi/agent-flywheel/json')).json()).info.version;
  const npm = (await (await get('https://registry.npmjs.org/@percepteye%2fagent-flywheel/latest')).json()).version;
  console.log(`docs ${from}, PyPI ${pypi}, npm ${npm}`);
  if (pypi !== npm || !newer(pypi, from)) return;

  const changelog = await (await get(`https://raw.githubusercontent.com/${REPOS[0]}/v${pypi}/CHANGELOG.md`)).text();
  writeFileSync('index.html', updatePage(html, from, pypi, changelog));
  const changed = await Promise.all(REPOS.map((r) => docsChanged(r, from, pypi)));
  writeFileSync(process.env.PR_BODY, `Agent Flywheel ${pypi} is on PyPI and npm. This sets the version on the page and adds the changelog entries since ${from}, copied from the SDK.

**Before merging** (merging publishes to docs.percepteye.ai):

- [ ] Rewrite the changelog entries for customers. The SDK's own text can name internal details.
- [ ] Update the pages the release makes wrong or incomplete. The SDK docs that changed:

${changed.join('\n')}
`);
  appendFileSync(process.env.GITHUB_OUTPUT, `version=${pypi}\n`);
}

if (process.argv[1]?.endsWith('sdk-release.mjs')) await main();
