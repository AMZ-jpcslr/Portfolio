// Small switcher shared by the three design candidates.
(() => {
  const here = location.pathname.split('/').filter(Boolean).pop();
  const items = [['a', '案A 駅'], ['b', '案B レトロPC'], ['c', '案C 純喫茶']];
  const nav = document.createElement('nav');
  nav.className = 'picker'; nav.setAttribute('aria-label', 'デザイン候補');
  nav.innerHTML = items.map(([k, label]) => `<a href="/retro/candidates/${k}/"${k === here ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  document.body.append(nav);
})();
