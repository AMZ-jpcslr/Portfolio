import { renderWorks } from './projects.mjs';
import { renderGearRule } from './gears.mjs';
import { renderResearch } from './research.mjs';
import { renderContactPage } from './contact.mjs';
import { renderNextPages } from './rooms.mjs';
import { principles } from './thinking.mjs';

const illustrations = '/assets/workshop';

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
      <p class="welcome-actions"><a href="#featured" class="workshop-entry welcome-primary"><span>代表5作品を見る</span><span class="workshop-entry-arrow" aria-hidden="true">↓</span></a><a href="/thinking/" class="welcome-secondary">考え方を読む <span aria-hidden="true">→</span></a></p>
    </div>
  </section>`;
}

// The newest work, shown large right after the welcome. Wording comes from author-narratives.js.
function renderSpotlight() {
  return `<section id="spotlight" class="spotlight paper-width" aria-labelledby="spotlight-title">
    <div class="message-heading">
      <span class="section-label" lang="en"><span class="type-text">Latest work</span></span>
      <h2 class="ink-heading" id="spotlight-title">最新の個人開発</h2>
      ${renderGearRule()}
    </div>
    <div class="spotlight-body">
      <a class="spotlight-shot" href="/projects/ssd/" tabindex="-1" aria-hidden="true"><img src="/assets/works/ssd.webp" width="1264" height="761" alt="" loading="lazy" decoding="async"></a>
      <div class="spotlight-copy">
        <p class="spotlight-cat">Windowsアプリ・一人で企画から配布まで</p>
        <h3>Help Me SSD</h3>
        <p class="spotlight-q">次のゲーム、今の空き容量で入る？</p>
        <p>Steam・Epic Gamesなどのゲームを容量順にまとめ、新作を入れるために何を移せば足りるかを提案するアプリです。2026年12月7日に公開し、1週間で18回のリリースを重ねました。</p>
        <p>ソフトウェア情報サイト<a href="https://forest.watch.impress.co.jp/docs/digest/2167108.html">「窓の杜」のダイジェストニュース <span aria-hidden="true">↗</span></a>に掲載され、配布ページからの累計ダウンロードは300を超えました。</p>
        <p class="spotlight-actions"><a class="workshop-entry welcome-primary" href="/projects/ssd/"><span>作品の詳細を見る</span><span class="workshop-entry-arrow" aria-hidden="true">→</span></a><a class="welcome-secondary" href="https://github.com/AMZ-jpcslr/Help-Me-SSD-Releases/releases/latest">ダウンロードページ <span aria-hidden="true">↗</span></a></p>
      </div>
    </div>
  </section>`;
}

// A short version of the principles; the full text and evidence live on /thinking/.
function renderPrinciples() {
  return `<section id="principles" class="principles paper-width" aria-labelledby="principles-title" tabindex="-1">
    <div class="message-heading">
      <span class="section-label" lang="en"><span class="type-text">Principles</span></span>
      <h2 class="ink-heading" id="principles-title">開発で大事にしていること</h2>
      ${renderGearRule()}
    </div>
    <ol class="principle-list principle-list--short">${principles.map(([title, text], index) => `<li>
      <span class="principle-no" aria-hidden="true">${index + 1}</span>
      <div><h3>${title}</h3><p>${text}</p></div>
    </li>`).join('')}</ol>
    <p class="principles-more"><a href="/thinking/">根拠になった作品や、学んだことは「考え方」のページへ →</a></p>
  </section>`;
}

export function renderHome() {
  // Top to bottom: welcome, the newest work, what I value (short), the four featured works, then which page to read next.
  return renderWelcome() + renderSpotlight() + renderPrinciples() + renderWorks({ preview: true }) + renderNextPages();
}

export const renderWorksPage = () => renderWorks();
export const renderResearchPage = () => renderResearch();
export const renderContact = () => renderContactPage(renderGearRule());
