import { narratives } from '../data/author-narratives.js';
import { insights } from '../data/case-insights.js';
import { renderGearRule } from './gears.mjs';

const catalogue = [
  {
    kind: 'ssd', title: 'Help Me SSD', category: 'Windowsアプリ', device: 'laptop', repo: 'Help-Me-SSD-Releases',
    summary: '次のゲームが今の空き容量で入るか、何を片付ければ入るかが分かるアプリ。',
    image: '/assets/works/ssd.webp',
    alt: 'ドライブごとの使用率、いちばん大きいゲーム、空き容量の警告、容量順のゲーム一覧が並ぶHelp Me SSDのホーム画面',
    caption: 'v0.9.0のホーム画面。表示しているゲームと容量はサンプルデータです。',
    tags: ['C#', 'WPF', '.NET'], live: 'https://github.com/AMZ-jpcslr/Help-Me-SSD-Releases/releases/latest',
    highlight: '最新作。2026年12月7日に公開し、1週間で18回のリリースを重ねました。「窓の杜」のダイジェストニュースに掲載され、累計ダウンロードは300を超えました。',
    press: { label: '窓の杜の掲載記事を読む（2026年12月22日）', url: 'https://forest.watch.impress.co.jp/docs/digest/2167108.html' },
    liveLabel: 'ダウンロードページを開く', repoLabel: 'GitHubで配布ページを見る', noVideo: true
  },
  {
    kind: 'mania', title: 'まにあう', category: '交通アプリ', device: 'phone', repo: 'train_time',
    summary: '歩く時間も含めて、次に乗れる電車が分かるアプリ。',
    image: '/assets/works/mania.webp', thumb: '/assets/works/mania-mobile.webp',
    alt: '駅と方面を選び、発車時刻と徒歩時間の目安を確認する画面',
    caption: '公開版の画面。駅と方面を選ぶと、発車が近い順に電車が並びます。',
    tags: ['React', 'TypeScript', 'Vite'], live: 'https://train-time-three.vercel.app/',
    clipCaption: '駅を検索して、徒歩時間を確かめるところ。位置情報はテスト用の値です。'
  },
  {
    kind: 'career', title: 'しゅうかつ手帳', category: '就活カレンダー', device: 'laptop', repo: 'Syukatu-Note',
    summary: '就活の締切と選考日程をまとめるカレンダー。',
    image: '/assets/works/career.webp', alt: '応募の締切や選考の予定をまとめたカレンダー',
    caption: 'カレンダー画面。表示している応募予定はデモ用です。',
    tags: ['Next.js', 'TypeScript', 'Supabase'], live: 'https://syukatu-note.vercel.app/',
    clipCaption: 'デモモードで、架空の日程を開いているところ。'
  },
  {
    kind: 'stream', title: 'Streaming Screen', category: '配信ツール', device: 'monitor', repo: 'Streaming-Screen',
    summary: 'OBSの配信画面を、画面上で組み立てるエディター。',
    image: '/assets/works/stream.webp', alt: 'レイヤー、キャンバス、選択中の要素の設定が並ぶ配信画面エディター',
    caption: '編集画面。左でレイヤーを選び、中央のキャンバスで位置を調整します。',
    tags: ['JavaScript', 'Node.js', 'OBS'],
    clipCaption: 'タイトルの位置を動かし、元に戻してから保存するところ。'
  },
  {
    kind: 'voice', title: 'Yomiage Bot', category: '読み上げBot', device: 'laptop', repo: 'Yomiage_Discord_Bot',
    summary: 'Discordの文章を、ボイスチャットで読み上げるBot。',
    image: '/interaction-demos/media/voice.jpg', alt: '説明用に再現したDiscord画面で、読み上げコマンドと投稿を示す',
    caption: 'Discordの画面を再現したデモです。ユーザー名と会話は架空です。',
    mediaType: '操作例（再現）', tags: ['TypeScript', 'VOICEVOX', 'DeepL'],
    clipCaption: 'ボイスチャンネルに参加して投稿するまでの流れを再現しています。音声は入っていません。'
  },
  {
    kind: 'weather', title: 'Shindo Bot', category: '防災通知Bot', device: 'tablet', repo: 'Shindo_Discord_Bot',
    summary: '地震や気象の情報を、Discordに知らせるBot。',
    image: '/assets/works/weather.webp', alt: '関東の地図に雨雲と千代田区付近の白丸を重ねたBotの出力画像',
    caption: '2026年9月22日にBotが生成した雨雲レーダーの保存画像。雨雲は気象庁、背景は地理院タイル。',
    mediaType: 'Botの出力画像', tags: ['TypeScript', 'WebSocket', '気象データ'],
    clipCaption: '通知先と震度の条件を設定するところ。地震情報とDiscordの画面は再現です。'
  },
  {
    kind: 'moral', title: 'Artificial Moral Architecture', category: '個人研究', device: 'laptop', repo: 'Artificial-Moral-Architecture',
    summary: '行動する前に、周りへの影響を評価するAIの研究。',
    image: '/recordings/media/moral.jpg', alt: '合成シナリオの判断結果を出力したPython CLIの実行画面',
    caption: '合成シナリオを入力したときのCLI出力。判断の過程が順に表示されます。',
    tags: ['Python', '行動判断', 'Dry Run'],
    clipCaption: '合成シナリオを入力し、判断結果とJSON出力を確かめるところ。'
  },
  {
    kind: 'proxy', title: 'Inspection Proxy', category: '通信検査ツール', device: 'monitor', repo: 'ssl-inspection-prodxy',
    summary: '通信の中身を検査し、ログで確かめられるツール。',
    image: '/recordings/media/proxy.jpg', alt: 'テスト用の通信ログと検出結果を表示した管理ダッシュボード',
    caption: '管理画面。ローカルで流したテスト用の通信のログを表示しています。',
    tags: ['JavaScript', 'Node.js', 'Docker'],
    clipCaption: '合成データを使い、管理画面でログを絞り込むところ。'
  },
  {
    kind: 'soccer', title: 'SSL Robot AI', category: '2Dシミュレーション', device: 'monitor', repo: 'SSL-DEMO',
    summary: 'ロボットサッカーの位置取りを試す2Dシミュレーター。',
    image: '/recordings/media/soccer.jpg', alt: '緑のフィールドで青と赤のロボットが動くJavaの2Dシミュレーター',
    caption: 'Javaで動かしている2Dシミュレーターの画面。',
    tags: ['Java', '位置評価', '2Dシミュレーション'],
    clipCaption: 'Javaのシミュレーター上で、ロボットが自動で動いている様子。'
  }
];

