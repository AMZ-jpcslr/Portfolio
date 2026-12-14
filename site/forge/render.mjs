// FORGE: a second steampunk portfolio built from scratch, served at /forge/ as a preview.
// It reuses only the data files (works, research, strengths, contact). Copy is taken from
// those files; nothing here adds new figures. Assets are hand-drawn SVGs in ./assets/.
import { readFileSync } from 'node:fs';
import { narratives } from '../data/author-narratives.js';
import { insights } from '../data/case-insights.js';
import { research, strengths } from '../data/research.js';
import { projectList, specRows } from '../notebook/projects.mjs';
import { contactEmail, githubUrl } from '../notebook/contact.mjs';

const base = '/forge';
const asset = name => readFileSync(new URL(`./assets/${name}`, import.meta.url), 'utf8')
  .replace(/<\?xml[^>]*>\s*/, '').trim();
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Inline an SVG as decoration (hidden from screen readers) with extra classes.
// Each inline copy gets its own ids so repeated assets (gauges, valves) stay valid HTML.
let copies = 0;
const svg = (name, cls = '') => {
  const n = ++copies;
  return asset(name)
    .replace(/\bid="([^"]+)"/g, `id="$1-${n}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1-${n})`)
    .replace(/href="#([^"]+)"/g, `href="#$1-${n}"`)
    .replace('<svg', `<svg class="${cls}" aria-hidden="true" focusable="false"`);
};

/* ── content shared by several pages ──────────────────── */

// One decision line per work, shortened from narratives[kind].engineering / insights[kind].decision.
const decisions = {
  ssd: '候補を見るだけでは、ファイルを何も変えない',
  mania: insights.mania.decision.choice,
  weather: '情報を取得できないときに「警報なし」と表示しない',
  soccer: '位置の良し悪しを点数にし、成功と失敗で重みを更新する',
  proxy: '中継・検出・ログ・ダッシュボードを別々の部品に分ける',
  career: '引用した募集はコピーにして、元が変わっても自分の予定は変えない',
  stream: '保存するまで、編集中の配置を配信に出さない',
  voice: '音声合成と翻訳を分け、翻訳が失敗しても読み上げは止めない',
  moral: '重大な害は、便益がどれだけ大きくても相殺しない',
};
const emblems = { mania: 'em-mania', weather: 'em-weather', soccer: 'em-soccer', proxy: 'em-proxy' };

// The three gauges on the top page. Each figure appears verbatim in the data files.
const gauges = [
  { fig: '20人近く', label: 'まにあう の利用者', note: '利用者に候補画面を見せ、電車の時刻を先に出す画面へ見直しました。', href: `${base}/works/mania/`, from: -135, to: 40 },
  { fig: '約1年半', label: 'Yomiage Bot の運用', note: '約10人のサーバーで、声を出せない友人の会話を支えています。', href: `${base}/works/voice/`, from: -135, to: 70 },
  { fig: '約86%→約1%', label: '研究での誤検知率', note: 'AUCが高くても誤検知が多いと気づき、学習条件を見直しました。', href: `${base}/research/`, from: 100, to: -128 },
];

/* 開発で大事にしていること: wording approved by the author on 2026-12-08 (same as YOMA-OS). */
const principles = [
  ['使う人の場面から考える', '誰のどんな場面で役立つのかを、自分の感覚ではなく利用者の話から確かめます。', 'まにあう。20人近くに使ってもらう中で「経路検索アプリで足りる」という声を聞き、つくる前提から見直しました。', `${base}/works/mania/`],
  ['良い数字が出ても、実際に通用するかを疑う', '一つの指標だけで判断せず、条件を変えて確かめます。', '異常検知AIの研究（PCRC）。ROC-AUCは0.997と高いままでも、別の負荷の正常データの約86％を異常と判定していました。学習条件を見直し、誤検知を約1％まで下げました。', `${base}/research/`],
  ['つくったら、動かし続ける', '失敗や「分からない」状態も想定して、使われ続ける仕組みにします。', 'Shindo Botでは、情報を取得できないときに「警報なし」と表示しないようにしています。Inspection Proxyは家族の会社で運用し、検出結果をログで確かめられるようにしました。', `${base}/works/weather/`],
  ['AIを使っても、スピードと質を両立させる', 'AIはあくまで道具の一つとして使い、速くつくれる分、コードレビューや動作の検証はこれまで以上に丁寧に行います。', 'Help Me SSD。最初の公開から1週間で18回のリリースを重ねながら、外部レビューで見つかったデータの消失につながる不具合も、すぐに直して出し直しました。', `${base}/works/ssd/`],
];

// 経歴: same lines as the YOMA-OS readme (facts from the chapters text only).
const career = [
  ['2021年4月', '須磨学園高等学校に入学。授業の外で個人開発を続け、学校のシステムの電子化にも挑戦'],
  ['2024年3月', '須磨学園高等学校を卒業'],
  ['2024年4月', '立命館大学 情報理工学部に入学。ロボットサッカーの団体でRoboCup SSLに取り組む'],
  ['2025年9月', 'カナダのブリティッシュコロンビア大学（UBC）に留学（〜2026年4月）。社会学と経営学を学び、現地のビジネスプランコンテストに挑戦'],
  ['現在', 'MxD研究室に所属し、AIを使った異常検知を研究。就職活動中'],
];
const message = [
  '「社会の役に立ってから死ぬ」。これは、私が大切にしている人生の抱負です。自分がつくったもので誰かの困りごとを減らす。その小さな貢献を、積み重ねていきたいです。',
  '私の夢は、2112年にドラえもんをつくることです。世界中の「のび太」を助けたい。困ったときや、一人ではうまくいかないときに、その人に寄り添い、挑戦を支えられる存在を技術で実現したいと考えています。',
  '私は、つくることだけでなく、誰のどんな課題を解決するのか、何を優先してつくるのかを考えることにも面白さを感じています。利用者の声と実際の使われ方を確かめ、異なる専門性を持つ方々と協力しながら、使われ続けるプロダクトに育てていきたいです。',
];
const qualifications = [
  ['TOEIC Listening & Reading 公開テスト', '905点'],
  ['TOEFL iBT', '72点'],
  ['実用英語技能検定', '準1級'],
  ['日商簿記検定', '3級'],
];

const works = projectList.map(p => ({ ...p, ...narratives[p.kind], ...insights[p.kind], url: `${base}/works/${p.kind}/`, decision: decisions[p.kind] }));
const featured = works.filter(w => w.featured);
const others = works.filter(w => !w.featured);

/* ── layout ───────────────────────────────────────────── */

const nav = [['works', '作品', '/works/'], ['research', '研究', '/research/'], ['about', '経歴', '/about/'], ['contact', '連絡先', '/contact/']];

function layout({ key, title, description, path, body, origin }) {
  const url = origin + path;
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${origin}/og-image.png?v=workshop-20261124">
<meta name="theme-color" content="#15110d">
<link rel="icon" href="${base}/assets/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}/forge.css">
<script>try{if(localStorage.getItem('forge-brief')==='1')document.documentElement.classList.add('brief')}catch(e){}</script>
<script src="${base}/forge.js" defer></script>
</head>
<body class="page-${key}">
${asset('emblems.svg')}
<a class="skip" href="#main">本文へ移動</a>
<header class="bar">
  <a class="brand" href="${base}/"${key === 'home' ? ' aria-current="page"' : ''}>${svg('mark.svg', 'brand-mark')}<span class="brand-name">北岡 英磨<small>機巧工房 FORGE</small></span></a>
  <nav class="nav" aria-label="ページ">${nav.map(([k, label, href]) => `<a href="${base}${href}"${k === key ? ' aria-current="page"' : ''}${k === 'contact' ? ' class="nav-cta"' : ''}>${label}</a>`).join('')}</nav>
  ${leverSwitch()}
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer class="foot">
  <div class="foot-rule">${svg('divider.svg', 'divider')}</div>
  <p class="foot-cta"><span>読んでくださり、ありがとうございます。</span><a class="btn btn--brass" href="${base}/contact/">連絡する</a></p>
  <nav class="foot-nav" aria-label="フッター">${[['', 'トップ'], ...nav.map(([, l, h]) => [h, l])].map(([h, l]) => `<a href="${base}${h || '/'}">${l}</a>`).join('')}<a href="/">現在のサイト</a></nav>
  <p class="foot-note">このページは試作です（新しいスチームパンク版のプレビュー）。</p>
</footer>
</body>
</html>
`;
}

