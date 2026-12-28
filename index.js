const setting = 'propertyNames';
const modes = [
  { id: 'show', label: 'Show', icon: 'eye' },
  { id: 'hide', label: 'Hide', icon: 'eye-off' },
  { id: 'hover', label: 'On hover', icon: 'eye-search' },
];

logseq.useSettingsSchema([{
  key: setting,
  type: 'string',
  inputAs: 'textarea',
  default: '',
  title: 'Property names',
  description: 'One exact display name per line. Matching names share one visibility mode.',
}]);

const outliner = '#main-content-container .ls-page-blocks';
const node = '.ls-block[blockid].swipe-item';
const ownRow = '> .ls-block-content-indent > .ls-block-properties > .properties-panel > * > .property-panel-row[data-property-title]';
const eligibleRow = outliner + ' ' + node + ' ' + ownRow;
const rowCandidate = '.property-panel-row[data-property-title], [data-pv-match]';

const styles = `
  .pv-toolbar-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    font-size: 18px;
    line-height: 1;
  }
  html:is([data-pv-mode="hide"], [data-pv-mode="hover"]) ${eligibleRow}[data-pv-match]:not(:popover-open) {
    display: none;
  }
  /* Keep the popup anchor, but collapse theme styling when no inline rows remain. */
  html:is([data-pv-mode="hide"], [data-pv-mode="hover"]) ${outliner} ${node}
    > .ls-block-content-indent > .ls-block-properties:has(> .properties-panel > * > .property-panel-row[data-pv-match]):not(:has(> .properties-panel > * > .property-panel-row:not([data-pv-match]))) {
    background: none;
    padding: 0;
  }
  html:is([data-pv-mode="hide"], [data-pv-mode="hover"]) ${outliner} ${node}:has(${ownRow}[data-pv-match]) > .block-main-container::after {
    content: ".";
    flex: none;
    align-self: center;
    margin-inline-start: auto;
    padding-inline-end: var(--spacing);
    font-weight: bold;
    color: var(--ls-secondary-text-color, currentColor);
  }
  html[data-pv-mode="hover"] {
    --pv-popup-radius: max(0px, calc(var(--radius, 0.5rem) - 2px));
  }
  .pv-popup-shadow:popover-open {
    position: fixed;
    inset: auto;
    margin: 0;
    border: 0;
    padding: 0;
    border-radius: var(--pv-popup-radius);
    background: transparent;
    pointer-events: none;
  }
  .pv-popup-shadow::backdrop { pointer-events: none; }
  html[data-pv-mode="hover"] ${eligibleRow}[data-pv-match]:popover-open {
    --pv-popup-padding: calc(var(--spacing, 0.25rem) * 2);
    position: fixed;
    inset: var(--pv-top, 0) auto auto var(--pv-left, 0);
    margin: 0;
    display: grid;
    grid-template-columns: fit-content(40%) minmax(0, 1fr);
    align-items: center;
    box-sizing: border-box;
    width: var(--pv-width);
    max-height: var(--pv-row-max-height, calc(100vh - 16px));
    overflow: auto;
    padding: var(--pv-popup-padding);
    border: 1px solid hsl(var(--border));
    border-radius: var(--pv-popup-radius);
    background-color: hsl(var(--popover));
    color: hsl(var(--popover-foreground));
  }
  html[data-pv-mode="hover"] ${eligibleRow}[data-pv-group-edge]:popover-open {
    align-items: start;
    padding-block: 0;
    border-radius: 0;
    border-block-width: 0;
  }
  html[data-pv-mode="hover"] ${eligibleRow}[data-pv-group-edge="first"]:popover-open {
    padding-block-start: var(--pv-popup-padding);
    border-block-start-width: 1px;
    border-start-start-radius: var(--pv-popup-radius);
    border-start-end-radius: var(--pv-popup-radius);
  }
  html[data-pv-mode="hover"] ${eligibleRow}[data-pv-group-edge="last"]:popover-open {
    padding-block-end: var(--pv-popup-padding);
    border-block-end-width: 1px;
    border-end-start-radius: var(--pv-popup-radius);
    border-end-end-radius: var(--pv-popup-radius);
  }
  [data-pv-match]:popover-open::backdrop { pointer-events: none; }
`;

