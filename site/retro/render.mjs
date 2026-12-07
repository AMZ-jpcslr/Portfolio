// Prototype: a retro "old station & office" portfolio, split into pages under /retro/.
// It reuses the current site's data. Gimmicks fire on hover, focus or click, not on page change.
import { projectList } from '../notebook/projects.mjs';
import { narratives } from '../data/author-narratives.js';
import { aboutTools } from '../notebook/about.mjs';
import { contactEmail, githubUrl } from '../notebook/contact.mjs';

const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

const base = '/retro';

// Board columns: line type (種別), short destination (行先), and service state (状態).
const boardRows = {
  mania: { type: 'app', typeLabel: 'アプリ', dest: '次の電車がすぐ分かる', state: '運行中' },
  career: { type: 'app', typeLabel: 'アプリ', dest: '就活の日程をひとつに', state: '運行中' },
  stream: { type: 'tool', typeLabel: 'ツール', dest: '配信画面を自分で組む', state: '運行中' },
  voice: { type: 'bot', typeLabel: 'Bot', dest: '声が出せなくても会話へ', state: '運行中' },
  weather: { type: 'bot', typeLabel: 'Bot', dest: '作業中も速報に気づく', state: '運行中' },
  moral: { type: 'lab', typeLabel: '研究', dest: '行動の前に影響を考えるAI', state: '試運転' },
  proxy: { type: 'tool', typeLabel: 'ツール', dest: '見えない通信を見える化', state: '運行中' },
  soccer: { type: 'lab', typeLabel: '研究', dest: '位置取りを比べて試す', state: '試運転' },
};

const message = [
  '「社会の役に立ってから死ぬ」。これは、私が大切にしている人生の抱負です。自分がつくったもので誰かの困りごとを減らす。その小さな貢献を、積み重ねていきたいです。',
  '私の夢は、2112年にドラえもんをつくることです。困ったときや、一人ではうまくいかないときに、その人に寄り添い、挑戦を支えられる存在を技術で実現したいと考えています。',
  'つくることだけでなく、誰のどんな課題を解決するのか、何を優先してつくるのかを考えることにも面白さを感じています。利用者の声と実際の使われ方を確かめながら、使われ続けるプロダクトに育てていきたいです。',
];

const route = [
  { key: 'school', period: '2021.04', name: '須磨学園高校', kana: 'すまがくえん', note: '授業の外でも個人開発を続けていました。学校のシステムを電子化しようとしたものの、うまくいかず、人生で初めて挫折を味わった時期です。' },
  { key: 'university', period: '2024.04', name: '立命館大学', kana: 'りつめいかん', note: '情報理工学部に入学し、ロボットサッカーの団体でRoboCup SSLに取り組みました。新しい趣味としてイラストも描き始め、いろいろなピッチコンテストにも足を運びました。' },
  { key: 'ubc', period: '2025.09', name: 'UBC', kana: 'ゆーびーしー', note: 'カナダのブリティッシュコロンビア大学で社会学と経営学を学びました。現地のビジネスプランコンテストにも挑戦しましたが、結果は振るわず、力不足を痛感しました。' },
  { key: 'present', period: '現在', name: 'MxD研究室', kana: 'げんざいち', note: 'MxD研究室に所属しています。技術で人の困りごとを解決するという軸を、どのような仕事で実現するかを、就職活動を通じて具体的にしているところです。', current: true },
  { key: 'dream', period: '2112', name: 'ドラえもん', kana: 'しゅうてん', note: '世界中の「のび太」を助けたい。困ったときに寄り添い、挑戦を支えられる存在を、技術で実現することが終点です。', terminal: true },
];

const skills = [
  { title: 'Webアプリと画面設計', tech: 'TypeScript / Next.js / JavaScript', text: '使う人が最初に何を知りたいかを聞き、いつ、どの画面で操作するかを考えて設計しています。', color: 'app' },
  { title: '音声とリアルタイム通知', tech: 'VOICEVOX / Discord / WebSocket', text: '文字や外部の情報を、音声や通知としてDiscord上の会話へ届けています。', color: 'bot' },
  { title: 'AIの行動判断と検証', tech: 'Python / シミュレーション', text: 'AIが行動を選ぶ前に周囲への影響を評価する仕組みを研究し、戦略をシミュレーションで試しています。', color: 'lab' },
];