// The works shown first (Help Me SSD leads as the newest work); the rest stay under "その他の作品".
export const featuredKinds = ['ssd', 'mania', 'weather', 'soccer', 'proxy'];

// How the work is shared with AI: wording approved by the author on 2027-01-01.
export const aiNote = '作品の実装には生成AIを活用しています。何をつくるか、何を優先するかを決め、画面や仕様を設計し、動かして確かめるところは自分で担っています。';
const aiNoteForWork = '実装には生成AIを活用しています。仕様と優先順位の判断、生成されたコードのレビュー、動作の検証は自分で行っています。';

// One-line spec per work. Roles name the author's own part and say that AI was used for the implementation (approved 2027-01-01).
// period: ssd uses the author's own answer (2026-12-14); others start about two weeks before each GitHub repository was created (JST), as the author asked.
const specs = {
  ssd: { period: '2026年11月初め〜', team: '1人', role: '企画・設計判断・検証・配布（実装はAIを活用）' },
  voice: { period: '2025年6月17日〜', team: '1人', role: '企画・仕様設計・検証・運用（実装はAIを活用）' },
  mania: { period: '2026年10月8日〜', team: '1人', role: '課題設定・利用者への聞き取り・UIの検討と判断（実装はAIを活用）' },
  soccer: { period: '2026年1月13日〜', team: '個人で試作（Ri-one SSLチーム所属）', role: '位置評価の設計と検証・ゴールキーパーの戦略（実装はAIを活用）' },
  proxy: { period: '2026年5月12日〜', team: '1人', role: '課題設定・設計判断・検証・社内での運用（実装はAIを活用）' },
  stream: { period: '2025年12月2日〜', team: '1人', role: '依頼者の要望整理・画面設計・検証（実装はAIを活用）' },
  career: { period: '2026年9月8日〜', team: '1人', role: '企画・機能の設計・検証（実装はAIを活用）' },
  weather: { period: '2025年6月5日〜', team: '1人', role: '企画・通知の仕様設計・検証・運用（実装はAIを活用）' },
  moral: { period: '2026年9月8日〜', team: '1人', role: '問いの設定・判断の仕組みの設計・検証（個人研究、実装はAIを活用）' },
};

