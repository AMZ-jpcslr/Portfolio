// The home page: a clockwork model town where each work stands in the place it is used.
// Every sentence and figure comes from site/data and the approved text in site/notebook.
import { renderContactLinks } from '../notebook/contact.mjs';
import { aiNote, projectList } from '../notebook/projects.mjs';
import { renderGearRule } from '../notebook/gears.mjs';
import { renderOtherPages } from '../notebook/rooms.mjs';
import { message, principles } from '../notebook/thinking.mjs';
import { narratives } from '../data/author-narratives.js';
import { research } from '../data/research.js';

const esc = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const featured = projectList.filter(p => p.featured);
const others = projectList.filter(p => !p.featured);

const arrow = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>';
const down = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v13M6 12.5l6 6 6-6"/></svg>';
// Marks links that leave this site.
const out = '<svg class="icon icon-out" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16 17 7M9.5 7H17v7.5"/></svg>';

// Screens shown on this page: size is the real pixel size of each file.
const screens = {
  ssd: { width: 1264, height: 761 },
  mania: { width: 905, height: 810 },
  weather: { width: 768, height: 768 },
  soccer: { width: 1778, height: 1144 },
  proxy: { width: 1440, height: 1000 },
};
const credit = '画像の出典　<a href="https://www.jma.go.jp/bosai/nowc/">気象庁</a>・<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>';

function renderHero() {
  return `<section class="hero" aria-labelledby="hero-title">
    <span class="hero-sheet portrait-paper" aria-hidden="true"></span>
    <div class="stage" data-stage aria-hidden="true">
      <picture><source media="(max-width: 999px)" srcset="/workshop/shots/town-tall.webp" width="1000" height="800"><img class="stage-still" src="/workshop/shots/town-wide.webp" width="1600" height="1000" alt="" fetchpriority="high"></picture>
    </div>
    <div class="hero-copy">
      <p class="hero-welcome" lang="en">Welcome to my <em>portfolio site.</em></p>
      <h1 id="hero-title"><span>使う人の場面から考え、</span><span>動き続けるものをつくる。</span></h1>
      <p class="hero-name"><strong>北岡 英磨</strong><span>立命館大学 情報理工学部</span></p>
      <p class="hero-lead">社会や身近な困りごとに取り組む、個人開発と研究をしています。</p>
      <p class="hero-actions"><a class="workshop-entry" href="#featured">代表5作品を見る ${down}</a><a class="home-link" href="#principles">開発で大事にしていること</a></p>
    </div>
    <ul class="hero-works" aria-label="代表5作品">${featured.map(p => `<li><a href="#work-${p.kind}" data-place="${p.kind}"><strong>${esc(p.title)}</strong><span>${esc(p.category)}</span></a></li>`).join('')}</ul>
    <button type="button" class="scene-motion" data-motion hidden><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="when-on" d="M9 6v12M15 6v12"/><path class="when-off" d="M8.5 6v12l9-6z"/></svg><span>模型の動きを止める</span></button>
  </section>`;
}

const proofNames = { '/research/': '大学の研究' };
const proofName = href => proofNames[href] || projectList.find(p => p.path === href)?.title;

function renderPrinciples() {
  return `<section id="principles" class="principles" aria-labelledby="principles-title" tabindex="-1">
    <div class="wrap principles-grid">
      <div class="principles-head"><h2 id="principles-title" class="ink-heading">開発で大事にしていること</h2>
        <a class="home-link" href="/thinking/">根拠になった作品や、学んだこと ${arrow}</a></div>
      <ol>${principles.map(([title, text, , href]) => `<li><h3>${title}</h3><p>${text}</p><a class="proof" href="${href}">${esc(proofName(href))}での取り組み</a></li>`).join('')}</ol>
    </div>
  </section>`;
}

const summaries = {
  ssd: `<p>Steam・Epic Gamesなどのゲームを容量順にまとめ、新作を入れるために何を移せば足りるかを提案するアプリです。2026年12月7日に公開し、1週間で18回のリリースを重ねました。</p>
        <p>ソフトウェア情報サイト<a href="https://forest.watch.impress.co.jp/docs/digest/2167108.html">「窓の杜」のダイジェストニュース</a>に掲載され、配布ページからの累計ダウンロードは300を超えました。</p>`,
};
const questions = { ssd: '次のゲーム、今の空き容量で入る？', mania: '今出たら、何時の電車に乗れる？' };

