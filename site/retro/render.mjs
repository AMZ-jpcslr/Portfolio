// "YOMA-OS": the retro computer version of the portfolio, served at /retro/.
// Every section is an app window on one desktop. Content is plain HTML (readable without JS);
// retro.js turns it into draggable windows. Motion only happens after a click or hover.
import { projectList, specRows } from '../notebook/projects.mjs';
import { narratives } from '../data/author-narratives.js';
import { insights } from '../data/case-insights.js';
import { aboutTools } from '../notebook/about.mjs';
import { contactEmail, githubUrl } from '../notebook/contact.mjs';
import { research, strengths } from '../data/research.js';

const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

const base = '/retro';

const kinds = {
  ssd: { type: 'app', label: 'アプリ', color: '#c8e86a', state: '公開中' },
  mania: { type: 'app', label: 'アプリ', color: '#f2c14e', state: '運用中' },
  career: { type: 'app', label: 'アプリ', color: '#f29a7d', state: '運用中' },
  stream: { type: 'tool', label: 'ツール', color: '#9ed0c4', state: '運用中' },
  voice: { type: 'bot', label: 'Bot', color: '#a9c4f0', state: '運用中' },
  weather: { type: 'bot', label: 'Bot', color: '#c5e3a1', state: '運用中' },
  moral: { type: 'lab', label: '研究', color: '#d7b7ea', state: '試作中' },
  proxy: { type: 'tool', label: 'ツール', color: '#e8e3d0', state: '運用中' },
  soccer: { type: 'lab', label: '研究', color: '#8fd18a', state: '試作中' },
};

const message = [
  '「社会の役に立ってから死ぬ」。これは、私が大切にしている人生の抱負です。自分がつくったもので誰かの困りごとを減らす。その小さな貢献を、積み重ねていきたいです。',
  '私の夢は、2112年にドラえもんをつくることです。世界中の「のび太」を助けたい。困ったときや、一人ではうまくいかないときに、その人に寄り添い、挑戦を支えられる存在を技術で実現したいと考えています。',
  '私は、つくることだけでなく、誰のどんな課題を解決するのか、何を優先してつくるのかを考えることにも面白さを感じています。利用者の声と実際の使われ方を確かめ、異なる専門性を持つ方々と協力しながら、使われ続けるプロダクトに育てていきたいです。',
];

const chapters = [
  { key: 'school', period: '2021.04 — 2024.03', title: '個人開発に没頭した高校時代', alt: 'パソコンの前で頭をかく制服姿のイラスト', text: ['須磨学園高等学校では、授業の外でも個人開発を続けていました。学校のシステムを電子化しようとしたものの、うまくいきませんでした。自分でつくったもので何かを変えようとして、人生で初めて挫折を味わった時期です。'] },
  { key: 'university', period: '2024.04 入学', title: '大学で広がった興味', alt: 'スケッチブックを抱え、手のひらにサッカーロボットを載せたイラスト', text: ['立命館大学の情報理工学部に入学し、ロボットサッカーの団体でRoboCupのSmall Size League（SSL）に取り組みました。個人開発を続けながら、新しい趣味としてイラストも描き始めました。いろいろなピッチコンテストにも足を運びました。'] },
  { key: 'ubc', period: '2025.09 — 2026.04', title: 'カナダで学び、挑戦した日々', alt: 'マフラーを巻き、開いた本から顔を上げるイラスト', text: ['カナダのブリティッシュコロンビア大学（UBC）では、社会学と経営学を学びました。着いて2日目の夜、ホームシックで泣いたのも今ではいい思い出です。', '情報理工学とは違う学問に触れるのは新鮮で、楽しい経験でした。現地のビジネスプランコンテストにも挑戦しましたが、結果は振るわず、力不足を痛感しました。'] },
  { key: 'present', period: '現在', title: '就職活動中のいま', alt: 'スーツを着て、手帳を読むイラスト', text: ['大学ではMxD研究室に所属し、AIを使った異常検知を研究しています。技術で人の困りごとを解決するという軸を、どのような仕事で実現するかを、就職活動を通じて具体的にしているところです。'] },
];

// 得意分野 are shared with the steampunk About page (site/data/research.js).
const skills = strengths;

const qualifications = [
  ['TOEIC Listening &amp; Reading 公開テスト', '905点', '2026年10月25日受験'],
  ['TOEFL iBT', '72点', '2025年7月受験'],
  ['実用英語技能検定', '準1級', ''],
  ['日商簿記検定', '3級', ''],
];