const rank = kind => {
  const i = featuredKinds.indexOf(kind);
  return i < 0 ? featuredKinds.length + catalogue.findIndex(p => p.kind === kind) : i;
};

export const projectList = [...catalogue].sort((a, b) => rank(a.kind) - rank(b.kind)).map(project => ({
  ...project, slug: project.kind, path: `/projects/${project.kind}/`,
  repository: `https://github.com/AMZ-jpcslr/${project.repo}`,
  featured: featuredKinds.includes(project.kind), spec: specs[project.kind]
}));

// [label, value] rows of the spec line, skipping anything not filled in yet
export const specRows = project => [['担当', project.spec?.role], ['人数', project.spec?.team], ['期間', project.spec?.period]].filter(([, v]) => v);

const maniaText = [
  'いつもの駅から出かけるたびに、同じ経路を検索し直していました。駅まで歩く時間を足して、次に乗れる電車をすぐ知りたかったのが始まりです。',
  '課題設定から画面設計、実装まで一人で担当しました。試作の画面と別案を使ってくれている人に見せて、最初に何を知りたいかを聞きました。',
  '慣れた経路なら、知りたいのは発車時刻だけです。初めての場所から出るときは、歩く時間も要ります。そこで発車時刻を上に、歩く時間をその下に置きました。',
  '20人近くに使ってもらうと、「経路検索で足りる」「次の電車に乗ればいい」という声も出ました。どんな場面で困っている人に向けたアプリなのか、まだ絞り込めていません。並べ替えで使いやすくなったかも、これから確かめます。'
];

const mediaCredit = '<a href="https://www.jma.go.jp/bosai/nowc/">気象庁</a>・<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>';
const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);


function renderCard(project) {
  return `<li><a id="work-${project.kind}" class="work-card" href="${project.path}">
    <div class="case-bezel" aria-hidden="true"><div class="case-window"><img src="${project.image}" alt="" loading="lazy" decoding="async">
      <span class="case-glint"></span></div>
      <span class="case-crank"><img class="case-gear" src="/notebook/gears/brass-12.svg" width="96" height="96" alt=""><i></i></span></div>
    <div class="work-card-copy"><span class="work-category">${esc(project.category)}</span>
      <h3>${esc(project.title)}</h3><p>${esc(project.summary)}</p>${project.highlight ? `<p class="work-highlight">${esc(project.highlight)}</p>` : ''}${project.mediaType ? `<small class="work-media-type">${esc(project.mediaType)}</small>` : ''}
      <dl class="card-spec"><div><dt>担当</dt><dd>${esc(project.spec.role)}</dd></div><div><dt>技術</dt><dd>${project.tags.map(esc).join('・')}</dd></div></dl>
    </div></a></li>`;
}

