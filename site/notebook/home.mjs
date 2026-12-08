import { renderWorks } from './projects.mjs';
import { renderGearRule } from './gears.mjs';
import { renderResearch } from './research.mjs';
import { renderContactPage } from './contact.mjs';
import { renderRoomIndex, readingRoute } from './rooms.mjs';

const illustrations = '/assets/workshop';
const message = [
  '「社会の役に立ってから死ぬ」。これは、私が大切にしている人生の抱負です。自分がつくったもので誰かの困りごとを減らす。その小さな貢献を、積み重ねていきたいです。',
  '私の夢は、2112年にドラえもんをつくることです。世界中の「のび太」を助けたい。困ったときや、一人ではうまくいかないときに、その人に寄り添い、挑戦を支えられる存在を技術で実現したいと考えています。',
  '私は、つくることだけでなく、誰のどんな課題を解決するのか、何を優先してつくるのかを考えることにも面白さを感じています。利用者の声と実際の使われ方を確かめ、異なる専門性を持つ方々と協力しながら、使われ続けるプロダクトに育てていきたいです。',
];

// Three short stories on the top page: which work, what happened, and what changed.
// Figures only appear inside the sentences, verbatim from site/data (author-narratives.js, research.js).
const highlights = [
  { work: 'まにあう（交通アプリ）', title: '利用者の声を聞いて、画面を見直した', text: '次に乗れる電車が分かるアプリを、20人近くの人に使ってもらいました。候補画面を見てもらい、電車の時刻を先に表示する方向で見直しています。', href: '/projects/mania/' },
  { work: 'Yomiage Bot（読み上げBot）', title: '友人のためにつくり、使われ続けている', text: '声を出せない友人も、文字でボイスチャットの会話に参加できるようにしたBotです。約10人のDiscordサーバーで、約1年半使ってもらっています。', href: '/projects/voice/' },
  { work: '大学の研究（異常検知AI）', title: '評価の数字が良くても、通用するか確かめた', text: '評価の数字は高いのに、別の運転条件では正常なデータの多くを異常と判定していると気づきました。学習の条件を見直し、誤検知を大きく減らしました。', href: '/research/' },
];

function renderFigures() {
  return `<section class="welcome-highlights" aria-labelledby="highlights-title">
    <h2 id="highlights-title" class="highlights-title">取り組みのハイライト</h2>
    <ul>${highlights.map(item => `<li>
      <a class="highlight-card" href="${item.href}">
        <span class="highlight-work">${item.work}</span>
        <strong class="highlight-title">${item.title}</strong>
        <span class="highlight-text">${item.text}</span>
        <span class="highlight-more" aria-hidden="true">詳しく見る →</span>
      </a></li>`).join('')}</ul>
  </section>`;
}

function renderWelcome() {
  return `<section class="welcome paper-width" aria-labelledby="welcome-title">
    <div class="welcome-copy">
      <p class="welcome-script" lang="en"><span>Welcome to my</span> <span>portfolio site.</span></p>
    </div>
    <div class="welcome-drawing">
      <span class="portrait-paper" aria-hidden="true"></span>
      <button type="button" class="portrait" data-portrait aria-label="イラストの人物に顔を上げてもらう" aria-pressed="false" disabled>
        <img src="${illustrations}/working.webp" class="portrait-working" width="736" height="920" alt="懐中時計の歯車を調整している人物のイラスト" fetchpriority="high">
        <img src="${illustrations}/looking-up.webp" class="portrait-looking" width="736" height="920" alt="" aria-hidden="true">
        <svg class="watch-gear" viewBox="462 279 65 65" aria-hidden="true" focusable="false">
          <defs><clipPath id="watch-tool-edge"><path d="M462 279H527V344H462V321L474 320.4 478.6 318.4 477.6 315.9 472 313.5 462 311.4Z"/></clipPath></defs>
          <g clip-path="url(#watch-tool-edge)">
            <circle cx="494.5" cy="312" r="29.2" fill="#8e6c5b"/>
            <g class="watch-gear-rotor">
              <path fill="#edc06d" stroke="#624736" stroke-width="2.1" stroke-linejoin="round"
                d="M483 288.6Q487.2 286.3 493.4 285.9L495.6 294.2Q498.4 294.2 501.1 295.1L508.2 289.1Q513.8 291.7 517.1 298.4L511.1 304.2Q512.1 307.8 512.7 311.7L521.4 315.4Q521 321.3 517.2 327.4L508.2 324.1Q505.8 326.3 503.7 327.4L503.6 336.8Q498.5 339 491.3 338.3L490.2 329.1Q486.8 328.5 485.1 327.3L477.7 332.4Q472.6 330.1 469.6 324.4L477.4 318.4Q476.6 315.1 476.6 312.7L467.6 309.3Q467.2 303.4 471.4 297.2L480.4 299.9Q482.4 297.6 483.6 296.8Z"/>
              <path d="M486.3 290.4l4.1-1.1" fill="none" stroke="#f8dc94" stroke-width="1.5" stroke-linecap="round"/>
            </g>
            <circle cx="494.5" cy="312" r="5.1" fill="#a27b69" stroke="#72503f" stroke-width="2"/>
          </g>
        </svg>
      </button>
    </div>
    <div class="welcome-entry">
      <p class="welcome-identity"><strong>北岡 英磨</strong><span>立命館大学 情報理工学部</span></p>
      <h1 id="welcome-title" class="welcome-strength">使う人の場面から考え、動き続けるものをつくる。</h1>
      <p class="welcome-lead">社会や身近な困りごとに取り組む、個人開発と研究をしています。</p>
      <p class="welcome-actions"><a href="/works/" class="workshop-entry welcome-primary"><span>主要4作品を見る</span><span class="workshop-entry-arrow" aria-hidden="true">→</span></a><a href="#reading-guide" class="welcome-secondary">読む順番の案内 <span aria-hidden="true">↓</span></a></p>
    </div>
    ${renderFigures()}
  </section>`;
}