/* ── pieces ───────────────────────────────────────── */
const icons = {
  text: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 1h9l3 3v11H2z" fill="#fff" stroke="#000"/><path d="M11 1v3h3" fill="#ddd" stroke="#000"/><path d="M4 6h8M4 8h8M4 10h6M4 12h7" stroke="#000"/></svg>',
  folder: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 3h5l1 1h8v10H1z" fill="#f2c14e" stroke="#000"/><path d="M1 6h14" stroke="#b8862a"/></svg>',
  disk: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 1h13l1 1v13H1z" fill="#3b4aa0" stroke="#000"/><path d="M4 1h8v5H4z" fill="#ddd"/><path d="M9 2h2v3H9z" fill="#3b4aa0"/><path d="M3 9h10v6H3z" fill="#fff"/><path d="M5 11h6M5 13h4" stroke="#999"/></svg>',
  gear: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 2h12v12H2z" fill="#c9c3b4" stroke="#000"/><path d="M4 4h8v5H4z" fill="#2f6f73" stroke="#000"/><path d="M5 11h2v1H5zM9 11h2v1H9z"/><path d="M5 7l2-2 2 2 2-1" fill="none" stroke="#9fe0a8"/></svg>',
  mail: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 3h14v10H1z" fill="#fff" stroke="#000"/><path d="M1 3l7 6 7-6" fill="none" stroke="#000"/><path d="M11 10h3v2h-3z" fill="#c8432f"/></svg>',
  lab: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M6 1h4v1H9v4l4 7v2H3v-2l4-7V2H6z" fill="#fff" stroke="#000"/><path d="M5 10h6l2 3v1H3v-1z" fill="#b48ad8"/><path d="M7 11h1v1H7zM9 12h1v1H9z" fill="#fff"/></svg>',
  trash: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M3 4h10l-1 11H4z" fill="#d8d8d8" stroke="#000"/><path d="M2 3h12v1H2zM6 1h4v2H6z" fill="#999" stroke="#000"/><path d="M6 6v7M8 6v7M10 6v7" stroke="#777"/><path d="M5 2h3v3H5z" fill="#fff" stroke="#000"/></svg>',
};

function win(id, title, body, { cls = '', icon = 'text', closed = true } = {}) {
  return `<section class="win ${cls}" id="${id}" data-win data-title="${esc(title)}" data-icon="${icon}" aria-labelledby="${id}-title"${closed ? ' data-closed' : ''}>
    <header class="titlebar"><button type="button" class="tb-btn tb-close" data-close aria-label="${esc(title)}を閉じる"></button><h2 id="${id}-title" class="tb-title"><span>${esc(title)}</span></h2><button type="button" class="tb-btn tb-min" data-min aria-label="${esc(title)}をしまう"></button></header>
    <div class="win-body">${body}</div>
  </section>`;
}

