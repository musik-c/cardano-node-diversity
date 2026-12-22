'use strict';
const movedAnchors = {
  evidence: './conformance/', rows: './conformance/', scenario: './conformance/',
  method: './methodology/', adoption: './methodology/',
  'node-directory': './clients/', 'directory-title': './clients/',
  'operator-guide': './operator-guide/', 'operator-guide-title': './operator-guide/',
  relay: './operator-guide/', mithril: './operator-guide/',
  'mithril-title': './operator-guide/', 'mithril-evidence': './operator-guide/',
  'run-a-node': './app-backends/'
};
function redirectMovedAnchor() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  if (Object.prototype.hasOwnProperty.call(movedAnchors, id)) {
    location.replace(movedAnchors[id] + location.search + location.hash);
  }
}
redirectMovedAnchor();
window.addEventListener('hashchange', redirectMovedAnchor);
