// 工房の案内: the brass-plaque links that join the separate pages.
// The home page shows them under the message; every other page ends with them,
// so readers can move on after scrolling to the bottom.

// One drawing style for every icon: 24px grid, 1.6px iron line, one brass fill.
const icon = body => `<svg class="room-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const icons = {
  home: icon('<path class="fill" d="M4.5 11.2 12 5l7.5 6.2V19a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1z"/><path d="M3 12.4 12 5l9 7.4M5.5 11v8.5h13V11"/><path d="M10 19.5v-5h4v5"/><circle cx="12" cy="10.6" r="1.3"/>'),
  works: icon('<rect class="fill" x="3.5" y="5" width="17" height="12.5" rx="1.6"/><rect x="3.5" y="5" width="17" height="12.5" rx="1.6"/><path d="M8 20.5h8M12 17.5v3"/><circle cx="12" cy="11.2" r="2.1"/><path d="M12 7.6v1.5M12 13.3v1.5M8.4 11.2h1.5M14.1 11.2h1.5M9.5 8.7l1 1M13.5 12.7l1 1M14.5 8.7l-1 1M10.5 12.7l-1 1"/>'),
  research: icon('<path class="fill" d="M7.6 14.6h8.8l2.6 4.4a1 1 0 0 1-.9 1.5H5.9a1 1 0 0 1-.9-1.5z"/><path d="M9.5 3.5h5M10.3 3.5v6.2L5 19a1 1 0 0 0 .9 1.5h12.2a1 1 0 0 0 .9-1.5l-5.3-9.3V3.5"/><path d="M7.6 14.6h8.8"/><path d="M9 17.6l1.3-1.4 1.4 2 1.6-2.6 1.2 1.6"/>'),
  about: icon('<ellipse class="fill" cx="12" cy="12" rx="7.2" ry="8.6"/><ellipse cx="12" cy="12" rx="7.2" ry="8.6"/><circle cx="12" cy="9.8" r="2.6"/><path d="M7.4 17.4c1-2.4 2.7-3.5 4.6-3.5s3.6 1.1 4.6 3.5"/><path d="M12 1.6v1.8"/>'),
  contact: icon('<rect class="fill" x="3" y="6" width="18" height="12.5" rx="1.4"/><rect x="3" y="6" width="18" height="12.5" rx="1.4"/><path d="m3.6 6.8 8.4 6.4 8.4-6.4"/><circle class="seal" cx="12" cy="13.6" r="2.2"/>'),
};

export const rooms = [
  { path: '/', key: 'home', label: 'トップ', en: 'Top', note: 'Welcomeとメッセージ' },
  { path: '/works/', key: 'works', label: '作品', en: 'Works', note: '主要4作品とその他の作品' },
  { path: '/research/', key: 'research', label: '研究', en: 'Research', note: '異常検知AI（PCRC）' },
  { path: '/about/', key: 'about', label: '経歴とスキル', en: 'About Me', note: '歩み・得意なこと・資格' },
  { path: '/contact/', key: 'contact', label: '連絡先', en: 'Contact', note: 'メールとGitHub' },
];

const card = room => `<li><a class="room-card" href="${room.path}">
      <span class="room-medal">${icons[room.key]}</span>
      <span class="room-text"><span class="room-en" lang="en">${room.en}</span><strong>${room.label}</strong><small>${room.note}</small></span>
      <span class="room-arrow" aria-hidden="true">→</span>
    </a></li>`;

// Home: the four rooms under the message.
export function renderRoomIndex() {
  return `<nav class="rooms rooms--index paper-width" aria-labelledby="rooms-title">
    <div class="rooms-heading"><img src="/assets/workshop/guide.webp" width="920" height="885" alt="" loading="lazy">
      <p><em>つくる、試す、直す。</em><span id="rooms-title">工房の各部屋へどうぞ</span></p></div>
    <ul class="room-grid">${rooms.filter(r => r.path !== '/').map(card).join('')}</ul>
  </nav>`;
}

// Other pages: every room except the one being read, just above the footer.
export function renderRoomFooter(currentPath) {
  return `<nav class="rooms rooms--end paper-width" aria-labelledby="rooms-end-title">
    <h2 id="rooms-end-title" class="rooms-end-title">ほかの部屋へ</h2>
    <ul class="room-grid">${rooms.filter(r => r.path !== currentPath).map(card).join('')}</ul>
  </nav>`;
}