// "要点だけ" lever: hides the long passages marked .detail on every page.
function leverSwitch() {
  return `<button class="lever" type="button" aria-pressed="false" data-brief-toggle>
    ${svg('lever.svg', 'lever-art')}<span class="lever-label"><b>要点だけ</b><small data-brief-state>オフ</small></span></button>`;
}

const heading = (id, en, ja, lead = '') => `<header class="sec-head"><p class="sec-en" lang="en">${en}</p><h2 id="${id}">${ja}</h2>${lead ? `<p class="sec-lead">${lead}</p>` : ''}</header>`;

function medallion(w, cls = 'medal') {
  if (emblems[w.kind]) return `<svg class="${cls}" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><use href="#${emblems[w.kind]}"/></svg>`;
  return svg('mark.svg', `${cls} ${cls}--mark`);
}

function workCard(w, i) {
  const spec = specRows(w).filter(([k]) => k !== '担当');
  return `<li class="spec-card">
    <a class="spec-link" href="${w.url}">
      <figure class="spec-shot"><img src="${w.image}" alt="" width="640" height="400" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"><span class="spec-glass"></span></figure>
      <div class="spec-body">
        <p class="spec-cat">${medallion(w, 'spec-medal')}<span><b>No.${String(i + 1).padStart(2, '0')}</b>${esc(w.category)}</span></p>
        <h3>${esc(w.title)}</h3>
        <p class="spec-sum">${esc(w.summary)}</p>
        <p class="spec-decision"><span class="tag">判断</span>${esc(w.decision)}</p>
        <dl class="spec-meta">${spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <span class="spec-more">記録を読む<span aria-hidden="true"> →</span></span>
      </div>
    </a></li>`;
}