const qualifications = [
  { name: 'TOEIC L&amp;R', value: '905点', date: '2026.10' },
  { name: 'TOEFL iBT', value: '72点', date: '2025.07' },
  { name: '実用英語技能検定', value: '準1級', date: '' },
  { name: '日商簿記検定', value: '3級', date: '' },
];

const pages = [
  { key: 'home', path: '/', label: 'ホーム' },
  { key: 'works', path: '/works/', label: '作品' },
  { key: 'route', path: '/route/', label: '歩み' },
  { key: 'skills', path: '/skills/', label: 'スキル' },
  { key: 'contact', path: '/contact/', label: '連絡先' },
];

// Split-flap cells: each character sits on its own flap. Japanese strings use one wide flap (幕).
const flapChars = (text, cls = '') => `<span class="flaps ${cls}" data-flap="${esc(text)}" aria-hidden="true">${[...text].map(ch => `<span class="flap"><i>${ch === ' ' ? '&nbsp;' : esc(ch)}</i></span>`).join('')}</span>`;
const flapStrip = (text, pool) => `<span class="strip" data-strip="${esc(text)}" data-pool="${esc(pool.join('|'))}" aria-hidden="true"><span class="strip-face">${esc(text)}</span></span>`;
const destinations = Object.values(boardRows).map(row => row.dest);

