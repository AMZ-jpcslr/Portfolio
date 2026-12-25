// 工房の案内: the brass-plaque links that join the separate pages.
// The home page shows them under the message; every other page ends with them,
// so readers can move on after scrolling to the bottom.

// One drawing style for every icon: 24px grid, a 1.6px engraved outline, 1.1px inner detail, one pale fill.
const icon = body => `<svg class="room-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const fine = d => `<path stroke-width="1.1" d="${d}"/>`;
const icons = {
  // The workshop itself: gable, chimney, arched door and a round gable window.
  home: icon(`<path class="fill" d="M5.4 10.8 12 5.3l6.6 5.5v8.7H5.4z"/><path d="M3.2 12.2 12 4.8l8.8 7.4"/><path d="M5.4 10.6v8.9h13.2v-8.9"/><path d="M10 19.5v-3.6a2 2 0 0 1 4 0v3.6"/>${fine('M15.7 7.6V5.2h2v4.2M12 9.4a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z')}`),
  // A viewing case on its stand with a gear behind the glass.
  works: icon(`<rect class="fill" x="3.5" y="4.5" width="17" height="12.5" rx="1.6"/><rect x="3.5" y="4.5" width="17" height="12.5" rx="1.6"/><path d="M8 20.5h8M12 17v3.5"/><circle cx="12" cy="10.75" r="2"/>${fine('M12 7.1v1.3M12 13.1v1.3M8.35 10.75h1.3M14.35 10.75h1.3M9.42 8.17l.92.92M13.66 12.41l.92.92M14.58 8.17l-.92.92M10.34 12.41l-.92.92')}`),
  // A flask: liquid line, a measured curve inside, two bubbles rising.
  research: icon(`<path class="fill" d="M7.7 14.4h8.6l2.7 4.6a1 1 0 0 1-.9 1.5H5.9a1 1 0 0 1-.9-1.5z"/><path d="M9.3 3.5h5.4M10.3 3.5v6.2L5 19a1 1 0 0 0 .9 1.5h12.2a1 1 0 0 0 .9-1.5l-5.3-9.3V3.5"/>${fine('M7.7 14.4h8.6M8.8 18.1l1.5-1.5 1.5 1.5 1.7-2.1 1.7 2.1M12.6 11.6h.01M11.3 8.4h.01')}`),
  // A portrait locket hanging from its ring.
  about: icon(`<circle class="fill" cx="12" cy="13.2" r="7.3"/><circle cx="12" cy="13.2" r="7.3"/><circle cx="12" cy="11.3" r="2.3"/><path d="M8 18.2c.8-2 2.3-3 4-3s3.2 1 4 3"/>${fine('M12 5.9V4.6M12 4.6a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z')}`),
  // An open notebook with a pencil: the page of thinking.
  thinking: icon(`<path class="fill" d="M4 6.2c2.6-.9 5.2-.6 8 .9 2.8-1.5 5.4-1.8 8-.9v12c-2.6-.9-5.2-.6-8 .9-2.8-1.5-5.4-1.8-8-.9z"/><path d="M4 6.2c2.6-.9 5.2-.6 8 .9 2.8-1.5 5.4-1.8 8-.9v12c-2.6-.9-5.2-.6-8 .9-2.8-1.5-5.4-1.8-8-.9zM12 7.1v12"/>${fine('M6.2 9.6c1.4-.3 2.8-.2 4 .4M6.2 12.4c1.4-.3 2.8-.2 4 .4M13.8 10c1.2-.6 2.6-.7 4-.4M13.8 12.8c1.2-.6 2.6-.7 4-.4')}`),
  // A sealed envelope.
  contact: icon(`<rect class="fill" x="3" y="5.5" width="18" height="13" rx="1.5"/><rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="m3.6 6.4 8.4 6.6 8.4-6.6"/>${fine('M3.7 17.8l5.4-5M20.3 17.8l-5.4-5')}<circle class="seal" cx="12" cy="13.4" r="2.2"/>`),
};

export const rooms = [
  { path: '/', key: 'home', label: 'トップ', en: 'Top', note: '強み・大事にしていること・代表5作品' },
  { path: '/thinking/', key: 'thinking', label: '考え方', en: 'Thinking', note: '大事にしていることと学んだこと' },
  { path: '/works/', key: 'works', label: '作品', en: 'Works', note: '主要5作品とその他の作品' },
  { path: '/research/', key: 'research', label: '研究', en: 'Research', note: '異常検知AI（PCRC）' },
  { path: '/about/', key: 'about', label: '経歴とスキル', en: 'About Me', note: '歩み・得意なこと・資格' },
  { path: '/contact/', key: 'contact', label: '連絡先', en: 'Contact', note: 'メールとGitHub' },
];

const card = room => `<li><a class="room-card" href="${room.path}">
      <span class="room-medal">${icons[room.key]}</span>
      <span class="room-text"><span class="room-en" lang="en">${room.en}</span><strong>${room.label}</strong><small>${room.note}</small></span>
      <span class="room-arrow" aria-hidden="true">→</span>
    </a></li>`;

// The suggested reading order for a busy reader. The top page lists it; every other page ends with its next step.
export const readingRoute = [
  { path: '/', label: 'トップ', what: '強みと代表5作品' },
  { path: '/projects/ssd/', label: '最新作「Help Me SSD」', what: '窓の杜に掲載され、累計300ダウンロードを超えたWindowsアプリ' },
  { path: '/thinking/', label: '考え方', what: '開発で大事にしていることと、作品や研究から学んだこと' },
  { path: '/projects/mania/', label: '主要作品「まにあう」', what: '利用者の声を聞いて画面を見直した交通アプリ' },
  { path: '/research/', label: '大学の研究', what: '正常な動きだけを学ぶ異常検知AI' },
  { path: '/works/', label: 'ほかの作品', what: '主要5作品とその他の作品' },
  { path: '/about/', label: '経歴とスキル', what: 'これまでの歩み・得意なこと・資格' },
  { path: '/contact/', label: '連絡先', what: 'メールとGitHub' },
];

function nextStep(path) {
  const index = readingRoute.findIndex(step => step.path === path);
  if (index >= 0) return readingRoute[index + 1] ? { ...readingRoute[index + 1], step: index + 2 } : null;
  // Any other work page leads back to the list of works.
  if (path.startsWith('/projects/')) return { path: '/works/', label: '作品一覧', what: 'ほかの作品も見る' };
  return null;
}

function renderNext(path) {
  const next = nextStep(path);
  if (!next) return '';
  const order = next.step ? `<span class="next-step-order">読む順番 ${next.step} / ${readingRoute.length}</span>` : '';
  return `<a class="next-step" href="${next.path}">${order}<span class="next-step-label">次に読むページ</span>
      <strong>${next.label}</strong><small>${next.what}</small><span class="next-step-arrow" aria-hidden="true">→</span></a>`;
}

// Home, after the four featured works: the page to read next, shown large, then the rest side by side.
export function renderNextPages() {
  const [first, ...rest] = ['/thinking/', '/research/', '/works/', '/about/', '/contact/'].map(path => rooms.find(r => r.path === path));
  const lead = readingRoute.find(step => step.path === first.path);
  return `<nav id="next-pages" class="rooms rooms--next paper-width" aria-labelledby="next-pages-title">
    <div class="rooms-heading"><img src="/assets/workshop/guide.webp" width="920" height="885" alt="" loading="lazy">
      <p><span id="next-pages-title">次に見るページ</span></p></div>
    <a class="room-card room-card--feature" href="${first.path}">
      <span class="room-feature-badge">まずはこちら</span>
      <span class="room-medal">${icons[first.key]}</span>
      <span class="room-text"><span class="room-en" lang="en">${first.en}</span><strong>${first.label}</strong><small>${lead.what}</small></span>
      <span class="room-arrow" aria-hidden="true">読む →</span>
    </a>
    <p class="rooms-next-sub">そのほかのページ</p>
    <ul class="room-grid">${rest.map(card).join('')}</ul>
  </nav>`;
}

// Other pages: every room except the one being read, just above the footer.
export function renderRoomFooter(path) {
  const currentPath = path.startsWith('/projects/') ? '' : path;
  return `<nav class="rooms rooms--end paper-width" aria-labelledby="rooms-end-title">
    ${renderNext(path)}
    <h2 id="rooms-end-title" class="rooms-end-title">ほかのページ</h2>
    <ul class="room-grid">${rooms.filter(r => r.path !== currentPath).map(card).join('')}</ul>
  </nav>`;
}
