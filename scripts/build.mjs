import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderRetroPages } from '../site/retro/render.mjs';
import { renderForgePages } from '../site/forge/render.mjs';

const source = new URL('../site/', import.meta.url);
const output = new URL('../dist/', import.meta.url);

export function siteOrigin(env = process.env) {
  const value = env.SITE_URL || 'https://portfolio-amz-jpcslr.vercel.app';
  const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('SITE_URL must be the site origin, e.g. https://portfolio.example.com');
  }
  return url.origin;
}

export async function buildSocialMetadata() {
  const origin = siteOrigin();
  await rm(output, { recursive: true, force: true });
  for (const name of ['assets', 'recordings', 'interaction-demos']) {
    await cp(new URL(name + '/', source), new URL(name + '/', output), { recursive: true });
  }
  // The earlier notebook design's icons are still used by the retro pages.
  await cp(new URL('notebook/', source), new URL('notebook/', output), {
    recursive: true,
    filter: from => !from.endsWith('.mjs')
  });
  for (const file of ['fonts.css', 'favicon.svg', 'og-image.png']) {
    await cp(new URL(file, source), new URL(file, output));
  }
  // Separate retro design ("YOMA-OS"), served at /retro/.
  await cp(new URL('retro/', source), new URL('retro/', output), { recursive: true, filter: from => !from.endsWith('.mjs') });
  for (const page of renderRetroPages(origin)) {
    const folder = new URL('retro' + page.path, output);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), page.html);
  }
  // Main site: steampunk design (site/forge). Its css, js and svg are served from /forge/.
  await cp(new URL('forge/', source), new URL('forge/', output), { recursive: true, filter: from => !from.endsWith('.mjs') });
  const pages = renderForgePages(origin);
  for (const page of pages) {
    if (!page.html.includes('<h1')) throw new Error(`Missing content for ${page.path}`);
    const folder = new URL('.' + page.path, output);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), page.html);
  }
  // The preview address /forge/ now points at the main site.
  await writeFile(new URL('forge/index.html', output), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/"><link rel="canonical" href="/"><title>移動しました</title><a href="/">トップへ</a>\n');
  console.log(`Built ${pages.length} static pages at ${origin}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildSocialMetadata();
  await import('./check.mjs');
}