// The works page: the featured works first, then the rest.
export function renderWorks() {
  const grid = (works, extra = '') => `<ul class="work-grid work-grid--works${extra}">${works.map(renderCard).join('')}</ul>`;
  return `<section id="works" class="work-gallery" aria-labelledby="work-gallery-heading">
    <header class="page-head"><h1 id="work-gallery-heading">作品</h1><span lang="en">Works</span>${renderGearRule()}</header>
    <p class="ai-note">${aiNote}</p>
    <h2 class="work-group-title">主要な${featuredKinds.length}作品</h2>
    ${grid(projectList.filter(p => p.featured))}
    <h2 class="work-group-title work-group-title--others">その他の作品</h2>
    ${grid(projectList.filter(p => !p.featured), ' work-grid--others')}</section>`;
}

function renderProjectImage(project) {
  const credit = project.kind === 'weather' ? ` <span class="work-source-links">画像の出典　${mediaCredit}</span>` : '';
  return `<figure class="work-figure">
      <a class="work-figure-open screen-case" href="${project.image}" aria-label="${esc(project.title)}の画像を原寸で開く"><img src="${project.image}" alt="${esc(project.alt)}" decoding="async"></a>
      <figcaption>${esc(project.caption)}${credit}</figcaption>
    </figure>`;
}

