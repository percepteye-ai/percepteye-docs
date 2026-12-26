# PerceptEye docs

The Agent Flywheel documentation served at https://docs.percepteye.ai.

## How it works

`index.html` is the only source: all pages live in it, and the browser switches between them by URL hash (`/#quickstart`). It was first exported from a Claude artifact and is now edited here. Do not replace it with a new export: that would drop every change made here since.

On every deploy, Vercel runs `npm run build` (`scripts/build.mjs`), which writes the site to `dist/`:

| File | For | What it is |
| --- | --- | --- |
| `index.html` | People | The page, with highlight.js moved out to `hljs.js` and a description plus links to the agent files added to `<head>`. Looks identical. |
| `llms.txt` | Agents | Index of every page with its one-line description and a link to its Markdown ([llmstxt.org](https://llmstxt.org)). |
| `<page>.md` | Agents | Each page as plain Markdown, e.g. `/quickstart.md`. |
| `llms-full.txt` | Agents | All pages in one Markdown file. |
| `sitemap.xml`, `robots.txt` | Crawlers | The page and every Markdown file. |

Because the agent files are generated from `index.html` on each deploy, they cannot drift from what people see.

## Updating the docs

1. Edit `index.html`. The build writes each page's contents list and the search text, so leave `PAGES[].toc` and `SEARCH` alone.
2. Check it: `npm ci && npm test && npm run build`, then serve `dist/` (for example `python3 -m http.server -d dist`).
3. Open a pull request. Merging to `main` makes Vercel rebuild and deploy.

## When an SDK is released

`.github/workflows/sdk-release.yml` looks every hour. Once PyPI and npm both serve a version newer than the one on the page, it opens a pull request that sets the version and adds the SDK's changelog entries. Its text lists the SDK docs that changed, so you can see which pages here need words too. To run it at once: **Actions** → **sdk-release** → **Run workflow**.

The build fails loudly if the page's structure changes in a way it cannot read (for example a page listed in the navigation with no matching article), rather than publishing incomplete agent files.