function readNames(value) {
  return new Set(typeof value === 'string' ? value.split(/\r?\n/).map(line => line.trim()).filter(Boolean) : []);
}

function contentWidth(field) {
  const doc = field.ownerDocument;
  const left = field.getBoundingClientRect().left;
  let right = left;
  const text = doc.createTreeWalker(field, doc.defaultView.NodeFilter.SHOW_TEXT);
  const range = doc.createRange();
  for (let item = text.nextNode(); item; item = text.nextNode()) {
    range.selectNodeContents(item);
    for (const rect of range.getClientRects()) right = Math.max(right, rect.right);
  }
  for (const item of field.querySelectorAll('img, svg, input, select, textarea, button, video, audio, canvas')) {
    const rect = item.getBoundingClientRect();
    if (rect.width) right = Math.max(right, rect.right);
  }
  return right - left;
}

function fitPopupWidth(rows, limit) {
  const sizes = rows.map(row => {
    const fields = [...row.children].map(contentWidth);
    const style = row.ownerDocument.defaultView.getComputedStyle(row);
    const edge = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth', 'columnGap']
      .reduce((total, key) => total + (parseFloat(style[key]) || 0), 0);
    return {
      height: row.scrollHeight,
      width: fields.length === 2 && fields.every(Boolean) ? fields[0] + fields[1] + edge : limit,
    };
  });
  const minimum = Math.ceil(Math.max(...sizes.map(size => size.width))) + 2;
  // Increase the measured width if a native control adds padding or introduces another line.
  for (let width = minimum, step = 8; width < limit; width += step, step *= 2) {
    for (const row of rows) row.style.setProperty('--pv-width', width + 'px');
    const wrapsMore = rows.some((row, i) => row.scrollHeight > sizes[i].height || row.scrollWidth > row.clientWidth + 1);
    if (!wrapsMore) return width;
  }
  for (const row of rows) row.style.setProperty('--pv-width', limit + 'px');
  return limit;
}