// Case study in four steps: 課題と背景 → 優先順位の判断 → 設計と改善 → 検証結果と学び.
// Every sentence comes from author-narratives.js / case-insights.js (or the approved まにあう text above).
// A step with no recorded facts is left out rather than filled in; Before/After images appear only when supplied.
// priority: the author's own answers (2026-12-08) on what came first and what was postponed or left out.
// beforeAfter: { before: {src, alt, caption}, after: {...} } once the author provides them.
const shot = name => `/assets/works/mania-process/${name}.webp`;
const caseExtras = {
  // Working prototype screens supplied by the author (taken 2026-10-23 and 2026-10-26, not the public build).
  mania: {
    evolution: {
      note: '2026年10月23日に撮った、動く試作の最初の画面です。',
      before: { src: shot('1023-before'), caption: '改善前：最初に「現在地から徒歩時間を計算」が大きく出る', alt: 'まにあう改善前の最初の画面。現在地から徒歩時間を計算するボタンが大きく表示され、電車の時刻はまだ出ていない' },
      after: { src: shot('1023-after'), caption: '改善後：最初に、駅・方面と次の電車の発車時刻が出る', alt: 'まにあう改善後の最初の画面。出発判断の欄に駅と方面、次の電車の発車時刻が先に表示されている' },
    },
    options: {
      note: '2026年10月26日、見せ方を3案つくって比べました。比較しやすいよう、時刻と徒歩時間を固定して撮っています。',
      chosen: 'B',
      items: [
        { key: '現行', label: 'このときの画面', src: shot('1026-current'), alt: '比較の基準にした、このときの画面' },
        { key: 'A', label: '時刻案内：発車案内の一覧から電車を選ぶ', src: shot('1026-a'), alt: '案A。駅を選ぶと発車案内の一覧が並び、乗る電車を選ぶ画面' },
        { key: 'B', label: '出発目安：選んだ電車と「ここを出る目安」を大きく出す', src: shot('1026-b'), alt: '案B。選んだ電車の発車時刻の下に、ここを出る目安の時刻と残り時間が大きく表示される画面' },
        { key: 'C', label: 'いつもの駅：登録した駅の一覧から選ぶ', src: shot('1026-c'), alt: '案C。いつもの駅として登録した駅が一覧で並び、そこから選ぶ画面' },
      ],
    },
    // 2026-11-02 design mocks (not implementation screens). The author chose B (2026-12-08 answer).
    looks: {
      chosen: 'B',
      why: '3案とも基本的なレイアウトはほぼ同じだったため、見やすさと自分の好みからBをベースにしました。今のまにあうは、この案Bをもとにできています。',
      note: '2026年11月2日には、見た目の方向性を3つのデザインモックで比べました。どれも実装画面ではなく、表示内容はサンプルです。',
      rules: '3案に共通する方針：駅の選択と位置の更新は上部に固定する／2タップではなく1つの時刻表にまとめる／乗れるかどうかを色と文字の両方で表す',
      items: [
        { key: 'A', label: 'Departure board：駅の発車標を、手のひらに', src: shot('1102-a'), alt: 'デザイン案A。暗い背景に発車時刻を大きく並べた、駅の発車標のような画面のモック' },
        { key: 'B', label: 'Everyday cards：迷わず読める、毎日の時刻表', src: shot('1102-b'), alt: 'デザイン案B。明るい背景に、発車時刻ごとのカードを並べた画面のモック' },
        { key: 'C', label: 'Time tickets：出発までの余白を、ひと目で', src: shot('1102-c'), alt: 'デザイン案C。生成り色の背景に、きっぷのような発車時刻の帯を並べた画面のモック' },
      ],
    },
  },
  // Screens from the app's own README and release page. The later one uses sample data.
  ssd: {
    evolution: {
      note: '最初に公開したころの画面と、1週間後のv0.9.0の画面です。どちらも配布ページやREADMEに載せたもので、v0.9.0はサンプルデータで表示しています。',
      width: 1164, height: 567,
      before: { src: '/assets/works/ssd-process/1207-before.webp', width: 1164, height: 567, caption: '2026年12月7日ごろ：ゲームとソフトを容量順に並べた一覧が中心', alt: '初期のHelp Me SSD。明るい画面に、ドライブの使用率とゲーム・ソフトの容量順の一覧が並んでいる' },
      after: { src: '/assets/works/ssd.webp', width: 1264, height: 761, caption: '2026年12月13日 v0.9.0：空き容量の警告から「空き容量を作る」に進め、前回からの変化と最近遊んだゲームもホームで見られる', alt: 'v0.9.0のHelp Me SSD。暗い画面に、空き容量の警告と「空き容量を作る」ボタン、前回からの変化、最近遊んだゲーム、容量順の一覧が並んでいる' },
    },
    priority: {
      first: '最初の日に、ドライブ全体を速く集計する仕組みと、ゲーム・ソフトごとの実測サイズの一覧をつくりました。続けて、アンインストール、別ドライブへの移動、Steamの削除残りの掃除を加えています。',
      cut: 'コード署名（有料の電子証明書）は後回しにしました。', cutReason: 'まず一度公開し、使った人のレビューを参考に改善したかったためです。',
    },
  },
  weather: { priority: {
    first: '地震情報を取得して、Botがテキストで送ってくるだけのプロトタイプから作りました。',
    cut: '地図の表示は後回しにしました。', cutReason: '一番仕様が複雑になりそうだったためです。' } },
  soccer: { priority: {
    first: '既存のSSL用ソフトウェアをベースにした、簡単なシミュレーションソフトから作りました。',
    cut: 'ほかのチームとの対戦機能は作りませんでした。', cutReason: '一番大事なのは、自分たちのチームの動きを検証することだったためです。' } },
  proxy: { priority: {
    first: 'まず、SSLを使った通信を取得する部分をプロトタイプとして作りました。' } },
};