// 開発で大事にしていること: wording approved by the author on 2026-12-08 (same as YOMA-OS and FORGE).
const principles = [
  ['使う人の場面から考える', '誰のどんな場面で役立つのかを、自分の感覚ではなく利用者の話から確かめます。', 'まにあう。20人近くに使ってもらう中で「経路検索アプリで足りる」という声を聞き、つくる前提から見直しました。', '/projects/mania/'],
  ['良い数字が出ても、実際に通用するかを疑う', '一つの指標だけで判断せず、条件を変えて確かめます。', '異常検知AIの研究（PCRC）。ROC-AUCは0.997と高いままでも、別の負荷の正常データの約86％を異常と判定していました。学習条件を見直し、誤検知を約1％まで下げました。', '/research/'],
  ['つくったら、動かし続ける', '失敗や「分からない」状態も想定して、使われ続ける仕組みにします。', 'Shindo Botでは、情報を取得できないときに「警報なし」と表示しないようにしています。Inspection Proxyは家族の会社で運用し、検出結果をログで確かめられるようにしました。', '/projects/weather/'],
  ['AIを使っても、スピードと質を両立させる', 'AIはあくまで道具の一つとして使い、速くつくれる分、コードレビューや動作の検証はこれまで以上に丁寧に行います。', '', ''],
];

// For a reader short on time: what to read first, and in which order. Steps 1 and 2 are on this page.
const guide = [
  { href: '#welcome-title', label: '強みと取り組みのハイライト', what: 'どんな人で、何をしてきたか', where: 'このページ' },
  { href: '#principles', label: '開発で大事にしていること', what: '4つの考え方と、その根拠になった作品', where: 'このページ' },
  ...readingRoute.slice(1, 3).map(step => ({ href: step.path, label: step.label, what: step.what, where: '別のページ' })),
];

function renderGuide() {
  return `<section id="reading-guide" class="reading-guide paper-width" aria-labelledby="reading-guide-title" tabindex="-1">
    <div class="reading-guide-head">
      <span class="section-label" lang="en"><span class="type-text">Start here</span></span>
      <h2 id="reading-guide-title">はじめにお読みください</h2>
      <p>時間がない方は、この順番で読むと全体がつかめます。各ページの最後にも「次に読むページ」を置いています。</p>
    </div>
    <ol class="reading-steps">${guide.map((step, index) => `<li><a href="${step.href}">
        <span class="reading-step-no" aria-hidden="true">${index + 1}</span>
        <span class="reading-step-text"><strong>${step.label}</strong><small>${step.what}</small></span>
        <span class="reading-step-where">${step.where}</span></a></li>`).join('')}</ol>
    <p class="reading-guide-more">さらに知りたい方は <a href="/works/">ほかの作品</a> → <a href="/about/">経歴とスキル</a> → <a href="/contact/">連絡先</a> の順にどうぞ。</p>
  </section>`;
}

function renderPrinciples() {
  return `<section id="principles" class="principles paper-width" aria-labelledby="principles-title" tabindex="-1">
    <div class="message-heading">
      <span class="section-label" lang="en"><span class="type-text">Principles</span></span>
      <h2 class="ink-heading" id="principles-title">開発で大事にしていること</h2>
      ${renderGearRule()}
    </div>
    <ol class="principle-list">${principles.map(([title, text, proof, href], index) => `<li>
      <span class="principle-no" aria-hidden="true">${index + 1}</span>
      <div><h3>${title}</h3><p>${text}</p>${proof ? `<p class="principle-proof"><span>根拠になった取り組み</span>${proof} <a href="${href}">詳しく見る →</a></p>` : ''}</div>
    </li>`).join('')}</ol>
  </section>`;
}

function renderMessage() {
  return `<section id="message" class="message paper-width" aria-labelledby="message-title" tabindex="-1">
    <div class="message-heading" data-reveal>
      <span class="section-label" lang="en"><span class="type-text">Message</span></span>
      <h2 class="ink-heading" id="message-title">一緒につくりたいこと</h2>
      ${renderGearRule()}
    </div>
    <div class="message-body">${message.map(p => '<p data-reveal>' + p + '</p>').join('')}</div>
  </section>`;
}


export function renderHome() {
  return renderWelcome() + renderGuide() + renderPrinciples() + renderMessage() + renderRoomIndex() + renderWorks({ preview: true });
}

export const renderWorksPage = () => renderWorks();
export const renderResearchPage = () => renderResearch();
export const renderContact = () => renderContactPage(renderGearRule());
