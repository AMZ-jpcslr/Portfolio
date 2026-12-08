// Checks the built main site in dist/: every page renders without JavaScript, metadata, unique ids,
// image alt text, and every internal link and anchor resolves to a built file.
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { projectList } from '../site/notebook/projects.mjs';

const dist = new URL('../dist/', import.meta.url);
// The home page's canonical link tells which origin the build used (SITE_URL or the default).
const origin = new URL((await readFile(new URL('index.html', dist), 'utf8')).match(/<link rel="canonical" href="([^"]+)">/)[1]).origin;
const routes = ['/', '/works/', '/research/', '/about/', '/contact/', ...projectList.map(p => `/projects/${p.kind}/`)];
const pages = new Map();
const ids = new Map();

for (const pathname of routes) {
  const html = await readFile(new URL('.' + pathname + 'index.html', dist), 'utf8');
  pages.set(pathname, html);
  assert.match(html, /<html lang="ja">/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${pathname}">`), `Missing canonical on ${pathname}`);
  assert.ok(html.includes(`property="og:image" content="${origin}/og-image.png`), `Missing og:image on ${pathname}`);
  assert.match(html, /<main id="main"[^>]*>[\s\S]*?<h1\b/, `Content must be rendered without JavaScript on ${pathname}`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `Invalid primary heading count on ${pathname}`);
  const pageIds = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(pageIds).size, pageIds.length, `Duplicate id on ${pathname}`);
  ids.set(pathname, new Set(pageIds));
  for (const tag of html.matchAll(/<img\b[^>]*>/g)) assert.match(tag[0], /\salt="[^"]*"/, `Image missing alt on ${pathname}`);
  assert.doesNotMatch(html, /修理記録票|研究記録票|打電/, `Worldview wording left on ${pathname}`);
}

for (const [pathname, html] of pages) {
  for (const [, target] of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(target) || target.startsWith('#') && target.length > 1 && ids.get(pathname).has(target.slice(1))) continue;
    if (target.startsWith('#')) assert.fail(`Unresolved anchor at ${pathname}: ${target}`);
    const url = new URL(target, origin + pathname);
    if (url.hash && pages.has(url.pathname)) assert.ok(ids.get(url.pathname).has(url.hash.slice(1)), `Unresolved anchor at ${pathname}: ${target}`);
    const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    assert.ok((await stat(new URL('.' + file, dist))).isFile(), `Missing file at ${pathname}: ${target}`);
  }
}

for (const p of projectList) assert.ok(pages.get('/works/').includes(`href="/projects/${p.kind}/"`), `Missing work card: ${p.kind}`);
const about = pages.get('/about/');
for (const label of ['TOEIC', '905点', 'TOEFL', '準1級', '簿記']) assert.ok(about.includes(label), `Missing About information: ${label}`);
assert.ok(pages.get('/').includes('data-meter'), 'The hanging reading meter must stay on every page');
const css = await readFile(new URL('forge/forge.css', dist), 'utf8');
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /:focus-visible/);
console.log(`PASS: ${routes.length} pages, metadata, ids, alt text, links and anchors in ${dist.pathname}`);