function renderNotes(project, copy) {
  const insight = insights[project.kind] || {};
  const mania = project.kind === 'mania';
  const p = text => text ? `<p>${esc(text)}</p>` : '';
  const steps = [];
  steps.push(['課題と背景', 'どんな人の、どんな場面の困りごとから始まったか',
    p(mania ? maniaText[0] : copy.trigger) + p(mania ? '' : copy.purpose) + (copy.audience && !copy.impact?.startsWith(copy.audience) ? `<p class="case-who"><span>使っている人</span>${esc(copy.audience)}</p>` : '')]);
  const priority = caseExtras[project.kind]?.priority;
  if (insight.decision) {
    steps.push(['優先順位の判断', 'なぜここから作ったか',
      `<p class="case-choice"><span>決めたこと</span>${esc(insight.decision.choice)}</p>` + p(insight.decision.reason)]);
  } else if (priority) {
    steps.push(['優先順位の判断', '何から作り、何を後回しにしたか',
      `<p class="case-choice"><span>最初に作ったもの</span>${esc(priority.first)}</p>` +
      (priority.cut ? `<p class="case-cut"><span>後回しにした・作らなかったもの</span><strong>${esc(priority.cut)}</strong>${esc(priority.cutReason || '')}</p>` : '')]);
  }
  const process = insight.process ? `<ol class="case-process">${insight.process.map(step => `<li><strong>${esc(step.title)}</strong><span>${esc(step.body)}</span></li>`).join('')}</ol>` : '';
  const flow = copy.flow ? `<p class="case-flow" aria-label="使う流れ">${copy.flow.map(step => `<span>${esc(step)}</span>`).join('<b aria-hidden="true">→</b>')}</p>` : '';
  const evo = caseExtras[project.kind]?.evolution;
  const beforeAfter = evo ? `<h3 class="case-sub">画面の変遷</h3><p>${esc(evo.note)}</p><div class="case-before-after${evo.width > evo.height ? ' case-before-after--wide' : ''}">${['before', 'after'].map(key => `<figure class="case-shot case-shot--${key}"><a href="${evo[key].src}" aria-label="${key === 'before' ? '改善前' : '改善後'}の画面を大きく開く"><img src="${evo[key].src}" alt="${esc(evo[key].alt)}" width="${evo[key].width || 600}" height="${evo[key].height || 1022}" loading="lazy" decoding="async"></a><figcaption>${esc(evo[key].caption)}</figcaption></figure>`).join('<span class="case-arrow" aria-hidden="true">→</span>')}</div>` : '';
  const opt = caseExtras[project.kind]?.options;
  const options = opt ? `<h3 class="case-sub">見せ方の3案</h3><p>${esc(opt.note)}</p><ul class="case-options">${opt.items.map(item => `<li class="${item.key === opt.chosen ? 'is-chosen' : ''}"><figure><a href="${item.src}" aria-label="${esc(item.key === '現行' ? '比較の基準' : '案' + item.key)}の画面を大きく開く"><img src="${item.src}" alt="${esc(item.alt)}" width="600" height="1298" loading="lazy" decoding="async"></a><figcaption><b>${item.key === '現行' ? '比較の基準' : '案' + item.key}${item.key === opt.chosen ? '<span class="case-chosen">採用</span>' : ''}</b>${esc(item.label)}</figcaption></figure></li>`).join('')}</ul>` +
    (insight.decision ? `<p class="case-why"><span>案Bを選んだ考え方</span>${esc(insight.decision.reason)}</p>` : '') : '';
  const looks = caseExtras[project.kind]?.looks;
  const lookList = looks ? `<h3 class="case-sub">見た目の3案</h3><p>${esc(looks.note)}</p><ul class="case-looks">${looks.items.map(item => `<li class="${item.key === looks.chosen ? 'is-chosen' : ''}"><figure><a href="${item.src}" aria-label="デザイン案${item.key}を大きく開く"><img src="${item.src}" alt="${esc(item.alt)}" width="1000" height="919" loading="lazy" decoding="async"></a><figcaption><b>デザイン案${item.key}${item.key === looks.chosen ? '<span class="case-chosen">採用</span>' : ''}</b>${esc(item.label)}</figcaption></figure></li>`).join('')}</ul><p class="case-rules">${esc(looks.rules)}</p>${looks.why ? `<p class="case-why"><span>デザイン案Bを選んだ理由</span>${esc(looks.why)}</p>` : ''}` : '';
  steps.push(['設計と改善', '画面や仕組みをどう決め、どう見直したか',
    flow + p(mania ? maniaText[2] : copy.engineering) + process + beforeAfter + options + lookList]);
  steps.push(['検証結果と学び', 'どう使われ、何が分かったか',
    p(copy.impact) + (project.press ? `<p class="case-press"><a href="${project.press.url}">${esc(project.press.label)} <span aria-hidden="true">↗</span></a></p>` : '') + (insight.reflectionTitle ? `<p class="case-lesson"><span>学んだこと</span><strong>${esc(insight.reflectionTitle)}</strong>${esc(insight.reflection)}</p>` : '') +
    (copy.limits ? `<p class="case-limits"><span>まだ確かめられていないこと・限界</span>${esc(copy.limits)}</p>` : '')]);
  return steps.map(([label, question, body], index) => `<section class="work-note case-step"><div class="work-note-heading"><h2><span class="case-no" aria-hidden="true">${index + 1}</span>${label}</h2><p class="case-question">${question}</p></div><div>${body}</div></section>`).join('');
}