function gaugeBlock(g, i) {
  return `<li class="gauge" style="--from:${g.from}deg;--to:${g.to}deg">
    <a class="gauge-link" href="${g.href}" aria-describedby="gauge-note-${i}">
      <span class="gauge-dial">${svg('gauge.svg', 'gauge-art')}</span><b class="gauge-fig">${esc(g.fig)}</b>
      <span class="gauge-label">${esc(g.label)}</span>
    </a>
    <p class="gauge-note" id="gauge-note-${i}">${esc(g.note)}</p></li>`;
}

function principleBlock([title, text, proof, href], i) {
  return `<li class="valve"><details${i === 0 ? ' open' : ''}>
    <summary>${svg('valve.svg', 'valve-art')}<span class="valve-no">${['壱', '弐', '参', '肆'][i]}</span><span class="valve-title">${esc(title)}</span></summary>
    <div class="valve-body"><p>${esc(text)}</p>${proof ? `<p class="valve-proof"><span class="tag">根拠</span>${esc(proof)}${href ? ` <a href="${href}">詳しく</a>` : ''}</p>` : ''}</div>
  </details></li>`;
}

// Oscilloscope that replays the research's "normal → fault → alarm" moment when pressed.
function scope(compact = false) {
  return `<div class="scope${compact ? ' scope--compact' : ''}" data-scope>
    <div class="scope-frame">${svg('scope.svg', 'scope-art')}
      <svg class="scope-trace" viewBox="0 0 200 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <line class="scope-th" x1="0" x2="200" y1="52" y2="52"/>
        <polyline class="scope-line" points="" data-scope-line/>
      </svg>
      <span class="scope-readout" data-scope-readout aria-live="polite">待機中</span>
    </div>
    <button class="btn btn--iron scope-btn" type="button" data-scope-run>故障を流してみる</button>
    <p class="scope-cap">正常な振動を学んだモデルの予測誤差（イメージ）。故障に切り替わると誤差が閾値を超え、約43ミリ秒で警報を出しました。</p>
  </div>`;
}

/* ── pages ────────────────────────────────────────────── */

