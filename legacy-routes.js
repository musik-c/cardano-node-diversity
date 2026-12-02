'use strict';
const movedAnchors = {
  evidence: '/cardano-node-diversity/conformance/', rows: '/cardano-node-diversity/conformance/', scenario: '/cardano-node-diversity/conformance/',
  method: '/cardano-node-diversity/methodology/', adoption: '/cardano-node-diversity/methodology/',
  'node-directory': '/cardano-node-diversity/clients/', 'directory-title': '/cardano-node-diversity/clients/',
  'operator-guide': '/cardano-node-diversity/operator-guide/', 'operator-guide-title': '/cardano-node-diversity/operator-guide/',
  relay: '/cardano-node-diversity/operator-guide/', mithril: '/cardano-node-diversity/operator-guide/',
  'mithril-title': '/cardano-node-diversity/operator-guide/', 'mithril-evidence': '/cardano-node-diversity/operator-guide/',
  'run-a-node': '/cardano-node-diversity/app-backends/'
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