async function main() {
  if (!(await logseq.App.checkCurrentIsDbGraph()) || !top.HTMLElement.prototype.showPopover) return;

  const doc = top.document;
  const root = doc.documentElement;
  const events = new top.AbortController();
  const options = { signal: events.signal };
  let names = new Set();
  let modeIndex = Math.max(0, modes.findIndex(mode => mode.id === logseq.settings?.visibilityMode));
  let activeNode;
  let openRows = [];
  let popupShadow;
  let closeTimer;

  function closePopup() {
    clearTimeout(closeTimer);
    for (const row of openRows) {
      if (row.matches(':popover-open')) row.hidePopover();
      row.removeAttribute('popover');
      row.removeAttribute('data-pv-group-edge');
      for (const name of ['--pv-top', '--pv-left', '--pv-row-max-height', '--pv-width']) {
        row.style.removeProperty(name);
      }
    }
    popupShadow?.remove();
    popupShadow = undefined;
    activeNode = undefined;
    openRows = [];
  }

  function markRow(row) {
    row.toggleAttribute('data-pv-match', names.has(row.dataset.propertyTitle) && row.matches(eligibleRow));
  }

  function updateNames(settings) {
    closePopup();
    names = readNames(settings?.[setting]);
    doc.querySelectorAll(rowCandidate).forEach(markRow);
  }

  function renderButton() {
    const mode = modes[modeIndex];
    root.setAttribute('data-pv-mode', mode.id);
    const label = 'Properties: ' + mode.label;
    logseq.App.registerUIItem('toolbar', {
      key: 'property-visibility-mode',
      template: `<button type="button" class="button pv-toolbar-button" title="${label}" aria-label="${label}" data-on-click="cycle"><i class="ti ti-${mode.icon}" aria-hidden="true"></i></button>`,
    });
  }

  function cycle() {
    closePopup();
    modeIndex = (modeIndex + 1) % modes.length;
    renderButton();
    logseq.updateSettings({ visibilityMode: modes[modeIndex].id });
  }

  function showPopup(owner, rows) {
    const anchor = rows[0].closest('.ls-block-properties').getBoundingClientRect();
    const editor = owner.closest('.cp__sidebar-main-content, #main-content-container').getBoundingClientRect();
    const title = owner.querySelector(':scope > .block-main-container');
    const left = Math.max(0, editor.left) + 8;
    const right = Math.min(top.innerWidth, editor.right) - 8;
    const widthLimit = Math.floor(right - left);
    if (widthLimit <= 0) return;
    const heightLimit = Math.floor((top.innerHeight - 16) / rows.length);

    activeNode = owner;
    openRows = rows;
    // Add the shadow before the rows so that it sits behind their shared frame.
    popupShadow = doc.createElement('div');
    popupShadow.className = 'pv-popup-shadow shadow-md';
    popupShadow.setAttribute('popover', 'manual');
    popupShadow.setAttribute('aria-hidden', 'true');
    doc.body.append(popupShadow);
    popupShadow.showPopover();
    // Join the painted edges while keeping each native row in its original DOM position.
    if (rows.length > 1) {
      for (const row of rows) row.setAttribute('data-pv-group-edge', 'middle');
      rows[0].setAttribute('data-pv-group-edge', 'first');
      rows[rows.length - 1].setAttribute('data-pv-group-edge', 'last');
    }
    for (const row of rows) {
      row.setAttribute('popover', 'manual');
      row.style.setProperty('--pv-row-max-height', heightLimit + 'px');
      row.style.setProperty('--pv-width', widthLimit + 'px');
      row.showPopover();
    }
    const width = fitPopupWidth(rows, widthLimit);
    const stackHeight = rows.reduce((height, row) => height + row.getBoundingClientRect().height, 0);

    const below = anchor.top - 1;
    const above = (title?.getBoundingClientRect().top ?? below) - stackHeight + 1;
    const preferred = below + stackHeight > top.innerHeight - 8 && above >= 8 ? above : below;
    let y = Math.max(8, Math.min(preferred, top.innerHeight - 8 - stackHeight));
    const x = Math.max(left, Math.min(anchor.left, right - width));
    Object.assign(popupShadow.style, { top: y + 'px', left: x + 'px', width: width + 'px', height: stackHeight + 'px' });
    for (const row of rows) {
      row.style.setProperty('--pv-top', y + 'px');
      row.style.setProperty('--pv-left', x + 'px');
      y += row.getBoundingClientRect().height;
    }
  }

  function trackPointer(event) {
    if (modes[modeIndex].id !== 'hover' || event.pointerType === 'touch') return;
    clearTimeout(closeTimer);
    const target = event.target;
    if (openRows.some(row => row.contains(target))) return;
    const owner = target.closest?.(node);
    if (owner === activeNode && owner) return;
    const rows = owner?.closest(outliner) ?
      [...owner.querySelectorAll(':scope ' + ownRow + '[data-pv-match]:not([popover])')] : [];

    if (rows.length) {
      closePopup();
      showPopup(owner, rows);
    } else if (openRows.length) {
      closeTimer = setTimeout(closePopup, 120);
    }
  }

  const observer = new top.MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') markRow(record.target);
      for (const added of record.addedNodes) {
        if (added.nodeType !== 1) continue;
        if (added.matches(rowCandidate)) markRow(added);
        added.querySelectorAll(rowCandidate).forEach(markRow);
      }
    }
    if (openRows.some(row => !row.isConnected || !row.hasAttribute('data-pv-match'))) closePopup();
  });
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-property-title'] });

  logseq.provideStyle({ key: 'property-visibility', style: styles });
  logseq.provideModel({ cycle });
  updateNames(logseq.settings);
  renderButton();
  const stopSettings = logseq.onSettingsChanged((next, previous) => {
    if (next?.[setting] !== previous?.[setting]) updateNames(next);
  });

  doc.addEventListener('pointerover', trackPointer, options);
  doc.addEventListener('pointerout', event => {
    if (!event.relatedTarget) closePopup();
  }, options);
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePopup();
  }, options);
  doc.addEventListener('scroll', event => {
    if (openRows.length && !openRows.some(row => row.contains(event.target))) closePopup();
  }, { ...options, capture: true });
  top.addEventListener('resize', closePopup, options);

  logseq.beforeunload(async () => {
    stopSettings();
    observer.disconnect();
    events.abort();
    closePopup();
    root.removeAttribute('data-pv-mode');
    doc.querySelectorAll('[data-pv-match]').forEach(row => row.removeAttribute('data-pv-match'));
  });
}

logseq.ready(main).catch(console.error);