function home() {
  return `
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-copy">
    <p class="hero-eyebrow">立命館大学 情報理工学部 ・ MxD研究室</p>
    <h1 id="hero-title"><span>使う人の場面から考え、</span><span>動き続けるものをつくる。</span></h1>
    <p class="hero-who">北岡 英磨（AMZ-jpcslr）。利用者の声を聞いて画面を直し、つくったものを運用し、AIの研究では「良い数字」を疑ってきました。誰のどんな課題を解くかを考える、プロダクトづくりの仕事を目指しています。</p>
    <p class="hero-actions"><a class="btn btn--brass" href="${base}/works/">主要5作品を見る</a><a class="btn btn--ghost" href="#principles">考え方を読む</a></p>
  </div>
  <div class="hero-engine" data-engine>
    <button class="engine-switch" type="button" aria-pressed="false" data-engine-toggle><span class="engine-dot" aria-hidden="true"></span><span data-engine-label>工房を動かす</span></button>
    ${svg('engine.svg', 'engine-art')}
  </div>
</section>

<section class="gauges-sec" aria-labelledby="gauges-title">
  <h2 id="gauges-title" class="visually-hidden">数字で見る</h2>
  <ul class="gauges">${gauges.map(gaugeBlock).join('')}</ul>
  <p class="gauges-hint">計器にカーソルを合わせる（タップする）と、針が動きます。</p>
</section>

<section class="sec" aria-labelledby="featured-title">
  ${heading('featured-title', 'Featured Works', 'まず見てほしい5作品', '各作品で「何を判断したか」を1行で添えています。')}
  <ul class="spec-grid">${featured.map(workCard).join('')}</ul>
  <p class="sec-more"><a href="${base}/works/">その他の作品も見る（4件）→</a></p>
</section>

<section class="sec" id="principles" aria-labelledby="principles-title">
  ${heading('principles-title', 'Principles', '開発で大事にしていること', 'バルブを開けると、根拠になった作品が出てきます。')}
  <ol class="valves">${principles.map(principleBlock).join('')}</ol>
</section>

<section class="sec sec--split" aria-labelledby="lab-title">
  <div>
    ${heading('lab-title', 'Research', '正常な動きだけを学ぶ異常検知AI', esc(research.lead))}
    <p class="detail">${esc(research.summary.split('。').slice(0, 2).join('。'))}。</p>
    <p><a class="btn btn--ghost" href="${base}/research/">研究を詳しく見る</a></p>
  </div>
  ${scope(true)}
</section>`;
}

function worksPage() {
  return `
<section class="page-head" aria-labelledby="works-title">
  <p class="sec-en" lang="en">Works</p><h1 id="works-title">作品</h1>
  <p class="sec-lead">個人開発と研究の9作品です。まず主要な5作品を、それぞれ「課題・判断・結果」の記録票にまとめています。</p>
</section>
<section class="sec" aria-labelledby="f-title">
  <h2 id="f-title" class="sub-title">主要な作品</h2>
  <ul class="spec-grid">${featured.map(workCard).join('')}</ul>
</section>
<section class="sec" aria-labelledby="o-title">
  <h2 id="o-title" class="sub-title">その他の作品</h2>
  <ul class="drawer-list">${others.map(w => `<li><a class="drawer" href="${w.url}">
    <span class="drawer-pull" aria-hidden="true"></span>
    <span class="drawer-head"><b>${esc(w.title)}</b><small>${esc(w.category)}</small></span>
    <span class="drawer-line">${esc(w.summary)}</span>
    <span class="drawer-decision"><span class="tag">判断</span>${esc(w.decision)}</span></a></li>`).join('')}</ul>
</section>`;
}

