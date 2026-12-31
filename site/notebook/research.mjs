// University research: its own page at /research/.
import { research } from '../data/research.js';
import { renderGearRule } from './gears.mjs';

const figure = (f, cls = '') => `<figure class="research-figure ${cls}">
      <a href="${f.src}" aria-label="グラフを原寸で開く"><img src="${f.src}" alt="${f.alt}" width="${f.width}" height="${f.height}" loading="lazy" decoding="async"></a>
      <figcaption>${f.caption}</figcaption>
    </figure>`;

export function renderResearch() {
  const r = research;
  const [crossload, early] = r.figures;
  return `<section id="research" class="research-section" aria-labelledby="research-heading">
    <header class="page-head"><h1 id="research-heading">研究</h1><span lang="en">Research</span>${renderGearRule()}</header>
    <div class="research-intro">
      <div>
        <p class="research-category">${r.category}</p>
        <h2>${r.title}<small>（${r.short}）</small></h2>
        <dl class="work-spec"><div><dt>所属</dt><dd>${r.lab}</dd></div><div><dt>期間</dt><dd>${r.period}</dd></div><div><dt>人数</dt><dd>${r.team}</dd></div><div><dt>担当</dt><dd>${r.role}</dd></div><div><dt>指導</dt><dd>${r.advisors}</dd></div><div><dt>技術</dt><dd>${r.tags.join(' / ')}</dd></div></dl>
        <p class="research-lead">${r.lead}</p>
        <p>${r.summary}</p>
      </div>
      ${figure(early)}
    </div>
    <ul class="research-results" aria-label="主な結果">${r.results.map(x => `<li><p>${x.line}</p><span class="research-fig">${x.fig}<small>${x.unit}</small></span><p class="research-note">${x.note}</p></li>`).join('')}</ul>
    <div class="research-thinking">
      <div>
        <h3><em>考え方</em>${r.thinkingTitle}</h3>
        ${r.thinking.map(p => `<p>${p}</p>`).join('')}
      </div>
      ${figure(crossload)}
    </div>
    <div class="research-notes">
      <section><h3>実機での計測</h3><p>${r.device}</p></section>
      <section><h3>まだできていないこと</h3><p>${r.limits}</p></section>
    </div>
    <p class="research-sources">データの出典　${r.sources.map(([name, url]) => `<a href="${url}" rel="noopener">${name}</a>`).join('　')}</p>
  </section>`;
}
