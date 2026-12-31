import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderAbout } from '../site/notebook/about.mjs';
import { renderHome } from '../site/workshop/home.mjs';
import { renderContact, renderResearchPage, renderWorksPage } from '../site/notebook/home.mjs';
import { projectList, renderProject } from '../site/notebook/projects.mjs';
import { renderRetroPages } from '../site/retro/render.mjs';
import { renderForgePages } from '../site/forge/render.mjs';
import { renderRoomFooter } from '../site/notebook/rooms.mjs';
import { renderThinking } from '../site/notebook/thinking.mjs';

const source = new URL('../site/', import.meta.url);
const output = new URL('../dist/', import.meta.url);
const siteName = 'AMZ-jpcslr';
const homeDescription = 'AMZ-jpcslr（北岡 英磨）のポートフォリオ。個人開発と研究の9作品を、実際の画面と動画で紹介します。';

export function siteOrigin(env = process.env) {
  const value = env.SITE_URL || 'https://portfolio-amz-jpcslr.vercel.app';
  const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('SITE_URL must be the site origin, e.g. https://portfolio.example.com');
  }
  return url.origin;
}

function escape(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function socialMetadata(origin, page = {}) {
  const title = page.title || siteName;
  const description = page.description || homeDescription;
  const image = `${origin}/og-image.png?v=paper-20261208`;
  const alt = 'AMZ-jpcslr（北岡 英磨）のポートフォリオ。からくり修理屋のイラスト。';
  const url = origin + (page.path || '/');
  const og = { title, description, type: 'website', site_name: siteName, locale: 'ja_JP', url, image, 'image:type': 'image/png', 'image:width': '1200', 'image:height': '630', 'image:alt': alt };
  const twitter = { card: 'summary_large_image', title, description, image, 'image:alt': alt };
  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    ...Object.entries(og).map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}">`),
    ...Object.entries(twitter).map(([key, value]) => `<meta name="twitter:${key}" content="${escape(value)}">`),
    `<link rel="canonical" href="${escape(url)}">`
  ].join('\n    ');
}

function buildHomeTemplate(template) {
  const headerLinks = `<a class="header-link" href="/contact/"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m4 7.5 8 6 8-6"/></svg><span>連絡先</span></a>
      <a class="header-link" href="https://github.com/AMZ-jpcslr"><img src="/notebook/icons/github.svg" width="19" height="19" alt=""><span>GitHub</span></a>
      `;
  // On the first visit the model is put together before the reader's eyes.
  const firstVisit = "<script>try{if(!sessionStorage.getItem('town-built')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&localStorage.getItem('town-paused')!=='yes'){sessionStorage.setItem('town-built','1');document.documentElement.classList.add('will-build')}}catch{}</script>";
  const home = template
    .replace('<div class="site-menu">', headerLinks + '<div class="site-menu">')
    .replace('  </head>', `    <link rel="stylesheet" href="/workshop/home.css">
    ${firstVisit}
    <script type="module" src="/workshop/home.js"></script>
  </head>`);
  if (!home.includes('header-link') || !home.includes('/workshop/home.css')) throw new Error('The shared template no longer fits the home page');
  return home;
}

export async function buildSocialMetadata() {
  const template = await readFile(new URL('index.html', source), 'utf8');
  const meta = '<!-- notebook-metadata -->';
  const content = '<!-- notebook-content -->';
  if (!template.includes(meta) || !template.includes(content)) throw new Error('Notebook template markers are missing.');
  const origin = siteOrigin();
  await rm(output, { recursive: true, force: true });
  for (const name of ['assets', 'recordings', 'interaction-demos']) {
    await cp(new URL(name + '/', source), new URL(name + '/', output), { recursive: true });
  }
  await cp(new URL('notebook/', source), new URL('notebook/', output), {
    recursive: true,
    filter: from => !from.endsWith('.mjs')
  });
  for (const file of ['fonts.css', 'favicon.svg', 'og-image.png']) {
    await cp(new URL(file, source), new URL(file, output));
  }
  // The home page adds a 3D model, its own styles and two direct links in the header to the shared template.
  await cp(new URL('workshop/', source), new URL('workshop/', output), {
    recursive: true,
    filter: from => !from.endsWith('.mjs') && !/[\\/]src$/.test(from)
  });
  const homeTemplate = buildHomeTemplate(template);
  const pages = [
    { path: '/', title: `北岡 英磨のポートフォリオ ｜ ${siteName}`, description: homeDescription, render: renderHome, template: homeTemplate },
    { path: '/thinking/', title: `考え方 ｜ ${siteName}`, description: '開発で大事にしている4つの考え方と、その根拠になった作品、作品や研究から学んだことをまとめています。', render: renderThinking },
    { path: '/works/', title: `作品一覧 ｜ ${siteName}`, description: '主要な5作品とその他の作品を、課題・担当・期間とあわせて紹介します。', render: renderWorksPage },
    { path: '/research/', title: `研究 ｜ ${siteName}`, description: '正常な動きだけを学ぶ異常検知AI（PCRC）の研究。結果、考え方、実機での計測を紹介します。', render: renderResearchPage },
    { path: '/contact/', title: `連絡先 ｜ ${siteName}`, description: '北岡 英磨への連絡先（メール・GitHub）です。', render: renderContact },
    { path: '/about/', title: `経歴とスキル ｜ ${siteName}`, description: '高校・大学・UBC交換留学・現在の4章から、北岡 英磨の歩みと制作に使っている技術、資格を紹介します。', render: renderAbout },
    ...projectList.map(project => ({
      path: project.path, title: `${project.title} ｜ ${siteName}`,
      description: project.summary, render: () => renderProject(project.kind)
    }))
  ];
  // Prototype of a separate retro design, served at /retro/ without touching the current pages.
  await cp(new URL('retro/', source), new URL('retro/', output), { recursive: true, filter: from => !from.endsWith('.mjs') });
  for (const page of renderRetroPages(origin)) {
    const folder = new URL('retro' + page.path, output);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), page.html);
  }
  // FORGE: a second steampunk design built from scratch, previewed at /forge/.
  await cp(new URL('forge/', source), new URL('forge/', output), { recursive: true, filter: from => !from.endsWith('.mjs') });
  for (const page of renderForgePages(origin)) {
    const folder = new URL('forge' + page.path, output);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), page.html);
  }
  for (const page of pages) {
    let body = await page.render();
    // Every page but the top ends with links to the other pages.
    if (page.path !== '/') body += renderRoomFooter(page.path);
    if (typeof body !== 'string' || !body.trim()) throw new Error(`Missing content for ${page.path}`);
    let html = (page.template || template).replace(meta, () => socialMetadata(origin, page)).replace(content, () => body);
    // Mark the navigation plate of the page being built.
    html = html.replace(new RegExp(`(<a (?:class="[^"]*" )?href="${page.path}")>`), '$1 aria-current="page">');
    const folder = new URL('.' + page.path, output);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), html.replace(/^[ \t]+(?=\r?$)/gm, ''));
  }
  console.log(`Built ${pages.length} static pages at ${origin}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildSocialMetadata();
  await import('./check.mjs');
}