function casePage(w) {
  const idx = works.indexOf(w);
  const next = works[(idx + 1) % works.length];
  const process = (w.process || []).map(s => `<li><b>${esc(s.title)}</b><span>${esc(s.body)}</span></li>`).join('');
  return `
<article class="case">
  <header class="case-head">
    <p class="crumb"><a href="${base}/works/">← 作品一覧</a></p>
    <div class="case-title">${medallion(w, 'case-medal')}<div><p class="sec-en">${esc(w.category)}</p><h1>${esc(w.title)}</h1></div></div>
    <p class="case-lead">${esc(w.summary)}</p>
  </header>

  <section class="ticket" aria-labelledby="ticket-title">
    <h2 id="ticket-title" class="ticket-title">修理記録票<small>30秒で読めます</small></h2>
    <dl class="ticket-rows">
      <div><dt>課題</dt><dd>${esc(w.history.reason)}</dd></div>
      <div><dt>判断</dt><dd>${esc(w.decision)}</dd></div>
      <div><dt>結果</dt><dd>${esc(w.history.result)}</dd></div>
    </dl>
    <dl class="ticket-spec">${specRows(w).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>技術</dt><dd>${w.tags.map(esc).join(' / ')}</dd></div></dl>
  </section>

  <figure class="case-shot"><div class="case-frame"><img src="${w.image}" alt="${esc(w.alt)}" loading="eager" decoding="async"></div><figcaption>${esc(w.caption)}</figcaption></figure>

  <div class="case-body detail">
    <section><h2>きっかけ</h2><p>${esc(w.trigger)}</p></section>
    <section><h2>設計で考えたこと</h2><p>${esc(w.engineering)}</p></section>
    ${process ? `<section><h2>進め方</h2><ol class="steps">${process}</ol></section>` : ''}
    <section><h2>使われ方と結果</h2><p>${esc(w.impact)}</p></section>
    <section><h2>振り返り：${esc(w.reflectionTitle)}</h2><p>${esc(w.reflection)}</p></section>
    <section class="case-limits"><h2>まだ確かめられていないこと</h2><p>${esc(w.limits)}</p></section>
    <section><h2>担当</h2><p>${esc(w.collaboration)}</p></section>
  </div>
  <p class="brief-note">「要点だけ」がオンのため、本文を畳んでいます。右上のレバーで全文を表示します。</p>

  <nav class="case-links" aria-label="作品のリンク">
    ${w.live ? `<a class="btn btn--brass" href="${w.live}">${w.liveLabel || '公開版を開く'} ↗</a>` : ''}
    <a class="btn btn--ghost" href="${w.repository}">GitHubで見る ↗</a>
  </nav>
  <p class="case-next"><a href="${next.url}">次の作品：${esc(next.title)} →</a></p>
</article>`;
}

function researchPage() {
  const r = research;
  return `
<article class="case">
  <header class="case-head">
    <p class="crumb"><a href="${base}/">← トップ</a></p>
    <div class="case-title"><svg class="case-medal" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><use href="#em-research"/></svg><div><p class="sec-en">${esc(r.category)}</p><h1>${esc(r.title)}<small>（${r.short}）</small></h1></div></div>
    <p class="case-lead">${esc(r.lead)}</p>
  </header>
  <section class="ticket" aria-labelledby="r-ticket">
    <h2 id="r-ticket" class="ticket-title">研究記録票<small>30秒で読めます</small></h2>
    <dl class="ticket-rows">${r.results.map(x => `<div><dt>${esc(x.fig)}</dt><dd>${esc(x.line)}<small>${esc(x.note)}</small></dd></div>`).join('')}</dl>
    <dl class="ticket-spec"><div><dt>期間</dt><dd>${r.period}</dd></div><div><dt>所属</dt><dd>${r.lab}</dd></div><div><dt>人数</dt><dd>${esc(r.team)}</dd></div><div><dt>担当</dt><dd>${esc(r.role)}</dd></div><div><dt>指導</dt><dd>${esc(r.advisors)}</dd></div></dl>
  </section>
  ${scope()}
  <div class="case-body detail">
    <section><h2>しくみ</h2><p>${esc(r.summary)}</p></section>
    <section><h2>${esc(r.thinkingTitle)}</h2>${r.thinking.map(t => `<p>${esc(t)}</p>`).join('')}
      <figure class="chart"><img src="${r.figures[0].src}" alt="${esc(r.figures[0].alt)}" width="${r.figures[0].width}" height="${r.figures[0].height}" loading="lazy" decoding="async"><figcaption>${esc(r.figures[0].caption)}</figcaption></figure></section>
    <section><h2>警報までの速さ</h2>
      <figure class="chart"><img src="${r.figures[1].src}" alt="${esc(r.figures[1].alt)}" width="${r.figures[1].width}" height="${r.figures[1].height}" loading="lazy" decoding="async"><figcaption>${esc(r.figures[1].caption)}</figcaption></figure></section>
    <section class="case-limits"><h2>まだ確かめられていないこと</h2><p>${esc(r.limits)}</p></section>
    <section><h2>実機での計測</h2><p>${esc(r.device)}</p></section>
    <section><h2>使ったデータ</h2><ul class="plain">${r.sources.map(([n, u]) => `<li><a href="${u}">${esc(n)} ↗</a></li>`).join('')}</ul></section>
  </div>
  <p class="brief-note">「要点だけ」がオンのため、本文を畳んでいます。右上のレバーで全文を表示します。</p>
</article>`;
}

