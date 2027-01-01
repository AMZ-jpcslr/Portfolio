// 考え方: a page of its own at /thinking/. Everything here is reused from approved text and site/data.
import { insights } from '../data/case-insights.js';
import { research } from '../data/research.js';
import { renderGearRule } from './gears.mjs';
import { projectList, featuredKinds } from './projects.mjs';

// 開発で大事にしていること: wording approved by the author on 2026-12-08 (same as YOMA-OS and FORGE).
export const principles = [
  ['使う人の場面から考える', '誰のどんな場面で役立つのかを、自分の感覚ではなく利用者の話から確かめます。', 'まにあう。20人近くに使ってもらう中で「経路検索アプリで足りる」という声を聞き、つくる前提から見直しました。', '/projects/mania/'],
  ['良い数字が出ても、実際に通用するかを疑う', '一つの指標だけで判断せず、条件を変えて確かめます。', '異常検知AIの研究（PCRC）。ROC-AUCは0.997と高いままでも、別の負荷の正常データの約86％を異常と判定していました。学習条件を見直し、誤検知を約1％まで下げました。', '/research/'],
  ['つくったら、動かし続ける', '失敗や「分からない」状態も想定して、使われ続ける仕組みにします。', 'Shindo Botでは、情報を取得できないときに「警報なし」と表示しないようにしています。Inspection Proxyは家族の会社で運用し、検出結果をログで確かめられるようにしました。', '/projects/weather/'],
  ['AIを使っても、スピードと質を両立させる', '実装には生成AIを活用しています。速くつくれる分、何をつくるかの判断、コードレビュー、動作の検証には、これまで以上に時間をかけます。', 'Help Me SSD。最初の公開から1週間で18回のリリースを重ねながら、外部レビューで見つかったデータの消失につながる不具合も、すぐに直して出し直しました。', '/projects/ssd/'],
];


export const message = [
  '「社会の役に立ってから死ぬ」。これは、私が大切にしている人生の抱負です。自分がつくったもので誰かの困りごとを減らす。その小さな貢献を、積み重ねていきたいです。',
  '私の夢は、2112年にドラえもんをつくることです。世界中の「のび太」を助けたい。困ったときや、一人ではうまくいかないときに、その人に寄り添い、挑戦を支えられる存在を技術で実現したいと考えています。',
  '私は、つくることだけでなく、誰のどんな課題を解決するのか、何を優先してつくるのかを考えることにも面白さを感じています。利用者の声と実際の使われ方を確かめ、異なる専門性を持つ方々と協力しながら、使われ続けるプロダクトに育てていきたいです。',
];

const labels = ['抱負', '夢', '仕事で大事にしたいこと'];

export function renderPrincipleList() {
  return `<ol class="principle-list">${principles.map(([title, text, proof, href], index) => `<li id="principle-${index + 1}">
      <span class="principle-no" aria-hidden="true">${index + 1}</span>
      <div><h3>${title}</h3><p>${text}</p>${proof ? `<p class="principle-proof"><span>根拠になった取り組み</span>${proof} <a href="${href}">詳しく見る →</a></p>` : ''}</div>
    </li>`).join('')}</ol>`;
}

function renderLessons() {
  const works = featuredKinds.map(kind => projectList.find(p => p.kind === kind));
  const items = [
    ...works.map(w => ({ name: w.title, category: w.category, title: insights[w.kind].reflectionTitle, text: insights[w.kind].reflection, href: w.path })),
    { name: '大学の研究', category: research.category, title: research.thinkingTitle, text: research.thinking.join(''), href: '/research/' },
  ];
  return `<ul class="lesson-list">${items.map(item => `<li>
      <p class="lesson-work">${item.name}<span>${item.category}</span></p>
      <h3>${item.title}</h3>
      <p>${item.text}</p>
      <a href="${item.href}">この取り組みを見る →</a>
    </li>`).join('')}</ul>`;
}

export function renderThinking() {
  return `<article class="thinking paper-width" aria-labelledby="thinking-heading">
    <header class="page-head"><h1 id="thinking-heading">考え方</h1><span lang="en">Thinking</span>${renderGearRule()}</header>
    <p class="thinking-lead">作品や研究で大事にしてきたことを、根拠になった取り組みとあわせてまとめています。</p>
    <nav class="bio-index thinking-index" aria-label="考え方の目次"><a href="#principles-title">開発で大事にしていること</a><a href="#lessons-title">作品と研究から学んだこと</a><a href="#vision-title">これから目指すこと</a></nav>
    <section class="thinking-section" aria-labelledby="principles-title">
      <h2 id="principles-title">開発で大事にしていること</h2>
      ${renderPrincipleList()}
    </section>
    <section class="thinking-section" aria-labelledby="lessons-title">
      <h2 id="lessons-title">作品と研究から学んだこと</h2>
      ${renderLessons()}
    </section>
    <section class="thinking-section" aria-labelledby="vision-title">
      <h2 id="vision-title">これから目指すこと</h2>
      <dl class="vision-list">${message.map((text, index) => `<div><dt>${labels[index]}</dt><dd>${text}</dd></div>`).join('')}</dl>
    </section>
  </article>`;
}
