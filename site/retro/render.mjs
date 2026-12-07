// Prototype: a retro station departure board version of the portfolio.
// It reuses the same project data as the current site and renders one standalone page at /retro/.
import { projectList } from '../notebook/projects.mjs';
import { narratives } from '../data/author-narratives.js';
import { aboutTools } from '../notebook/about.mjs';
import { contactEmail, githubUrl } from '../notebook/contact.mjs';

const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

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

const route = [
  { period: '2021.04', name: '須磨学園高校', note: '授業の外でも個人開発。学校のシステムを電子化しようとして、初めての挫折を味わう。' },
  { period: '2024.04', name: '立命館大学 情報理工学部', note: 'RoboCup SSL のチーム Ri-one に参加。イラストとピッチコンテストにも挑戦。' },
  { period: '2025.09', name: 'UBC 交換留学', note: 'カナダで社会学と経営学を学ぶ。現地のビジネスプランコンテストで力不足を痛感。' },
  { period: '現在', name: 'MxD研究室 / 就職活動中', note: '技術で人の困りごとを解決する、という軸をどの仕事で実現するかを探している。', current: true },
  { period: '2112', name: 'ドラえもんをつくる', note: '世界中の「のび太」に寄り添い、挑戦を支えられる存在を技術で実現する。', terminal: true },
];

const qualifications = [
  ['TOEIC L&amp;R', '905', '点'],
  ['TOEFL iBT', '72', '点'],
  ['英検', '準1', '級'],
  ['日商簿記', '3', '級'],
];

// Split-flap cells: each character sits on its own flap. Japanese strings use one wide flap (幕).
const flapChars = (text, cls = '') => `<span class="flaps ${cls}" data-flap="${esc(text)}" aria-hidden="true">${[...text].map(ch => `<span class="flap"><i>${ch === ' ' ? '&nbsp;' : esc(ch)}</i></span>`).join('')}</span>`;
const flapStrip = (text, pool, cls = '') => `<span class="strip ${cls}" data-strip="${esc(text)}" data-pool="${esc(pool.join('|'))}" aria-hidden="true"><span class="strip-face">${esc(text)}</span></span>`;
const digits = text => `<span class="sr-only">${esc(text)}</span>${flapChars(text, 'flaps--digits')}`;

const destinations = Object.values(boardRows).map(row => row.dest);

function renderRow(project, index) {
  const row = boardRows[project.kind];
  const copy = narratives[project.kind];
  const no = String(index + 1).padStart(2, '0');
  const links = [
    project.live ? `<a href="${project.live}" rel="noopener">公開版を開く <span aria-hidden="true">↗</span></a>` : '',
    `<a href="${project.repository}" rel="noopener">GitHub <span aria-hidden="true">↗</span></a>`,
  ].join('');
  return `<li class="dep" data-type="${row.type}">
    <details>
      <summary>
        <span class="dep-no">${digits(no)}</span>
        <span class="dep-type dep-type--${row.type}">${row.typeLabel}</span>
        <span class="dep-title"><span class="sr-only">${esc(project.title)}：</span>${flapStrip(project.title, projectList.map(p => p.title))}</span>
        <span class="dep-dest"><span class="sr-only">${esc(row.dest)}</span>${flapStrip(row.dest, destinations)}</span>
        <span class="dep-state dep-state--${row.state === '運行中' ? 'run' : 'trial'}">${row.state}</span>
        <span class="dep-open" aria-hidden="true"></span>
      </summary>
      <div class="dep-detail">
        <figure class="dep-figure"><img data-src="${project.image}" alt="${esc(project.alt)}" width="640" height="400" decoding="async"><figcaption>${esc(project.caption)}</figcaption></figure>
        <div class="dep-copy">
          <p class="dep-summary">${esc(copy.summary)}</p>
          <ol class="dep-stops" aria-label="使い方の流れ">${copy.flow.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
          <dl class="dep-notes">
            <div><dt>きっかけ</dt><dd>${esc(copy.trigger)}</dd></div>
            <div><dt>担当</dt><dd>${esc(copy.collaboration)}</dd></div>
            <div><dt>工夫</dt><dd>${esc(copy.engineering)}</dd></div>
            <div><dt>結果</dt><dd>${esc(copy.impact)}</dd></div>
            <div><dt>課題</dt><dd>${esc(copy.limits)}</dd></div>
          </dl>
          <p class="dep-tags">${project.tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</p>
          <p class="dep-links">${links}</p>
        </div>
      </div>
    </details>
  </li>`;
}

