'use strict';

(() => {
  const ROOT = new URL('.', document.currentScript.src).pathname;

  function updateHomeTab() {
    if (location.pathname !== ROOT && location.pathname !== `${ROOT}index.html`) return;
    const nav = document.querySelector('.site-top nav');
    if (!nav) return;
    const section = location.hash === '#get-started' ? '#get-started' : '#producer-signals';
    for (const link of nav.querySelectorAll('a')) {
      link.removeAttribute('aria-current');
      if (link.hash === section) link.setAttribute('aria-current', 'page');
    }
  }

  function revisionLink(item) {
    return item.kind === 'commit'
      ? `https://github.com/${item.repo}/commit/${item.latest}`
      : `https://github.com/${item.repo}/releases/tag/${item.latest}`;
  }

  function revisionLabel(item) {
    return item.kind === 'commit' ? `${item.name} commit ${item.latest.slice(0, 7)}` : `${item.name} ${item.latest}`;
  }

  function releaseScope() {
    if (location.pathname.includes('/operator-guide/')) return 'operator';
    if (location.pathname.includes('/app-backends/')) return 'apps';
    return null;
  }

  async function showReleaseFreshness() {
    const scope = releaseScope();
    if (!scope) return;
    try {
      const response = await fetch(`${ROOT}data/release-freshness.json`, { cache: 'no-cache', credentials: 'omit' });
      if (!response.ok) return;
      const data = await response.json();
      const newer = data.items.filter(item => item.scopes.includes(scope) && item.latest && item.latest !== item.reviewed);
      if (!newer.length) return;
      const note = document.createElement('aside');
      note.className = `note release-freshness${scope === 'operator' ? ' wrap' : ''}`;
      note.setAttribute('role', 'status');
      const title = document.createElement('strong');
      title.textContent = 'Newer source revisions are available. ';
      note.append(title, document.createTextNode('The comparison remains tied to the reviewed releases and commits until their documentation is verified: '));
      newer.forEach((item, index) => {
        if (index) note.append(document.createTextNode(', '));
        const link = document.createElement('a');
        link.href = revisionLink(item);
        link.textContent = revisionLabel(item);
        note.append(link);
      });
      note.append(document.createTextNode('.'));
      document.querySelector('main')?.append(note);
    } catch {
      // Freshness is advisory; reviewed content remains usable when the check file is unavailable.
    }
  }

  updateHomeTab();
  window.addEventListener('hashchange', updateHomeTab);
  showReleaseFreshness();
})();