function layout(page, title, body, description) {
  const nav = pages.map(item => `<a href="${base}${item.path}"${item.key === page ? ' aria-current="page"' : ''}>${item.label}</a>`).join('');
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#efe6d2">
  <meta name="robots" content="noindex">
  <title>${title} ｜ 北岡 英磨（試作）</title>
  <meta name="description" content="${esc(description)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${base}/retro.css">
  <script>document.documentElement.classList.add('js')</script>
  <script src="${base}/retro.js" defer></script>
</head>
<body data-page="${page}">
  <a class="skip" href="#main">本文へ移動</a>
  <header class="top">
    <a class="sign" href="${base}/"><span class="sign-jp">きたおか</span><span class="sign-en" lang="en">KITAOKA</span></a>
    <nav class="tabs" aria-label="ページ">${nav}</nav>
  </header>
  <main id="main" class="main main--${page}">
${body}
  </main>
  <footer class="foot"><p>新しいデザインの試作です。<a href="/">現在のポートフォリオへ</a></p></footer>
</body>
</html>
`;
}

/* ── Home ─────────────────────────────────────────── */
function renderHome() {
  const leds = ['「社会の役に立ってから死ぬ」', '2112年にドラえもんをつくる', '8本の作品が出発をお待ちしています'];
  const buttons = [
    { href: '/works/', label: '作品', sub: '8本', price: '01' },
    { href: '/route/', label: '歩み', sub: 'メッセージと経歴', price: '02' },
    { href: '/skills/', label: 'スキル', sub: '技術・資格', price: '03' },
    { href: '/contact/', label: '連絡先', sub: 'メール・GitHub', price: '04' },
  ];
  return `<section class="board board--hero" aria-labelledby="hero-title">
      <div class="board-head"><span>出発案内</span><span lang="en">DEPARTURES</span><span class="board-clock" data-clock>${flapChars('00:00', 'flaps--digits flaps--clock')}</span></div>
      <h1 id="hero-title" class="hero-name" data-shuffle><span class="sr-only">北岡 英磨 / YOMA KITAOKA</span>${flapChars('YOMA', 'flaps--hero')}${flapChars('KITAOKA', 'flaps--hero')}</h1>
      <p class="hero-line"><span class="hero-label">所属</span>立命館大学 情報理工学部</p>
      <p class="hero-line"><span class="hero-label">行先</span>社会や身近な困りごとを、技術で減らす</p>
      <button type="button" class="led" data-led='${esc(JSON.stringify(leds))}' aria-label="電光掲示の文言を切り替える"><span class="led-text" aria-live="polite">${leds[0]}</span><span class="led-hint" aria-hidden="true">押す</span></button>
      <p class="hint hint--dark">文字盤にカーソルを合わせると、1枚ずつめくれます。</p>
    </section>
    <section class="vending" aria-labelledby="vending-title">
      <h2 id="vending-title" class="vending-title"><span>きっぷうりば</span>行き先をえらんでください</h2>
      <ul class="vending-buttons">${buttons.map(b => `<li><a class="vend" href="${base}${b.href}"><span class="vend-lamp" aria-hidden="true"></span><span class="vend-label">${b.label}</span><span class="vend-sub">${b.sub}</span><span class="vend-price" aria-hidden="true">${b.price}</span></a></li>`).join('')}</ul>
    </section>`;
}

/* ── Works ────────────────────────────────────────── */
function renderRow(project, index) {
  const row = boardRows[project.kind];
  const no = String(index + 1).padStart(2, '0');
  return `<li class="dep" data-type="${row.type}">
      <a class="dep-link" href="${base}/works/${project.kind}/">
        <span class="dep-no">${flapChars(no, 'flaps--digits')}<span class="sr-only">${no}番線</span></span>
        <span class="dep-type dep-type--${row.type}">${row.typeLabel}</span>
        <span class="dep-title"><span class="sr-only">${esc(project.title)}：</span>${flapStrip(project.title, projectList.map(p => p.title))}</span>
        <span class="dep-dest"><span class="sr-only">${esc(row.dest)}（${row.state}）</span>${flapStrip(row.dest, destinations)}</span>
        <span class="dep-state dep-state--${row.state === '運行中' ? 'run' : 'trial'}" aria-hidden="true">${row.state}</span>
      </a>
    </li>`;
}

function renderWorks() {
  return `<section class="board board--works" aria-labelledby="works-title">
      <div class="board-head"><h1 id="works-title">作品 出発案内</h1><span lang="en">WORKS</span></div>
      <div class="filter" role="group" aria-label="種別で絞り込む">
        <button type="button" aria-pressed="true" data-filter="all">すべて</button>
        <button type="button" aria-pressed="false" data-filter="app">アプリ</button>
        <button type="button" aria-pressed="false" data-filter="bot">Bot</button>
        <button type="button" aria-pressed="false" data-filter="tool">ツール</button>
        <button type="button" aria-pressed="false" data-filter="lab">研究</button>
      </div>
      <div class="dep-head" aria-hidden="true"><span>番線</span><span>種別</span><span>作品</span><span>行先</span><span>状態</span></div>
      <ol class="deps">${projectList.map(renderRow).join('')}</ol>
      <p class="board-foot">行にカーソルを合わせると表示がめくれ、押すと作品の案内へ進みます。</p>
    </section>`;
}

function renderWork(project, index) {
  const row = boardRows[project.kind];
  const copy = narratives[project.kind];
  const prev = projectList[(index + projectList.length - 1) % projectList.length];
  const next = projectList[(index + 1) % projectList.length];
  const notes = [
    ['trigger', 'きっかけ', copy.trigger],
    ['role', '担当', copy.collaboration],
    ['craft', '工夫', copy.engineering],
    ['result', '結果', copy.impact],
    ['limit', '課題', copy.limits],
  ];
  const links = [
    project.live ? `<a class="btn" href="${project.live}" rel="noopener">公開版を開く <span aria-hidden="true">↗</span></a>` : '',
    `<a class="btn btn--line" href="${project.repository}" rel="noopener">GitHub <span aria-hidden="true">↗</span></a>`,
  ].join('');
  return `<nav class="crumb" aria-label="現在地"><a href="${base}/works/">← 作品 出発案内</a></nav>
    <article class="work">
      <header class="work-head">
        <p class="work-meta"><span class="dep-type dep-type--${row.type}">${row.typeLabel}</span><span class="work-no">${String(index + 1).padStart(2, '0')}番線</span><span class="dep-state dep-state--${row.state === '運行中' ? 'run' : 'trial'}">${row.state}</span></p>
        <h1>${esc(project.title)}</h1>
        <p class="work-dest">行先　${esc(row.dest)}</p>
        <p class="work-summary">${esc(copy.summary)}</p>
        <ol class="mini-route" aria-label="使い方の流れ">${copy.flow.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        <p class="work-tags">${project.tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</p>
        <p class="work-links">${links}</p>
      </header>
      <figure class="slide" data-slide>
        <button type="button" class="slide-frame" aria-label="スライドを映写機に差し込んで拡大する" aria-pressed="false">
          <span class="slide-mount"><img src="${project.image}" alt="${esc(project.alt)}" width="800" height="500" decoding="async"></span>
          <span class="slide-label" aria-hidden="true">${esc(project.title)}</span>
        </button>
        <figcaption>${esc(project.caption)}</figcaption>
      </figure>
      <section class="cards" aria-label="作品の説明">
        <div class="card-tabs" role="tablist" aria-label="説明の項目">${notes.map(([key, label], i) => `<button type="button" role="tab" id="tab-${key}" aria-controls="card-${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${label}</button>`).join('')}</div>
        ${notes.map(([key, label, text], i) => `<div class="card" role="tabpanel" id="card-${key}" aria-labelledby="tab-${key}"${i === 0 ? '' : ' data-inactive'}><h2>${label}</h2><p>${esc(text)}</p></div>`).join('')}
      </section>
      <nav class="trains" aria-label="ほかの作品">
        <a href="${base}/works/${prev.kind}/"><small>前の列車</small>${esc(prev.title)}</a>
        <a href="${base}/works/${next.kind}/"><small>次の列車</small>${esc(next.title)}</a>
      </nav>
    </article>`;
}

/* ── Route (message + history) ────────────────────── */
function renderRoute() {
  const active = route.findIndex(stop => stop.current);
  return `<h1 class="page-title"><span lang="en">ROUTE</span>歩み</h1>
    <section class="notice" aria-labelledby="notice-title">
      <h2 id="notice-title" class="notice-title"><span>お知らせ</span>一緒につくりたいこと</h2>
      ${message.map(p => `<p>${p}</p>`).join('')}
      <p class="notice-sign">北岡 英磨</p>
    </section>
    <section class="line" aria-labelledby="line-title">
      <h2 id="line-title" class="sub-title">これまでの停車駅</h2>
      <p class="hint">駅にカーソルを合わせるか、押すと駅名標が出ます。</p>
      <ol class="line-map">${route.map((stop, i) => `<li class="line-stop${stop.current ? ' is-current' : ''}${stop.terminal ? ' is-terminal' : ''}">
          <button type="button" class="line-btn" data-stop="${i}" aria-controls="stop-${stop.key}" aria-expanded="${i === active}"><span class="line-dot" aria-hidden="true"></span><span class="line-period">${stop.period}</span><span class="line-name">${stop.name}</span></button>
        </li>`).join('')}</ol>
      <div class="station-signs">${route.map((stop, i) => {
        const prev = route[i - 1]?.name ?? '';
        const next = route[i + 1]?.name ?? '';
        return `<div class="station" id="stop-${stop.key}"${i === active ? '' : ' data-inactive'}>
          <div class="station-plate">
            <span class="station-kana">${stop.kana}</span>
            <span class="station-name">${stop.name}${stop.current ? '<small>現在地</small>' : ''}${stop.terminal ? '<small>終点</small>' : ''}</span>
            <span class="station-bar"><span>${prev ? '← ' + prev : ''}</span><span>${stop.period}</span><span>${next ? next + ' →' : ''}</span></span>
          </div>
          <p>${stop.note}</p>
        </div>`;
      }).join('')}</div>
    </section>`;
}

/* ── Skills ───────────────────────────────────────── */
function renderSkills() {
  return `<h1 class="page-title"><span lang="en">MILEAGE</span>スキル</h1>
    <section aria-labelledby="skills-title">
      <h2 id="skills-title" class="sub-title">得意なこと</h2>
      <ul class="skill-cards">${skills.map(skill => `<li class="skill-card skill-card--${skill.color}"><b>${skill.title}</b><span class="skill-tech">${skill.tech}</span><span class="skill-text">${skill.text}</span></li>`).join('')}</ul>
    </section>
    <section class="board board--small" aria-labelledby="tools-title">
      <div class="board-head"><h2 id="tools-title">ツール使用歴</h2><span lang="en">ODOMETER</span></div>
      <p class="hint hint--dark">行にカーソルを合わせるか押すと、メーターが回ります。</p>
      <ul class="tools">${aboutTools.map(tool => {
        const [, number, unit] = tool.duration.match(/^(\d+)(.*)$/);
        return `<li class="tool" tabindex="0"><span class="tool-name">${tool.name}</span><span class="tool-count"><span class="sr-only">${tool.duration}</span>${flapChars(number.padStart(2, '0'), 'flaps--digits')}<span class="tool-unit" aria-hidden="true">${unit}</span></span><span class="tool-use">${tool.use}</span></li>`;
      }).join('')}</ul>
    </section>
    <section aria-labelledby="quals-title">
      <h2 id="quals-title" class="sub-title">資格 ─ スタンプ帳</h2>
      <p class="hint">台紙を押すと、駅スタンプが押されます。</p>
      <ul class="stamps">${qualifications.map((q, i) => `<li><button type="button" class="stamp-card" aria-pressed="false"><span class="stamp-name">${q.name}</span><span class="stamp-text">${q.value}${q.date ? `（${q.date}）` : ''}</span><span class="stamp" aria-hidden="true" style="--tilt:${[-8, 6, -4, 9][i]}deg"><b>${q.value}</b><small>${q.date || '取得'}</small></span></button></li>`).join('')}</ul>
    </section>`;
}

/* ── Contact ──────────────────────────────────────── */
function renderContact() {
  return `<h1 class="page-title"><span lang="en">TICKET</span>連絡先</h1>
    <p class="lead">選考や制作についてのご連絡は、メールでお気軽にどうぞ。</p>
    <div class="ticket" data-ticket>
      <p class="ticket-route"><span>北岡 英磨</span><b aria-hidden="true">→</b><span>あなたの会社</span></p>
      <p class="ticket-kind">片道乗車券 ／ 選考・制作のご連絡</p>
      <ul class="ticket-links">
        <li><a href="mailto:${contactEmail}"><span>メール</span>${contactEmail}</a></li>
        <li><a href="${githubUrl}" rel="noopener"><span>GitHub</span>AMZ-jpcslr ↗</a></li>
      </ul>
      <p class="ticket-foot"><span>有効 発売日共 無期限</span><span>No. 2112</span></p>
    </div>
    <button type="button" class="gate" data-punch aria-pressed="false"><span class="gate-slot" aria-hidden="true"></span><span class="gate-text">切符を改札にとおす</span></button>`;
}

export function renderRetroPages() {
  return [
    { path: '/', html: layout('home', '出発案内', renderHome(), '昔の駅をモチーフにした、北岡 英磨のポートフォリオの試作です。') },
    { path: '/works/', html: layout('works', '作品', renderWorks(), '8つの作品を発車標の形で紹介します。') },
    ...projectList.map((project, index) => ({
      path: `/works/${project.kind}/`,
      html: layout('works', project.title, renderWork(project, index), project.summary),
    })),
    { path: '/route/', html: layout('route', '歩み', renderRoute(), 'メッセージと、これまでの経歴です。') },
    { path: '/skills/', html: layout('skills', 'スキル', renderSkills(), '得意なこと、ツール使用歴、資格です。') },
    { path: '/contact/', html: layout('contact', '連絡先', renderContact(), '選考や制作についてのご連絡先です。') },
  ];
}
