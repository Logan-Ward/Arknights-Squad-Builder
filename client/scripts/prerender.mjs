/**
 * Last step of the client build: puts the homepage's rendered HTML into
 * dist/index.html, so crawlers that don't run JavaScript still get its
 * heading, text and links.
 *
 * Needs both Vite builds to have run: dist/ (the client) and dist/prerender/
 * (src/prerender.tsx compiled for Node, deleted here once used). Writes:
 *   dist/app.html    the page with an empty root, served for every other route
 *   dist/index.html  the same page with the homepage inside, served at /
 */
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve(import.meta.dirname, '../dist');
const EMPTY_ROOT = '<div id="root"></div>';

const { renderHomePage } = await import('../dist/prerender/prerender.js');
const emptyPage = await readFile(path.join(dist, 'index.html'), 'utf8');
const homeHtml = renderHomePage();

// Fail the build rather than deploy a homepage that is silently empty again.
if (!emptyPage.includes(EMPTY_ROOT)) throw new Error(`dist/index.html has no ${EMPTY_ROOT}`);
if (!homeHtml.includes('<h1')) throw new Error('The prerendered homepage has no <h1>');

await writeFile(path.join(dist, 'app.html'), emptyPage);
await writeFile(
  path.join(dist, 'index.html'),
  // A function, so any "$" in the page isn't read as a replacement pattern.
  emptyPage.replace(EMPTY_ROOT, () => `<div id="root">${homeHtml}</div>`),
);
await rm(path.join(dist, 'prerender'), { recursive: true });