function renderRoute() {
  return route.map(stop => `<li class="stop${stop.current ? ' stop--current' : ''}${stop.terminal ? ' stop--terminal' : ''}">
      <span class="stop-period">${stop.period}</span>
      <span class="stop-dot" aria-hidden="true"></span>
      <div class="stop-body"><h3>${stop.name}${stop.current ? '<small>現在地</small>' : ''}${stop.terminal ? '<small>終点</small>' : ''}</h3><p>${stop.note}</p></div>
    </li>`).join('');
}

function renderTools() {
  return aboutTools.map(tool => {
    const [, number, unit] = tool.duration.match(/^(\d+)(.*)$/);
    return `<li><span class="tool-name">${tool.name}</span><span class="tool-count">${digits(number.padStart(2, '0'))}<span class="tool-unit">${unit}</span></span><span class="tool-use">${tool.use}</span></li>`;
  }).join('');
}

export function renderRetro() {
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#16181a">
  <meta name="robots" content="noindex">
  <title>北岡 英磨 発 ／ 出発案内（試作）</title>
  <meta name="description" content="反転フラップ式の発車標をモチーフにした、北岡 英磨のポートフォリオの試作版です。">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/retro/retro.css">
  <script src="/retro/retro.js" defer></script>
</head>
<body>
  <a class="skip" href="#main">本文へ移動</a>
  <header class="sign">
    <a class="sign-home" href="#top"><span class="sign-jp">きたおか</span><span class="sign-en" lang="en">KITAOKA</span></a>
    <nav class="sign-nav" aria-label="ページ内">
      <a href="#works">作品</a><a href="#route">経歴</a><a href="#skills">スキル</a><a href="#ticket">連絡先</a>
    </nav>
  </header>

  <main id="main">
    <section id="top" class="hero" aria-labelledby="hero-title">
      <div class="board board--hero">
        <div class="board-head"><span>出発案内</span><span lang="en">DEPARTURES</span><span class="board-clock" data-clock aria-label="現在時刻">${flapChars('00:00', 'flaps--digits flaps--clock')}</span></div>
        <h1 id="hero-title" class="hero-name"><span class="sr-only">北岡 英磨 / YOMA KITAOKA</span>${flapChars('YOMA', 'flaps--hero')}${flapChars('KITAOKA', 'flaps--hero')}</h1>
        <p class="hero-line"><span class="hero-label">所属</span>立命館大学 情報理工学部</p>
        <p class="hero-line"><span class="hero-label">行先</span>社会や身近な困りごとを、技術で減らす</p>
        <div class="ticker" aria-hidden="true"><span>「社会の役に立ってから死ぬ」 ◆ 2112年にドラえもんをつくる ◆ 8本の作品が出発をお待ちしています ◆&nbsp;</span><span>「社会の役に立ってから死ぬ」 ◆ 2112年にドラえもんをつくる ◆ 8本の作品が出発をお待ちしています ◆&nbsp;</span></div>
      </div>
      <a class="hero-next" href="#works">出発案内を見る <span aria-hidden="true">↓</span></a>
    </section>

    <section class="notice" aria-labelledby="notice-title">
      <h2 id="notice-title" class="notice-title"><span>お知らせ</span>一緒につくりたいこと</h2>
      <p>「社会の役に立ってから死ぬ」。これは、私が大切にしている人生の抱負です。自分がつくったもので誰かの困りごとを減らす。その小さな貢献を、積み重ねていきたいです。</p>
      <p>私の夢は、2112年にドラえもんをつくることです。困ったときや、一人ではうまくいかないときに、その人に寄り添い、挑戦を支えられる存在を技術で実現したいと考えています。</p>
      <p>つくることだけでなく、誰のどんな課題を解決するのか、何を優先してつくるのかを考えることにも面白さを感じています。利用者の声と実際の使われ方を確かめながら、使われ続けるプロダクトに育てていきたいです。</p>
      <p class="notice-sign">北岡 英磨</p>
    </section>

    <section id="works" class="board board--works" aria-labelledby="works-title">
      <div class="board-head"><h2 id="works-title">作品 出発案内</h2><span lang="en">WORKS</span></div>
      <div class="filter" role="group" aria-label="種別で絞り込む">
        <button type="button" aria-pressed="true" data-filter="all">すべて</button>
        <button type="button" aria-pressed="false" data-filter="app">アプリ</button>
        <button type="button" aria-pressed="false" data-filter="bot">Bot</button>
        <button type="button" aria-pressed="false" data-filter="tool">ツール</button>
        <button type="button" aria-pressed="false" data-filter="lab">研究</button>
      </div>
      <div class="dep-head" aria-hidden="true"><span>番線</span><span>種別</span><span>作品</span><span>行先</span><span>状態</span></div>
      <ol class="deps">${projectList.map(renderRow).join('')}</ol>
      <p class="board-foot">行をタップすると、きっかけ・担当・工夫・結果が開きます。</p>
    </section>

    <section id="route" class="route" aria-labelledby="route-title">
      <h2 id="route-title" class="paper-title"><span lang="en">ROUTE</span>これまでの停車駅</h2>
      <ol class="stops">${renderRoute()}</ol>
    </section>

    <section id="skills" class="skills" aria-labelledby="skills-title">
      <h2 id="skills-title" class="paper-title"><span lang="en">MILEAGE</span>乗車記録</h2>
      <div class="skills-grid">
        <div class="board board--small">
          <div class="board-head"><h3>ツール使用歴</h3></div>
          <ul class="tools">${renderTools()}</ul>
        </div>
        <div class="board board--small">
          <div class="board-head"><h3>資格</h3></div>
          <ul class="quals">${qualifications.map(([name, value, unit]) => `<li><span>${name}</span><span class="qual-value">${digits(value)}<small>${unit}</small></span></li>`).join('')}</ul>
        </div>
      </div>
      <ul class="skill-lines">
        <li><b>Webアプリと画面設計</b><span>TypeScript / Next.js / JavaScript</span></li>
        <li><b>音声とリアルタイム通知</b><span>VOICEVOX / Discord / WebSocket</span></li>
        <li><b>AIの行動判断と検証</b><span>Python / シミュレーション</span></li>
      </ul>
    </section>

    <section id="ticket" class="ticket-wrap" aria-labelledby="ticket-title">
      <h2 id="ticket-title" class="paper-title"><span lang="en">TICKET</span>連絡先</h2>
      <div class="ticket" data-ticket>
        <p class="ticket-route"><span>北岡 英磨</span><b aria-hidden="true">→</b><span>あなたの会社</span></p>
        <p class="ticket-kind">片道乗車券 ／ 選考・制作のご連絡</p>
        <ul class="ticket-links">
          <li><a href="mailto:${contactEmail}"><span>メール</span>${contactEmail}</a></li>
          <li><a href="${githubUrl}" rel="noopener"><span>GitHub</span>AMZ-jpcslr ↗</a></li>
        </ul>
        <p class="ticket-foot"><span>有効 発売日共 無期限</span><span>No. 2112</span></p>
        <button type="button" class="ticket-punch" data-punch aria-pressed="false">改札にとおす</button>
      </div>
    </section>
  </main>

  <footer class="foot">
    <p>これは新しいデザインの試作です。<a href="/">現在のポートフォリオへ</a></p>
  </footer>
</body>
</html>
`;
}
