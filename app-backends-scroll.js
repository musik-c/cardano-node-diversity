'use strict';

(() => {
  const tablebox = document.querySelector('.app-guide .tablebox');
  const table = tablebox?.querySelector('.app-matrix');
  if (!tablebox || !table) return;

  const topScrollbar = document.createElement('div');
  topScrollbar.className = 'app-scrollbar-top';
  topScrollbar.setAttribute('aria-hidden', 'true');

  const spacer = document.createElement('div');
  topScrollbar.append(spacer);

  const scrollShell = document.createElement('div');
  scrollShell.className = 'app-table-scroll-shell';
  tablebox.before(scrollShell);
  scrollShell.append(topScrollbar, tablebox);

  let syncing = false;

  const updateWidth = () => {
    spacer.style.width = `${table.scrollWidth}px`;
    topScrollbar.hidden = table.scrollWidth <= tablebox.clientWidth;
  };

  const syncScroll = (source, target) => {
    if (syncing) return;
    syncing = true;
    target.scrollLeft = source.scrollLeft;
    requestAnimationFrame(() => {
      syncing = false;
    });
  };

  topScrollbar.addEventListener('scroll', () => syncScroll(topScrollbar, tablebox));
  tablebox.addEventListener('scroll', () => syncScroll(tablebox, topScrollbar));

  const resizeObserver = new ResizeObserver(updateWidth);
  resizeObserver.observe(tablebox);
  resizeObserver.observe(table);
  updateWidth();
})();