function tabs(id, items) {
  return `<div class="tabs" role="tablist" aria-label="項目">${items.map(([key, label], i) => `<button type="button" role="tab" id="${id}-tab-${key}" aria-controls="${id}-${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${label}</button>`).join('')}</div>
    ${items.map(([key, label, html], i) => `<div class="tab-panel" role="tabpanel" id="${id}-${key}" aria-labelledby="${id}-tab-${key}"${i ? ' data-off' : ''}>${html}</div>`).join('')}`;
}

/* 開発で大事にしていること: wording approved by the author on 2026-12-08. Evidence comes from narratives / research data. */
const principles = [
  ['使う人の場面から考える', '誰のどんな場面で役立つのかを、自分の感覚ではなく利用者の話から確かめます。', 'まにあう。20人近くに使ってもらう中で「経路検索アプリで足りる」という声を聞き、つくる前提から見直しました。'],
  ['良い数字が出ても、実際に通用するかを疑う', '一つの指標だけで判断せず、条件を変えて確かめます。', '異常検知AIの研究（PCRC）。ROC-AUCは0.997と高いままでも、別の負荷の正常データの約86％を異常と判定していました。学習条件を見直し、誤検知を約1％まで下げました。'],
  ['つくったら、動かし続ける', '失敗や「分からない」状態も想定して、使われ続ける仕組みにします。', 'Shindo Botでは、情報を取得できないときに「警報なし」と表示しないようにしています。Inspection Proxyは家族の会社で運用し、検出結果をログで確かめられるようにしました。'],
  ['AIを使っても、スピードと質を両立させる', 'AIはあくまで道具の一つとして使い、速くつくれる分、コードレビューや動作の検証はこれまで以上に丁寧に行います。', 'Help Me SSD。最初の公開から1週間で18回のリリースを重ねながら、外部レビューで見つかったデータの消失につながる不具合も、すぐに直して出し直しました。'],
];

/* ── one line per work for the readme: a figure and an outcome ──
   Figures and phrases are shortened from narratives[kind].audience / impact; nothing new is claimed. */
const highlights = [
  ['ssd', '100超', '累計DL', '公開から1週間で、累計ダウンロードが100を超えた'],
  ['voice', '約1年半', '運用期間', '約10人のサーバーで使われ続けている'],
  ['mania', '20人近く', '利用者数', '20人近くに使ってもらっている'],
  ['soccer', 'Ri-one', '導入', 'チームの導入用プロトタイプとして活用'],
  ['proxy', '実運用', '社内', '母と営む小規模な会社で使っている'],
  ['stream', '依頼', '制作', '配信者の依頼で制作し、使ってもらった'],
  ['career', '友人', '利用', '「予定を管理しやすい」と感想をもらった'],
  ['weather', '運用中', '通知', '友人のDiscordサーバーで速報を届けている'],
  ['moral', '研究', '検証中', '行動前の判断の流れをDry Runで検証している'],
];

/* ── windows ──────────────────────────────────────── */
function profileWindow() {
  const commands = {
    motto: ['type motto.txt', message[0]],
    dream: ['type dream.txt', message[1]],
    work: ['type style.txt', message[2]],
    bio: ['type bio.txt', '2005年生まれ、兵庫県出身です。小学3年生のとき、初めてプログラミングに触れました。昔から人助けが好きで、誰かの力になれるとうれしくなります。今は、技術を使って人の困りごとを解決する仕事に就くため、就職活動に取り組んでいます。'],
  };
  const labels = { motto: '抱負', dream: '夢', work: '考え方', bio: '生い立ち' };
  return win('profile', '自己紹介.TXT', `<div class="term">
      <button type="button" class="portrait" data-portrait aria-label="イラストに手を振ってもらう" aria-pressed="false">
        <img class="p-front" src="/assets/workshop/front.webp" alt="北岡英磨のイラスト" width="689" height="887">
        <img class="p-wave" src="/assets/workshop/wave.webp" alt="" width="689" height="887">
      </button>
      <div class="term-screen" data-term aria-live="polite">
        <p><b>A:\&gt;</b> whoami</p>
        <p class="term-name">北岡 英磨 <span lang="en">Yoma Kitaoka</span></p>
        <p>立命館大学 情報理工学部 ／ MxD研究室</p>
        <p>社会や身近な困りごとに取り組む、個人開発と研究をしています。</p>
        <p><b>A:\&gt;</b> <span class="caret" aria-hidden="true"></span></p>
      </div>
    </div>
    <div class="term-keys" role="group" aria-label="コマンドを実行">${Object.entries(commands).map(([key, [cmd, text]]) => `<button type="button" class="btn" data-cmd="${esc(cmd)}" data-out="${esc(text)}">${labels[key]}<small>${cmd}</small></button>`).join('')}</div>
    <noscript>${Object.values(commands).map(([, text]) => `<p>${text}</p>`).join('')}</noscript>`, { cls: 'win--profile' });
}

function worksWindow() {
  const group = label => `<li class="files-group" data-group>${label}</li>`;
  const items = projectList.map((project, i) => {
    const k = kinds[project.kind];
    const head = i === 0 ? group('主要な作品') : (!project.featured && projectList[i - 1].featured ? group('その他の作品') : '');
    return `${head}<li data-type="${k.type}"><a class="file" href="#work-${project.kind}" data-open="work-${project.kind}" style="--c:${k.color}">
        <span class="file-thumb" aria-hidden="true"><img src="${project.image}" alt="" width="120" height="75" loading="lazy" decoding="async"></span>
        <span class="file-text"><span class="file-name">${esc(project.title)}</span><span class="file-desc">${esc(project.summary)}</span></span>
        <span class="file-meta"><span>${k.label}</span><span>${project.tags.join(' / ')}</span><span>${k.state}</span></span>
      </a></li>`;
  }).join('');
  return win('works', '作品', `<div class="toolbar">
      <div class="seg" role="group" aria-label="種別で絞り込む">
        <button type="button" class="btn" data-filter="all" aria-pressed="true">すべて</button><button type="button" class="btn" data-filter="app" aria-pressed="false">アプリ</button><button type="button" class="btn" data-filter="bot" aria-pressed="false">Bot</button><button type="button" class="btn" data-filter="tool" aria-pressed="false">ツール</button><button type="button" class="btn" data-filter="lab" aria-pressed="false">研究</button>
      </div>
      <div class="seg" role="group" aria-label="表示">
        <button type="button" class="btn" data-view="icons" aria-pressed="true">アイコン</button><button type="button" class="btn" data-view="list" aria-pressed="false">一覧</button>
      </div>
    </div>
    <div class="list-head" aria-hidden="true"><span>名前</span><span>種別</span><span>技術</span><span>状態</span></div>
    <ul class="files" data-files>${items}</ul>
    <p class="win-status" data-count>9 項目 ・ アイコンを押すと開きます</p>`, { cls: 'win--works', icon: 'folder' });
}

function workWindow(project) {
  const copy = narratives[project.kind];
  const insight = insights[project.kind];
  const k = kinds[project.kind];
  const recorded = !['voice', 'weather'].includes(project.kind);
  const media = recorded ? 'recordings' : 'interaction-demos';
  const links = [
    project.live ? `<a class="btn btn--primary" href="${project.live}" rel="noopener">${project.liveLabel || '公開版を開く'} ↗</a>` : '',
    `<a class="btn" href="${project.repository}" rel="noopener">GitHub ↗</a>`,
  ].join('');
  const overview = `<div class="overview">
      <figure class="viewer"><button type="button" class="viewer-frame" data-zoom aria-pressed="false" aria-label="画像を拡大する"><img src="${project.image}" alt="${esc(project.alt)}" width="800" height="500" loading="lazy" decoding="async"></button><figcaption>${esc(project.caption)}</figcaption></figure>
      <div class="ov-text">
        <p class="ov-meta"><span class="chip" style="--c:${k.color}">${k.label}</span><span>${k.state}</span>${project.mediaType ? `<span>${esc(project.mediaType)}</span>` : ''}</p>
        <dl class="ov-spec">${specRows(project).map(([key, v]) => `<div><dt>${key}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <p class="ov-summary">${esc(copy.summary)}</p>
        <ol class="flow" aria-label="使い方の流れ">${copy.flow.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
        <p class="ov-tags">${project.tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</p>
        <p class="ov-links">${links}</p>
      </div>
    </div>`;
  const prose = (heading, text) => `<div class="prose"><h3>${heading}</h3><p>${esc(text)}</p></div>`;
  const video = `<div class="prose"><p>${esc(project.clipCaption)}</p>
      <video controls playsinline preload="none" poster="/${media}/media/${project.kind}.jpg" aria-label="${esc(project.title)}の${recorded ? '操作記録' : '再現デモ'}"><source src="/${media}/media/${project.kind}.mp4" type="video/mp4"></video>
      <p class="note">${recorded ? '実際のアプリを操作して録画したものです。' : 'Discord上の操作を再現した動画です。ユーザー名や会話は架空です。'}</p></div>`;
  return win(`work-${project.kind}`, `${project.title}.APP`, tabs(`w-${project.kind}`, [
    ['ov', '概要', overview],
    ['why', 'きっかけ', prose('なぜつくったか', copy.trigger) + prose('目指したこと', copy.purpose)],
    ['role', '担当', prose('自分の担当', copy.collaboration) + prose('使っている人', copy.audience)],
    ['craft', '工夫', prose('設計で工夫したこと', copy.engineering) + (insight.decision ? prose(`判断：${insight.decision.choice}`, insight.decision.reason) : '')],
    ['result', '結果', prose('使ってもらった結果', copy.impact) + prose(insight.reflectionTitle || '分かったこと', insight.reflection)],
    ['limit', '課題', prose('まだできていないこと', copy.limits) + (copy.outlook ? prose('これから', copy.outlook) : '')],
    ...(project.noVideo ? [] : [['film', '動画', video]]),
  ]), { cls: 'win--work', icon: 'text' });
}

function routeWindow() {
  const pages = [
    `<h3>人生セットアップへようこそ</h3>${message.map(p => `<p>${p}</p>`).join('')}<p class="sign">北岡 英磨</p>`,
    ...chapters.map(ch => `<div class="chapter"><img src="/assets/workshop/${ch.key}.webp" alt="${ch.alt}" width="320" height="320" loading="lazy" decoding="async"><div><p class="period">${ch.period}</p><h3>${ch.title}</h3>${ch.text.map(p => `<p>${p}</p>`).join('')}</div></div>`),
    `<h3>インストール先：2112年</h3><p>最後のステップは、まだ終わっていません。世界中の「のび太」に寄り添い、挑戦を支えられる存在を、技術で実現すること。2112年にドラえもんをつくるのが、このセットアップのゴールです。</p>
     <div class="install"><div class="install-bar" data-install style="--p:4%"><span></span></div><p class="note">進捗 4％ ・ 残り約86年</p></div>`,
  ];
  const steps = ['ようこそ', '高校', '大学', 'UBC', '現在', '2112年'];
  return win('route', '歩み ─ セットアップ', `<div class="wizard" data-wizard>
      <ol class="wz-steps" aria-label="ステップ">${steps.map((s, i) => `<li${i === 0 ? ' aria-current="step"' : ''}><button type="button" data-step="${i}">${s}</button></li>`).join('')}</ol>
      <div class="wz-main">
        ${pages.map((p, i) => `<div class="wz-page" data-page="${i}"${i ? ' data-off' : ''}>${p}</div>`).join('')}
        <div class="wz-nav"><span class="wz-count" data-count>1 / ${pages.length}</span><button type="button" class="btn" data-prev disabled>&lt; 戻る</button><button type="button" class="btn btn--primary" data-next>次へ &gt;</button></div>
      </div>
    </div>`, { cls: 'win--route', icon: 'disk' });
}

function researchWindow() {
  const r = research;
  const [crossload, early] = r.figures;
  const chart = f => `<figure class="viewer viewer--chart"><button type="button" class="viewer-frame" data-zoom aria-pressed="false" aria-label="グラフを拡大する"><img src="${f.src}" alt="${esc(f.alt)}" width="${f.width}" height="${f.height}" loading="lazy" decoding="async"></button><figcaption>${esc(f.caption)}</figcaption></figure>`;
  const overview = `<div class="overview">
      ${chart(early)}
      <div class="ov-text">
        <p class="ov-meta"><span class="chip" style="--c:#d7b7ea">研究</span><span>${r.lab}</span><span>進行中</span></p>
        <dl class="ov-spec"><div><dt>期間</dt><dd>${r.period}</dd></div><div><dt>所属</dt><dd>${r.lab}</dd></div><div><dt>人数</dt><dd>${r.team}</dd></div><div><dt>担当</dt><dd>${r.role}</dd></div><div><dt>指導</dt><dd>${r.advisors}</dd></div></dl>
        <p class="ov-summary">${esc(r.lead)}</p>
        <p>${esc(r.summary)}</p>
        <p class="ov-tags">${r.tags.map(t => `<span>${esc(t)}</span>`).join('')}</p>
      </div>
    </div>`;
  const results = `<ul class="r-results">${r.results.map(x => `<li><span class="r-fig"><b>${esc(x.fig)}</b><small>${esc(x.unit)}</small></span><p>${esc(x.line)}</p><p class="note">${esc(x.note)}</p></li>`).join('')}</ul>
    <p class="note">データの出典：${r.sources.map(([name, url]) => `<a href="${url}" rel="noopener">${name}</a>`).join(' ／ ')}</p>`;
  const thinking = `<div class="overview overview--think"><div class="prose"><h3>${esc(r.thinkingTitle)}</h3>${r.thinking.map(p => `<p>${esc(p)}</p>`).join('')}</div>${chart(crossload)}</div>`;
  const device = `<div class="prose"><h3>実機での計測</h3><p>${esc(r.device)}</p></div><div class="prose"><h3>まだできていないこと</h3><p>${esc(r.limits)}</p></div>`;
  return win('research', `研究 ─ ${r.short}.LAB`, tabs('rs', [['ov', '概要', overview], ['res', '結果', results], ['think', '考え方', thinking], ['dev', '実機・課題', device]]), { cls: 'win--work win--research', icon: 'lab' });
}

function skillsWindow() {
  const general = `<ul class="skill-list">${skills.map(s => `<li><h3>${s.title}</h3><p class="mono">${s.tech}</p><p>${s.text}</p><p class="skill-proof">裏づけ：${s.evidence.join(' ／ ')}</p></li>`).join('')}</ul>`;
  const tools = `<ul class="meters" data-meters>${aboutTools.map(t => `<li><span class="m-name"><img src="/notebook/icons/${t.icon}.svg" alt="" width="18" height="18" loading="lazy">${t.name}</span><span class="m-bar"><span style="--w:${(t.months / 60 * 100).toFixed(1)}%"></span></span><span class="m-val">${t.duration}</span><span class="m-use">${t.use}</span></li>`).join('')}</ul><p class="note">バーの長さは5年を最大にしています。</p>`;
  const quals = `<ul class="certs">${qualifications.map(([name, value, date]) => `<li><span class="seal" aria-hidden="true">合格</span><span class="c-name">${name}</span><span class="c-val">${value}</span>${date ? `<span class="c-date">${date}</span>` : ''}</li>`).join('')}</ul>`;
  return win('skills', 'スキル ─ システム情報', tabs('sk', [['gen', '得意分野', general], ['tools', 'ツール使用歴', tools], ['quals', '資格', quals]]), { cls: 'win--skills', icon: 'gear' });
}

function contactWindow() {
  return win('contact', '連絡先 ─ 新規メッセージ', `<form class="mail" data-mail action="mailto:${contactEmail}" method="get">
      <p class="mail-lead">選考や制作についてのご連絡は、メールでお気軽にどうぞ。</p>
      <label class="mail-row"><span>宛先</span><input type="text" value="${contactEmail}" readonly></label>
      <label class="mail-row"><span>件名</span><input type="text" name="subject" value="ポートフォリオを拝見しました"></label>
      <label class="mail-row mail-row--body"><span>本文</span><textarea name="body" rows="5" placeholder="ここに本文を書いて「送信」を押すと、お使いのメールソフトが開きます。"></textarea></label>
      <div class="mail-actions"><button type="submit" class="btn btn--primary">送信（メールソフトを開く）</button><a class="btn" href="${githubUrl}" rel="noopener">GitHub ／ AMZ-jpcslr ↗</a></div>
    </form>`, { cls: 'win--contact', icon: 'mail' });
}

function trashWindow() {
  return win('trash', 'ゴミ箱', `<ul class="files files--trash"><li><button type="button" class="file" data-open="dialog-school"><span class="file-icon">${icons.text}</span><span class="file-name">学校システム電子化.OLD</span></button></li></ul><p class="win-status">1 項目</p>`, { cls: 'win--trash', icon: 'trash' });
}

function dialogWindow() {
  return win('dialog-school', '学校システム電子化.OLD', `<div class="dialog"><span class="dialog-icon" aria-hidden="true">!</span><div><p>高校時代、学校のシステムを電子化しようとして、うまくいかなかったプロジェクトです。人生で初めての挫折でした。</p><p>それでも個人開発は続けています。「つくったもので何かを変える」の原点として、捨てずに残しています。</p><div class="dialog-actions"><button type="button" class="btn" data-open="route" data-goto-step="1">歩みで読む</button><button type="button" class="btn btn--primary" data-close-self>OK</button></div></div></div>`, { cls: 'win--dialog', icon: 'text' });
}

function aboutWindow() {
  return win('about-os', 'このコンピュータについて', `<div class="about-os"><span class="logo logo--big" aria-hidden="true"></span><div>
      <h3>YOMA-OS 2.1</h3>
      <dl><div><dt>持ち主</dt><dd>北岡 英磨</dd></div><div><dt>つくり</dt><dd>素のHTML・CSS・JavaScript（フレームワークなし）</dd></div><div><dt>動き</dt><dd>押したとき・カーソルを合わせたときだけ動きます。端末で視差効果を減らす設定にしていると、動きを止めます。</dd></div><div><dt>動画</dt><dd>Yomiage BotとShindo Botの動画は、Discord上の操作を再現したものです。ほかは実際の操作の記録です。</dd></div></dl>
      <p class="note">見出しのフォント：DotGothic16（SIL Open Font License）</p>
      <p><a href="/">現在のポートフォリオへ</a></p></div></div>`, { cls: 'win--about', icon: 'gear' });
}

/* ── page ─────────────────────────────────────────── */
function desktopIcon(target, label, icon) {
  return `<li><a class="dicon" href="#${target}" data-open="${target}">${icons[icon]}<span>${label}</span></a></li>`;
}

/* ── 最初にお読みください.TXT: a three-minute read for recruiters, opened right after the boot screen ── */
function readmeWindow() {
  const byKind = Object.fromEntries(highlights.map(([kind, fig, unit, line]) => [kind, { fig, unit, line }]));
  const spec = project => `<dl class="q-spec">${specRows(project).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const featured = projectList.filter(p => p.featured).map((p, i) => {
    const h = byKind[p.kind] || {};
    return `<article class="q-work" id="q-${p.kind}">
        <a class="q-thumb" href="#work-${p.kind}" data-open="work-${p.kind}" tabindex="-1" aria-hidden="true"><img src="${p.image}" alt="" width="320" height="200" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"></a>
        <div class="q-work-body">
          <p class="q-cat"><span class="q-no">No.${String(i + 1).padStart(2, '0')}</span>${esc(p.category)}</p>
          <h3>${esc(p.title)}</h3>
          <p class="q-summary">${esc(p.summary)}</p>
          ${spec(p)}
          <p class="q-result"><b class="q-fig">${esc(h.fig || '')}</b><span>${esc(h.line || '')}</span></p>
          <p class="q-think"><em>考え方</em>${esc(insights[p.kind]?.reflectionTitle || '')}</p>
          <p class="q-links"><a class="btn" href="#work-${p.kind}" data-open="work-${p.kind}">詳しく見る</a><a class="btn" href="${p.repository}" rel="noopener">GitHub ↗</a>${p.live ? `<a class="btn" href="${p.live}" rel="noopener">公開アプリ ↗</a>` : ''}</p>
        </div>
      </article>`;
  }).join('');
  const others = projectList.filter(p => !p.featured).map(p => {
    return `<li><a href="#work-${p.kind}" data-open="work-${p.kind}"><span class="q-other-head"><strong>${esc(p.title)}</strong><small>${esc(p.category)}</small></span>
        <span class="q-other-line">${esc(p.summary)}</span>${spec(p)}</a></li>`;
  }).join('');
  // 経歴として一行ずつ。事実は chapters の本文からのみ。
  const career = [
    ['2021年4月', '須磨学園高等学校に入学。授業の外で個人開発を続け、学校のシステムの電子化にも挑戦'],
    ['2024年3月', '須磨学園高等学校を卒業'],
    ['2024年4月', '立命館大学 情報理工学部に入学。ロボットサッカーの団体でRoboCup SSLに取り組む'],
    ['2025年9月', 'カナダのブリティッシュコロンビア大学（UBC）に留学（〜2026年4月）。社会学と経営学を学び、現地のビジネスプランコンテストに挑戦'],
    ['現在', 'MxD研究室に所属し、AIを使った異常検知を研究。就職活動中'],
  ];
  const route = career.map(([when, what]) => `<li><span class="q-period">${when}</span><span>${what}</span></li>`).join('');
  const skillItems = skills.map(sk => `<li><h4>${sk.title}</h4><p class="q-mono">${sk.tech}</p></li>`).join('');
  const quals = qualifications.map(([name, value]) => `<li>${name}<b>${value}</b></li>`).join('');
  const rs = research;
  const researchBlock = `<section id="q-research" aria-labelledby="q-research-title"><h2 class="q-h" id="q-research-title">大学での研究<small>${rs.lab}</small></h2>
            <article class="q-work">
              <a class="q-thumb q-thumb--chart" href="#research" data-open="research" tabindex="-1" aria-hidden="true"><img src="${rs.figures[1].src}" alt="" width="320" height="143" loading="lazy" decoding="async"></a>
              <div class="q-work-body">
                <p class="q-cat"><span class="q-no">LAB</span>${esc(rs.category)}</p>
                <h3>${esc(rs.title)}（${rs.short}）</h3>
                <dl class="q-spec"><div><dt>期間</dt><dd>${rs.period}</dd></div><div><dt>所属</dt><dd>${rs.lab}</dd></div><div><dt>人数</dt><dd>${rs.team}</dd></div><div><dt>担当</dt><dd>${rs.role}</dd></div><div><dt>指導</dt><dd>${rs.advisors}</dd></div></dl>
                ${rs.results.map(x => `<p class="q-result"><b class="q-fig">${esc(x.fig)}</b><span>${esc(x.line)}</span></p>`).join('')}
                <p class="q-summary">${esc(rs.lead)}</p>
                <p class="q-think"><em>考え方</em>${esc(rs.thinkingTitle)}</p>
                <p class="q-links"><a class="btn" href="#research" data-open="research">詳しく見る</a></p>
              </div>
            </article></section>`;
  return win('readme', '最初にお読みください.TXT', `<div class="q-body">
          <header class="q-hero">
            <img class="q-portrait" src="/assets/workshop/front.webp" alt="" width="120" height="150" decoding="async">
            <div>
              <p class="q-kicker">採用ご担当者様向け ・ 3分で読めるまとめ ・ 操作は不要です</p>
              <h2 class="q-name">北岡 英磨 <span lang="en">Yoma Kitaoka</span></h2>
              <p class="q-aff">立命館大学 情報理工学部 ／ MxD研究室</p>
              <p class="q-lead">社会や身近な困りごとに取り組む、個人開発と研究をしています。</p>
              <p class="q-actions"><a class="btn btn--primary" href="mailto:${contactEmail}">メールで連絡する</a><a class="btn" href="${githubUrl}" rel="noopener">GitHub ↗</a></p>
            </div>
          </header>
          <section class="q-motto" aria-labelledby="q-motto-title"><h2 id="q-motto-title">開発で大事にしていること</h2><ol class="q-principles">${principles.map(([t, d, proof]) => `<li><h3>${t}</h3><p>${d}</p>${proof ? `<p class="q-proof"><em>根拠</em>${proof}</p>` : ''}</li>`).join('')}</ol></section>
          <section id="q-works" aria-labelledby="q-works-title"><h2 class="q-h" id="q-works-title">主要な作品<small>まず見てほしい5作品</small></h2>${featured}</section>
          ${researchBlock}
          <section id="q-others" aria-labelledby="q-others-title"><h2 class="q-h" id="q-others-title">その他の作品</h2><ul class="q-others">${others}</ul></section>
          <div class="q-cols">
            <section id="q-route" aria-labelledby="q-route-title"><h2 class="q-h" id="q-route-title">経歴</h2><ol class="q-route">${route}</ol></section>
            <section id="q-skills" aria-labelledby="q-skills-title"><h2 class="q-h" id="q-skills-title">得意分野と資格</h2><ul class="q-skills">${skillItems}</ul><ul class="q-quals">${quals}</ul></section>
          </div>
          <section id="q-contact" class="q-contact" aria-labelledby="q-contact-title"><h2 class="q-h" id="q-contact-title">連絡先</h2>
            <p>選考や制作についてのご連絡は、メールでお気軽にどうぞ。</p>
            <p class="q-actions"><a class="btn btn--primary" href="mailto:${contactEmail}">${contactEmail}</a><a class="btn" href="${githubUrl}" rel="noopener">GitHub ／ AMZ-jpcslr ↗</a></p>
          </section>
          <section class="q-next" aria-labelledby="q-next-title"><h2 id="q-next-title">このあとは自由に触れます</h2>
            <p>このウィンドウを閉じると、架空のパソコン「YOMA-OS」のデスクトップになります。作品や歩みを、ウィンドウを開いて見ていけます。この文書はデスクトップの「最初にお読みください.TXT」からいつでも開き直せます。</p>
            <p class="q-actions"><button type="button" class="btn btn--primary" data-close-self>閉じて自由に触る</button><button type="button" class="btn" data-close-self data-tour>使い方を見ながら触る</button></p>
          </section></div>`, { cls: 'win--readme', icon: 'text' });
}

// The old quick-read URL now points at the window inside YOMA-OS.
function quickRedirect() {
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <title>最初にお読みください.TXT ｜ YOMA-OS</title>
  <meta http-equiv="refresh" content="0; url=/retro/#readme">
  <link rel="canonical" href="/retro/#readme">
  <script>location.replace('/retro/#readme')</script>
</head>
<body><p><a href="/retro/#readme">YOMA-OS の「最初にお読みください.TXT」へ移動します</a></p></body>
</html>
`;
}

// Link previews (SNS / chat). Search engines still skip the page (robots noindex).
function socialMeta(origin) {
  const title = 'YOMA-OS ｜ 北岡 英磨のポートフォリオ（試作）';
  const description = '架空のレトロなパソコンをモチーフにした、北岡 英磨のポートフォリオの試作です。作品や研究を、ウィンドウを開いて見ていけます。';
  const image = `${origin}${base}/og-image.png?v=20261208`;
  const alt = 'Welcome to Yoma\'s Portfolio と表示された、レトロなパソコンの起動画面';
  const og = { title, description, type: 'website', site_name: 'AMZ-jpcslr', locale: 'ja_JP', url: `${origin}${base}/`, image, 'image:type': 'image/png', 'image:width': '1200', 'image:height': '630', 'image:alt': alt };
  const tw = { card: 'summary_large_image', title, description, image, 'image:alt': alt };
  return [
    ...Object.entries(og).map(([k, v]) => `<meta property="og:${k}" content="${esc(v)}">`),
    ...Object.entries(tw).map(([k, v]) => `<meta name="twitter:${k}" content="${esc(v)}">`),
  ].join('\n  ');
}

export function renderRetroPages(origin = 'https://portfolio-amz-jpcslr.vercel.app') {
  const windows = [readmeWindow(), profileWindow(), worksWindow(), ...projectList.map(workWindow), researchWindow(), routeWindow(), skillsWindow(), contactWindow(), trashWindow(), dialogWindow(), aboutWindow()].join('\n');
  const html = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#2a211b">
  <meta name="robots" content="noindex">
  <title>YOMA-OS ｜ 北岡 英磨のポートフォリオ（試作）</title>
  <meta name="description" content="架空のレトロなパソコンをモチーフにした、北岡 英磨のポートフォリオの試作です。">
  ${socialMeta(origin)}
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${base}/dotgothic16-subset.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}/retro.css">
  <link rel="stylesheet" href="${base}/quick.css">
  <script>document.documentElement.classList.add('js');try{var z=localStorage.getItem('yoma-zoom');if(z==='s'||z==='l')document.documentElement.dataset.zoom=z}catch(e){}</script>
  <script src="${base}/retro.js" defer></script>
</head>
<body>
  <a class="skip" href="#readme">本文へ移動</a>
  <h1 class="sr-only">北岡 英磨のポートフォリオ（YOMA-OS）</h1>
  <main class="room">
    <div class="crt" data-crt>
      <div class="screen-shell"><div class="screen" data-screen>
        <header class="menubar">
          <div class="menu"><button type="button" class="menu-btn" aria-haspopup="true" aria-label="システムメニュー"><span class="logo" aria-hidden="true"></span></button>
            <ul class="menu-list"><li><a href="#about-os" data-open="about-os">このコンピュータについて</a></li><li><a href="#readme" data-open="readme">最初にお読みください.TXT</a></li><li><a href="/">現在のポートフォリオへ</a></li></ul></div>
          <div class="menu"><button type="button" class="menu-btn" aria-haspopup="true">ファイル</button>
            <ul class="menu-list"><li><a href="#readme" data-open="readme">最初にお読みくださいを開く</a></li><li><a href="#profile" data-open="profile">自己紹介を開く</a></li><li><a href="#works" data-open="works">作品フォルダを開く</a></li><li><button type="button" data-close-all>すべて閉じる</button></li></ul></div>
          <div class="menu"><button type="button" class="menu-btn" aria-haspopup="true">移動</button>
            <ul class="menu-list"><li><a href="#works" data-open="works">作品</a></li><li><a href="#research" data-open="research">研究</a></li><li><a href="#route" data-open="route">歩み</a></li><li><a href="#skills" data-open="skills">スキル</a></li><li><a href="#contact" data-open="contact">連絡先</a></li></ul></div>
          <div class="menu"><button type="button" class="menu-btn" aria-haspopup="true">特別</button>
            <ul class="menu-list"><li><button type="button" data-wallpaper>壁紙を変える</button></li><li><button type="button" data-tidy>ウィンドウを整列</button></li><li><button type="button" data-power>画面を消す</button></li></ul></div>
          <div class="menu"><button type="button" class="menu-btn" aria-haspopup="true">表示</button>
            <ul class="menu-list" role="group" aria-label="文字の大きさ"><li><button type="button" data-zoom-set="s" aria-pressed="false">文字：小</button></li><li><button type="button" data-zoom-set="m" aria-pressed="true">文字：中（標準）</button></li><li><button type="button" data-zoom-set="l" aria-pressed="false">文字：大</button></li></ul></div>
          <div class="menu"><button type="button" class="menu-btn" aria-haspopup="true">ヘルプ</button>
            <ul class="menu-list"><li><button type="button" data-tour>使い方（チュートリアル）</button></li><li><button type="button" data-reboot>起動画面をもう一度見る</button></li></ul></div>
          <span class="menubar-clock" data-clock>--:--</span>
        </header>
        <nav class="desktop" aria-label="デスクトップ">
          <div class="widget"><p class="widget-name">北岡 英磨 <span lang="en">Yoma Kitaoka</span></p><p>立命館大学 情報理工学部</p><p class="widget-hint">アイコンをタップすると開きます</p></div>
          <ul class="dicons">
            ${desktopIcon('readme', '最初にお読みください.TXT', 'text')}
            ${desktopIcon('profile', '自己紹介.TXT', 'text')}
            ${desktopIcon('works', '作品', 'folder')}
            ${desktopIcon('research', '研究.LAB', 'lab')}
            ${desktopIcon('route', '歩み.FD', 'disk')}
            ${desktopIcon('skills', 'スキル.SYS', 'gear')}
            ${desktopIcon('contact', '連絡先', 'mail')}
            ${desktopIcon('trash', 'ゴミ箱', 'trash')}
          </ul>
        </nav>
        <div class="windows" data-windows>
${windows}
        </div>
        <footer class="taskbar"><button type="button" class="tb-os" data-home aria-label="デスクトップを表示"><span class="logo" aria-hidden="true"></span><span class="tb-os-label">YOMA-OS</span></button><div class="tasks" data-tasks aria-label="開いているウィンドウ"></div><span class="tb-hint" data-hint>アイコンを押すと開きます</span></footer>
        <div class="boot" data-boot hidden>
          <div class="boot-inner">
            <div class="boot-log" aria-hidden="true"><p>KITAOKA PERSONAL COMPUTER ・ BIOS v2.1</p><p>メモリ確認 ............ 640KB OK</p><p>作品ディスク .......... 8件 OK</p><p>夢の保存先 ............ 2112年 OK</p></div>
            <span class="logo logo--big" aria-hidden="true"></span>
            <p class="boot-title"><span lang="en">Welcome to</span> <span lang="en">Yoma's Portfolio</span></p>
            <p class="boot-sub">北岡 英磨 ／ 立命館大学 情報理工学部</p>
            <div class="boot-actions"><button type="button" class="btn btn--primary" data-boot-start>はじめる</button></div>
            <p class="boot-hint">Enterキーでもはじめられます ・ 最初に3分で読めるまとめが開きます</p>
          </div>
        </div>
        <div class="coach" data-coach hidden>
          <span class="coach-ring" data-coach-ring aria-hidden="true"></span>
          <div class="coach-card" role="dialog" aria-modal="false" aria-labelledby="coach-title">
            <p class="coach-step" data-coach-step></p>
            <h2 class="coach-title" id="coach-title" data-coach-title></h2>
            <p class="coach-text" data-coach-text></p>
            <div class="coach-actions"><button type="button" class="btn" data-coach-skip>スキップ</button><span class="coach-gap"></span><button type="button" class="btn" data-coach-prev>戻る</button><button type="button" class="btn btn--primary" data-coach-next>次へ</button></div>
          </div>
        </div>
        <div class="poweroff" aria-hidden="true"><button type="button" data-power tabindex="-1">電源を入れる</button></div>
      </div></div>
      <div class="bezel-bottom">
        <span class="brand">KITAOKA<small>PERSONAL COMPUTER</small></span>
        <span class="vents" aria-hidden="true"></span>
        <span class="power"><small>POWER</small><span class="led" aria-hidden="true"></span><button type="button" class="knob" data-power aria-label="画面の電源を切り替える"></button></span>
      </div>
    </div>
  </main>
</body>
</html>
`;
  return [{ path: '/', html }, { path: '/quick/', html: quickRedirect() }];
}