function renderMedia(project) {
  if (project.noVideo) return '';
  const recorded = !['voice', 'weather'].includes(project.kind);
  const path = recorded ? 'recordings' : 'interaction-demos';
  return `<section class="work-film work-note"><div class="work-note-heading"><h2>${recorded ? '操作の記録' : '操作の再現'}</h2></div>
    <div><p>${esc(project.clipCaption)}</p><video controls playsinline preload="none" poster="/${path}/media/${project.kind}.jpg" aria-label="${esc(project.title)}の${recorded ? '操作記録' : '再現デモ'}">
        <source src="/${path}/media/${project.kind}.mp4" type="video/mp4"></video>
      <a href="/${path}/media/${project.kind}.mp4">動画ファイルを開く</a></div></section>`;
}

export function renderProject(kind) {
  const project = projectList.find(item => item.kind === kind);
  if (!project) return '';
  const copy = narratives[kind];
  const links = `${project.live ? `<a href="${project.live}">${esc(project.liveLabel || '公開アプリを開く')} <span aria-hidden="true">↗</span></a>` : ''}
        <a class="github-link" href="${project.repository}"><img src="/notebook/icons/github.svg" alt="" width="18" height="18">${esc(project.repoLabel || 'GitHubで作品を見る')} <span aria-hidden="true">↗</span></a>`;
  // The five featured works stand in the model town; their pages open on that place.
  const scene = project.featured ? `<div class="work-scene"><div class="stage" data-stage data-view="${kind}" aria-hidden="true"><img class="stage-still" src="/workshop/shots/place-${kind}.webp" width="960" height="840" alt="" fetchpriority="high"></div>
        <button type="button" class="scene-motion" data-motion hidden><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="when-on" d="M9 6v12M15 6v12"/><path class="when-off" d="M8.5 6v12l9-6z"/></svg><span>模型の動きを止める</span></button></div>` : '';
  return `<article class="work-story work-story-${kind}">
    <header class="work-story-head${scene ? ' has-scene' : ''}"><div class="work-story-copy"><a class="work-back" href="/works/#work-${kind}">← 作品一覧へ</a>
      <p class="work-category">${esc(project.category)}</p><h1>${esc(project.title)}</h1>
      <p class="work-story-intro">${esc(kind === 'mania' ? '今出たら、何時の電車に乗れる？' : copy.summary)}</p>
      <dl class="work-spec">${specRows(project).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>技術</dt><dd><ul class="tech">${project.tags.map(tag => `<li>${esc(tag)}</li>`).join('')}</ul></dd></div></dl>
      <p class="ai-note">${aiNoteForWork}</p>
      <p class="work-links">${links}</p></div>${scene}</header>
    <div class="work-spread"><div>${renderProjectImage(project)}</div><aside class="work-margin">
      <h2>設計メモ</h2><p class="work-margin-text">${esc(kind === 'mania' ? '発車時刻を一番上に置く' : insights[kind].reflectionTitle)}</p></aside></div>
    <div class="work-notes">${renderNotes(project, copy)}${renderMedia(project)}</div>
    <nav class="work-links" aria-label="作品の関連リンク">
      <a class="work-back" href="/works/#work-${kind}">← 作品一覧に戻る</a>
      ${links}</nav>
  </article>`;
}