function renderWork(p) {
  const size = screens[p.kind];
  return `<li><article id="work-${p.kind}" class="work${p.kind === 'ssd' ? ' work--lead' : ''}" data-stop="${p.kind}" tabindex="-1" aria-labelledby="work-${p.kind}-title">
      <figure class="work-screen"><a class="screen-case" href="${p.path}" tabindex="-1" aria-hidden="true"><img src="${p.image}" width="${size.width}" height="${size.height}" alt="" loading="lazy" decoding="async"></a>
        ${p.kind === 'weather' ? `<figcaption>Botの出力画像。${credit}</figcaption>` : ''}</figure>
      <div class="work-copy">
        <h3 id="work-${p.kind}-title">${esc(p.title)}<small>${esc(p.category)}${p.kind === 'ssd' ? '・最新作' : ''}</small></h3>
        ${questions[p.kind] ? `<p class="work-question">${questions[p.kind]}</p>` : ''}
        ${summaries[p.kind] || `<p>${esc(narratives[p.kind].summary)}</p>`}
        <dl><div><dt>担当</dt><dd>${esc(p.spec.role)}</dd></div><div><dt>人数</dt><dd>${esc(p.spec.team)}</dd></div><div><dt>期間</dt><dd>${esc(p.spec.period)}</dd></div><div><dt>技術</dt><dd><ul class="tech">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul></dd></div></dl>
        <p class="work-links"><a class="chapter-link" href="${p.path}" aria-label="${esc(p.title)}の詳細を見る">詳しく見る</a>${p.live ? `<a class="home-link" href="${p.live}">${p.kind === 'ssd' ? 'ダウンロードページ' : '公開アプリ'} ${out}</a>` : ''}<a class="home-link" href="${p.repository}">${p.kind === 'ssd' ? 'GitHubの配布ページ' : 'GitHub'} ${out}</a></p>
      </div>
    </article></li>`;
}

function renderWorks() {
  return `<section id="featured" class="works" aria-labelledby="works-title" tabindex="-1">
    <div class="works-column">
      <div class="home-heading"><h2 id="works-title" class="ink-heading">代表5作品</h2>${renderGearRule()}<p class="ai-note">${aiNote}</p></div>
      <ol class="work-list">${featured.map(renderWork).join('')}</ol>
      <div class="works-others"><h3>その他の作品</h3>
        <ul>${others.map(p => `<li><a href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.summary)}</span></a></li>`).join('')}</ul>
        <a class="home-link" href="/works/">作品一覧を見る ${arrow}</a></div>
    </div>
  </section>`;
}

function renderResearch() {
  const f = research.figures[1];
  return `<section class="research" aria-labelledby="research-title"><div class="wrap research-grid">
    <div><h2 id="research-title" class="ink-heading">${research.title}</h2>
      <p class="research-where">大学での研究・${research.lab}</p>
      <p>${research.lead}</p><p>学習には正常なデータだけを使います。故障のデータは集めにくいため、「いつもと違う動き」を見つける考え方をとっています。</p>
      <dl><div><dt>担当</dt><dd>${research.role}</dd></div><div><dt>技術</dt><dd><ul class="tech">${research.tags.map(t => `<li>${t}</li>`).join('')}</ul></dd></div></dl>
      <a class="chapter-link" href="/research/">研究を詳しく見る</a></div>
    <figure><img src="${f.src}" width="${f.width}" height="${f.height}" alt="${f.alt}" fetchpriority="low"><figcaption>${f.caption}</figcaption></figure>
  </div></section>`;
}

function renderClose() {
  return `<section class="close" aria-labelledby="close-title"><div class="wrap close-grid">
    <div class="wave-figure"><span class="portrait-paper" aria-hidden="true"></span><img src="/workshop/shots/yoma-wave.webp" width="630" height="887" alt="手を振る北岡のイラスト" loading="lazy" decoding="async"></div>
    <div class="close-copy"><h2 id="close-title" class="ink-heading">「社会の役に立ってから死ぬ」</h2>
      <p>${message[0].replace('「社会の役に立ってから死ぬ」。これは、', 'これは、')}</p>
      <p>${message[1]}</p>
      <p class="close-invite">選考や制作についてのご連絡は、メールでお気軽にどうぞ。</p>
      ${renderContactLinks()}
    </div>
  </div></section>`;
}

export const renderHome = () => renderHero() + renderPrinciples() + renderWorks() + renderResearch() + renderClose() + renderOtherPages();
