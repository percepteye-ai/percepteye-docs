import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { entry, newer, sections, updatePage } from './sdk-release.mjs';

const LOG = `# Changelog

## 9.10.0

### Added

- **A \`new()\` thing.** It works. (8347167, e5ff409; Node cff17c2)

## 9.9.0

### Fixed

- **An older thing.** (Node af9f45d)

## 0.1.0

- First.
`;

test('versions compare as numbers, not text', () => {
  assert.ok(newer('0.10.0', '0.9.9'));
  assert.ok(!newer('0.6.7', '0.6.7'));
  assert.ok(!newer('0.6.7', '0.7.0'));
});

test('every version since the page was last updated is included', () => {
  assert.deepEqual(sections(LOG, '9.8.0', '9.10.0').map((s) => s.version), ['9.10.0', '9.9.0']);
  assert.deepEqual(sections(LOG, '9.8.0', '9.9.0').map((s) => s.version), ['9.9.0']);
});

test('an entry matches the page and carries no commit hashes', () => {
  const html = entry(sections(LOG, '9.9.0', '9.10.0')[0]);
  assert.match(html, /^<h2 id="changelog--9100" data-a="9100">9\.10\.0<\/h2>/);
  assert.match(html, /<h3 id="changelog--added-9100" data-a="added-9100">Added<\/h3>/);
  assert.match(html, /<strong>A <code>new\(\)<\/code> thing\.<\/strong> It works\.</);
  assert.doesNotMatch(html, /8347167|cff17c2/);
});

test('the real page gets the badges, the entries, the contents list and the search text', () => {
  const page = readFileSync('index.html', 'utf8');
  const from = page.match(/class="ver">v([\d.]+)</)[1];
  const out = updatePage(page, from, '9.10.0', LOG);
  assert.match(out, /class="ver">v9\.10\.0</);
  assert.match(out, /Agent Flywheel · v9\.10\.0 · MIT/);
  assert.ok(!out.includes(`v${from}</span>`));
  assert.match(out, /"toc":\[\["9100","9\.10\.0"\],\["990","9\.9\.0"\]/);
  assert.match(out, /"changelog":"[^"]*a new\(\) thing\./);
});

test('a release with no changelog entry stops', () => {
  assert.throws(() => updatePage(readFileSync('index.html', 'utf8'), '0.0.1', '9.11.0', LOG), /no 9\.11\.0 entry/);
});
