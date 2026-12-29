'use strict';

(() => {
  const DATA_URL = new URL('data/producer-signals.json', document.currentScript.src);
  const select = document.getElementById('producer-network');
  const status = document.getElementById('producer-network-announcement');
  const epochContext = document.getElementById('producer-epoch-context');
  const panels = document.getElementById('producer-network-panels');
  if (!select || !status || !epochContext || !panels) return;

  const number = new Intl.NumberFormat('en-US');
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  let networks = [];

  const element = (tag, options = {}) => {
    const node = document.createElement(tag);
    if (options.className) node.className = options.className;
    if (options.text !== undefined) node.textContent = options.text;
    for (const [name, value] of Object.entries(options.attributes || {})) node.setAttribute(name, value);
    return node;
  };

  const swatchFor = group => {
    const key = `${group.name || ''} ${group.id || ''}`.toLowerCase();
    for (const known of ['amaru', 'dingo', 'bean', 'gerolamo', 'scarab', 'tsunagi', 'tonic']) {
      if (key.includes(known)) return known;
    }
    if (group.legacy || key.includes('cardano')) return 'cardano';
    return group.unknownImpl ? 'unknown' : 'other';
  };

  const validNetwork = network => {
    if (!network || typeof network.id !== 'string' || !Number.isSafeInteger(network.epoch)) return false;
    if (!Number.isSafeInteger(network.total) || network.total < 1 || !Array.isArray(network.groups)) return false;
    const ids = new Set();
    let total = 0;
    for (const group of network.groups) {
      if (!group.id || ids.has(group.id) || !Number.isSafeInteger(group.count) || group.count < 0) return false;
      ids.add(group.id);
      total += group.count;
    }
    return total === network.total;
  };

  const date = value => new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(value));
  const share = (count, total) => percent.format(count / total);

  const addOverview = (parent, network) => {
    const overview = element('div', { className: 'producer-overview', attributes: { 'aria-hidden': 'true' } });
    const bar = element('div', { className: 'producer-share-bar' });
    const legend = element('ul', { className: 'producer-legend' });
    for (const group of network.groups) {
      const color = swatchFor(group);
      if (group.count > 0) {
        const segment = element('span', { className: `producer-swatch ${color}` });
        segment.style.flexGrow = String(group.count);
        segment.title = `${group.name}: ${share(group.count, network.total)}`;
        bar.append(segment);
      }
      const item = element('li');
      item.append(
        element('span', { className: `producer-swatch ${color}` }),
        document.createTextNode(`${group.name} `),
        element('strong', { text: share(group.count, network.total) }),
      );
      legend.append(item);
    }
    overview.append(bar, legend);
    parent.append(overview);
  };

  const addTable = (parent, network) => {
    const showExamples = network.groups.some(group => Number.isSafeInteger(group.exampleBlock));
    const box = element('div', {
      className: 'tablebox',
      attributes: { tabindex: '0', role: 'region', 'aria-label': 'Blocks by producer client' },
    });
    const table = element('table', { className: 'producer-table' });
    const head = table.createTHead().insertRow();
    for (const label of ['Header attribution', 'Share of all blocks', 'Blocks', 'Share']) {
      head.append(element('th', { text: label, attributes: { scope: 'col' } }));
    }
    if (showExamples) head.append(element('th', { text: 'Example', attributes: { scope: 'col' } }));

    const body = table.createTBody();
    for (const group of network.groups) {
      const row = body.insertRow();
      const heading = element('th', { attributes: { scope: 'row' } });
      heading.append(document.createTextNode(group.name));
      heading.append(element('small', {
        text: group.legacy ? 'Legacy minor/tag values 0–15' : `Header ID ${group.implId}`,
      }));
      row.append(heading);

      const barCell = row.insertCell();
      barCell.className = 'producer-bar';
      barCell.append(element('meter', {
        attributes: {
          min: '0',
          max: String(network.total),
          value: String(group.count),
          'aria-label': `${group.name}: ${share(group.count, network.total)} of all blocks`,
        },
      }));
      for (const value of [number.format(group.count), share(group.count, network.total)]) {
        const cell = row.insertCell();
        cell.className = 'count';
        cell.textContent = value;
      }
      if (showExamples) {
        const cell = row.insertCell();
        if (group.href && Number.isSafeInteger(group.exampleBlock)) {
          const link = element('a', { text: `Block ${number.format(group.exampleBlock)}` });
          link.href = group.href;
          cell.append(link);
        }
      }
    }
    box.append(table);
    parent.append(box);
  };

  const addMethod = (parent, network) => {
    const details = element('details', { className: 'producer-method' });
    details.append(element('summary', { text: 'How this was measured' }));
    const counts = element('p');
    const explorer = element('a', { text: 'KleioScan' });
    explorer.href = `https://kleioscan.com/#/${network.id}/nodes`;
    counts.append(
      document.createTextNode('Counts come from '), explorer,
      document.createTextNode(' for the most recently completed epoch. Values 0–15 are grouped as legacy Cardano node values. Example links are included only when the returned header matches its group.'),
    );
    const registry = element('p');
    const registryLink = element('a', { text: 'CIP-0203 registry' });
    registryLink.href = 'https://github.com/cardano-foundation/CIPs/blob/master/CIP-0203/registry.json';
    registry.append(
      document.createTextNode('Client names come from the '), registryLink,
      document.createTextNode('. Header identifiers are voluntary and self-reported; they do not prove which software produced a block, count relays or measure stake share.'),
    );
    const source = element('p');
    const sourceLink = element('a', { text: 'Open the source response' });
    sourceLink.href = `https://kleioscan.com/api/${network.id}/nodes?epoch=${network.epoch}`;
    source.append(sourceLink);
    details.append(counts, registry, source);
    parent.append(details);
  };

  const render = (networkId, announce = false) => {
    const network = networks.find(item => item.id === networkId) || networks[0];
    if (!network) return;
    select.value = network.id;
    const epochLabel = `${network.label.toUpperCase()} · COMPLETE EPOCH ${number.format(network.epoch)}`;
    epochContext.textContent = `COMPLETE EPOCH ${number.format(network.epoch)}`;
    const panel = element('div', { className: 'panel producer-panel' });
    const toolbar = element('div', { className: 'toolbar relaybar' });
    toolbar.append(
      element('strong', { text: `${number.format(network.total)} blocks counted` }),
      element('span', { className: 'label', text: epochLabel }),
    );
    panel.append(toolbar);
    const context = element('p', { className: 'relay-context' });
    context.append(document.createTextNode(`${date(network.startTime)} to ${date(network.endTime)} (UTC). Most recently completed epoch.`));
    if (Number.isSafeInteger(network.startHeight) && Number.isSafeInteger(network.endHeight)) {
      context.append(element('br'), document.createTextNode(`Block heights ${number.format(network.startHeight)} through ${number.format(network.endHeight)}, inclusive.`));
    }
    if (network.leiosScope) context.append(element('br'), document.createTextNode('This view does not measure Leios endorsement activity.'));
    panel.append(context);
    addOverview(panel, network);
    addTable(panel, network);
    addMethod(panel, network);
    panels.replaceChildren(panel);

    if (network.id === 'mainnet') {
      document.getElementById('mainnet-snapshot-count').textContent = `${number.format(network.total)} blocks`;
      document.getElementById('mainnet-snapshot-clients').textContent = `${network.groups.length} producer client groups shown`;
      document.getElementById('mainnet-snapshot-epoch').textContent = `Complete epoch ${number.format(network.epoch)}`;
    }
    if (announce) status.textContent = `Showing block production for ${network.label}. Complete epoch ${number.format(network.epoch)}.`;
  };

  const requestedNetwork = () => new URL(location.href).searchParams.get('network') || 'mainnet';
  fetch(DATA_URL, { cache: 'no-cache', credentials: 'omit' })
    .then(response => {
      if (!response.ok) throw new Error(`Producer data returned ${response.status}`);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data.networks) || !data.networks.every(validNetwork)) throw new Error('Invalid producer data');
      networks = data.networks;
      select.replaceChildren(...networks.map(network => new Option(network.label, network.id)));
      render(requestedNetwork());
      select.closest('.network-control').hidden = false;
      document.getElementById('producer-signals').classList.add('network-enhanced');
      select.addEventListener('change', () => {
        const url = new URL(location.href);
        url.searchParams.set('network', select.value);
        history.replaceState(history.state, '', `${url.pathname}${url.search}#producer-signals`);
        render(select.value, true);
      });
      window.addEventListener('popstate', () => render(requestedNetwork()));
    })
    .catch(() => {
      // The verified Mainnet HTML remains visible when the checked data file cannot load.
    });
})();
