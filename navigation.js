'use strict';
function openLinkedGuide() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); }
  catch { return; }
  const target = document.getElementById(id);
  if (!target) return;
  let inGuide = false;
  for (let node = target.parentElement; node; node = node.parentElement) {
    if (node.tagName === 'DETAILS') {
      node.open = true;
      inGuide = true;
    }
  }
  if (inGuide) requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
}
openLinkedGuide();
window.addEventListener('hashchange',openLinkedGuide);

// Hashchange does not fire when a visitor reuses a link to the current section.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) openLinkedGuide();
});