function aboutPage() {
  return `
<section class="page-head" aria-labelledby="about-title">
  <p class="sec-en" lang="en">About</p><h1 id="about-title">経歴と得意分野</h1>
  <p class="sec-lead">${esc(message[2])}</p>
</section>
<section class="sec" aria-labelledby="route-title">
  <h2 id="route-title" class="sub-title">経歴</h2>
  <ol class="route">${career.map(([when, what]) => `<li><span class="route-when">${when}</span><span class="route-what">${esc(what)}</span></li>`).join('')}</ol>
</section>
<section class="sec" aria-labelledby="str-title">
  <h2 id="str-title" class="sub-title">得意分野</h2>
  <ul class="strengths">${strengths.map((s, i) => `<li class="plate-box"><p class="str-no">${['壱', '弐', '参'][i]}</p><h3>${esc(s.title)}</h3><p class="str-tech">${esc(s.tech)}</p><p class="detail">${esc(s.text)}</p><p class="str-ev"><span class="tag">根拠</span>${s.evidence.map(esc).join('、')}</p></li>`).join('')}</ul>
</section>
<section class="sec sec--split" aria-labelledby="msg-title">
  <div><h2 id="msg-title" class="sub-title">抱負と夢</h2>${message.slice(0, 2).map(m => `<p>${esc(m)}</p>`).join('')}</div>
  <div><h2 class="sub-title">資格</h2><ul class="quals">${qualifications.map(([n, v]) => `<li><span>${esc(n)}</span><b>${esc(v)}</b></li>`).join('')}</ul></div>
</section>`;
}

function contactPage() {
  return `
<section class="page-head" aria-labelledby="contact-title">
  <p class="sec-en" lang="en">Contact</p><h1 id="contact-title">連絡先</h1>
  <p class="sec-lead">面談やインターンのご連絡は、メールでお願いします。</p>
</section>
<section class="telegraph" aria-label="メールアドレス">
  <div class="telegraph-key">
    <button class="key-btn" type="button" data-telegraph aria-describedby="tg-status">${svg('telegraph.svg', 'telegraph-art')}<span class="visually-hidden">メールアドレスをコピー</span></button>
    <p class="tg-tape" aria-hidden="true" data-tape></p>
    <p id="tg-status" class="tg-status" aria-live="polite" data-tg-status>電鍵を押すと、メールアドレスをコピーします。</p>
  </div>
  <ul class="contact-list">
    <li><span class="tag">メール</span><a href="mailto:${contactEmail}">${contactEmail}</a></li>
    <li><span class="tag">GitHub</span><a href="${githubUrl}">AMZ-jpcslr ↗</a></li>
  </ul>
</section>`;
}

export function renderForgePages(origin) {
  const site = '北岡 英磨 ｜ 機巧工房 FORGE';
  const pages = [
    { key: 'home', path: '/', title: site, description: '使う人の場面から考え、動き続けるものをつくる。北岡 英磨のポートフォリオ（試作）。', body: home() },
    { key: 'works', path: '/works/', title: `作品 ｜ ${site}`, description: '個人開発と研究の9作品。主要5作品を課題・判断・結果でまとめています。', body: worksPage() },
    ...works.map(w => ({ key: 'works', path: `/works/${w.kind}/`, title: `${w.title} ｜ ${site}`, description: w.summary, body: casePage(w) })),
    { key: 'research', path: '/research/', title: `研究 ｜ ${site}`, description: research.lead, body: researchPage() },
    { key: 'about', path: '/about/', title: `経歴 ｜ ${site}`, description: '経歴、得意分野、抱負と資格。', body: aboutPage() },
    { key: 'contact', path: '/contact/', title: `連絡先 ｜ ${site}`, description: 'メールとGitHub。', body: contactPage() },
  ];
  return pages.map(p => ({ path: p.path, html: layout({ ...p, path: base + p.path, origin }) }));
}
