(() => {
  const select = document.getElementById('producer-network');
  const status = document.getElementById('producer-network-announcement');
  const epochContext = document.getElementById('producer-epoch-context');
  const panels = Array.from(document.querySelectorAll('[data-producer-network]'));
  if (!select || !status || !epochContext || !panels.length) return;
  const fromLocation = () => new URL(location.href).searchParams.get('network') || 'mainnet';

  const classFor = label => {
    if (label === 'Unknown') return 'unknown';
    if (label.startsWith('Cardano node')) return 'cardano';
    if (label.startsWith('Amaru')) return 'amaru';
    if (label.startsWith('Dingo')) return 'dingo';
    if (label.startsWith('Bean')) return 'bean';
    if (label.startsWith('Gerolamo')) return 'gerolamo';
    if (label.startsWith('Scarab')) return 'scarab';
    if (label.startsWith('TSUNAGI')) return 'tsunagi';
    return 'other';
  };

  for (const panel of panels) {
    const table = panel.querySelector('.producer-table');
    if (!table) continue;
    const wrap = table.closest('.tablebox');
    const items = Array.from(table.tBodies[0].rows).map(row => {
      const meter = row.querySelector('meter');
      const title = row.cells[0].firstChild.textContent.trim();
      return { title, part: meter.value, total: meter.max, share: row.cells[3].textContent.trim() };
    });
    const total = items[0]?.total;
    if (!wrap || !total || items.some(x => x.total !== total || x.part < 0) || items.reduce((sum, x) => sum + x.part, 0) !== total) continue;
    const figure = document.createElement('div');
    figure.className = 'producer-overview';
    figure.setAttribute('aria-hidden', 'true'); // Full text equivalent is in the table immediately below.
    const bar = document.createElement('div');
    bar.className = 'producer-share-bar';
    const legend = document.createElement('ul');
    legend.className = 'producer-legend';
    for (const item of items) {
      const color = classFor(item.title);
      if (item.part > 0) {
        const segment = document.createElement('span');
        segment.className = 'producer-swatch ' + color;
        segment.style.flexGrow = String(item.part);
        segment.title = item.title + ': ' + item.share;
        bar.append(segment);
      }
      const li = document.createElement('li');
      const swatch = document.createElement('span');
      swatch.className = 'producer-swatch ' + color;
      const count = document.createElement('strong');
      count.textContent = item.share;
      li.append(swatch, document.createTextNode(item.title + ' '), count);
      legend.append(li);
    }
    figure.append(bar, legend);
    wrap.before(figure);
  }

  const render = (network, announce = false) => {
    if (!panels.some(panel => panel.dataset.producerNetwork === network)) network = 'mainnet';
    select.value = network;
    for (const panel of panels) panel.hidden = panel.dataset.producerNetwork !== network;
    const panel = panels.find(p => !p.hidden);
    const caption = panel.querySelector('.relaybar .label')?.textContent?.trim() || '';
    epochContext.textContent = caption.includes(' · COMPLETE EPOCH ') ? caption.slice(caption.indexOf('COMPLETE EPOCH ')) : caption;
    if (announce) status.textContent = 'Showing block production for ' + select.selectedOptions[0].textContent + '. ' + epochContext.textContent;
  };
  render(fromLocation());
  select.closest('.network-control').hidden = false;
  document.getElementById('producer-signals').classList.add('network-enhanced');
  select.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('network', select.value);
    history.replaceState(history.state, '', url);
    render(select.value, true);
  });
  window.addEventListener('popstate', () => render(fromLocation()));
})();
