const assert = require('node:assert/strict');
const { waitFor, withLogseq } = require('./cdp.cjs');

async function main(debugLog) {
  if (!debugLog) throw new Error('Usage: node tests/verify.cjs <session DebugLog>');
  await withLogseq(debugLog, async run => {
    await waitFor(() => run("!!document.querySelector('.pv-toolbar-button')"), 'the plugin toolbar');
    await run(`(async () => {
      const sdk = document.querySelector('#logseq-property-visibility_iframe').contentWindow.logseq;
      const page = await sdk.Editor.getPage('Carousel DB fixture');
      if (!page) throw new Error('Restore the Carousel DB fixture before running this test');
      sdk.updateSettings({ propertyNames: 'Original Source\\nNative Source' });
      await sdk.App.pushState('page', { name: page.uuid });
    })()`);
    await waitFor(() => run("document.querySelectorAll('[data-pv-match]').length === 5"), 'the fixture properties');
    const movePointer = ({ x, y }) => run(`(() => {
      const next = document.elementFromPoint(${x}, ${y});
      const previous = window.previousPointer;
      if (next === previous) return;
      previous?.dispatchEvent(new PointerEvent('pointerout', {
        bubbles: true, pointerType: 'mouse', relatedTarget: next,
      }));
      next?.dispatchEvent(new PointerEvent('pointerover', {
        bubbles: true, pointerType: 'mouse', relatedTarget: previous,
      }));
      window.previousPointer = next;
    })()`);
    const wait = () => new Promise(resolve => setTimeout(resolve, 110));
    const clickButton = async () => {
      const current = await run('pvProbe.mode()');
      const next = { show: 'hide', hide: 'hover', hover: 'show' }[current];
      await run("document.querySelector('.pv-toolbar-button').click()");
      await waitFor(() => run('pvProbe.mode() === ' + JSON.stringify(next)), 'mode ' + next);
    };
    await run(`window.pvProbe = {
      rows: () => [...document.querySelectorAll('#main-content-container .ls-page-blocks .property-panel-row[data-property-title]')],
      matches: () => pvProbe.rows().filter(r=>r.hasAttribute('data-pv-match')),
      mode: () => document.documentElement.dataset.pvMode,
      open: () => pvProbe.matches().filter(r=>r.matches(':popover-open')),
      owner: r => r.closest('.swipe-item[blockid]'),
      point: el => {const {left,top,width,height}=el.getBoundingClientRect();return {x:left+width/2,y:top+height/2};},
      state: () => pvProbe.matches().map(r=>getComputedStyle(r).display),
      l: document.querySelector('#logseq-property-visibility_iframe').contentWindow.logseq,
      target: embed => {
        const row = pvProbe.matches().find(r=>r.dataset.propertyTitle==='Original Source' &&
          pvProbe.owner(r).classList.contains('embed-block')===embed &&
          (embed || r.innerText.includes('/outer') || pvProbe.owner(r).innerText.includes('Outer source node')));
        return pvProbe.point(pvProbe.owner(row).querySelector(':scope > .block-main-container .block-content'));
      }
    }; true`);
    for(let i=0;i<2 && await run('pvProbe.mode()')!=='show';i++) await clickButton();
    assert.equal(await run('pvProbe.mode()'),'show');
    assert.deepEqual(await run('pvProbe.state()'),Array(5).fill('grid'));
    await clickButton();
    assert.equal(await run('pvProbe.mode()'),'hide');
    assert.deepEqual(await run('pvProbe.state()'),Array(5).fill('none'));
    assert.equal(await run("getComputedStyle(pvProbe.rows().find(r=>r.dataset.propertyTitle==='Othertestproperty')).display"),'grid');
    await clickButton();
    assert.equal(await run('pvProbe.mode()'),'hover');
    assert.equal(await run('pvProbe.open().length'),0);
    await movePointer(await run('pvProbe.target(false)'));
    assert.deepEqual(await run('pvProbe.open().map(r=>[r.dataset.propertyTitle,pvProbe.owner(r).classList.contains("embed-block")])'),[['Original Source',false]]);
    await movePointer(await run('pvProbe.target(true)'));
    assert.deepEqual(await run('pvProbe.open().map(r=>[r.dataset.propertyTitle,pvProbe.owner(r).classList.contains("embed-block")])'),[['Native Source',true],['Original Source',true]]);
    const edges = await run('pvProbe.open().map(r=>{const s=getComputedStyle(r);return [s.borderTopWidth,s.borderBottomWidth,s.borderTopLeftRadius,s.borderBottomLeftRadius]})');
    assert.deepEqual(edges.map(([top, bottom]) => [top, bottom]), [['1px', '0px'], ['0px', '1px']]);
    assert.equal(edges[0][2], edges[1][3]);
    assert.ok(parseFloat(edges[0][2]) > 0);
    assert.equal(edges[0][3], '0px');
    assert.equal(edges[1][2], '0px');
    const rects = await run('pvProbe.open().map(r=>r.getBoundingClientRect().toJSON())');
    assert.ok(Math.abs(rects[0].bottom-rects[1].top)<1,'popup rows touch');
    for (const url of ['https://example.org/native','https://example.org/embedded']) {
      const pt=await run(`pvProbe.point(pvProbe.open().flatMap(r=>[...r.querySelectorAll('a[href]')]).find(a=>a.href===${JSON.stringify(url)}))`);
      assert.equal(await run(`document.elementFromPoint(${pt.x},${pt.y}).closest('a')?.href`),url);
      await movePointer(pt);
      assert.equal(await run('pvProbe.open().length'),2);
      await run(`document.addEventListener('click',e=>{window.pvClicked=e.target.closest('a')?.href;e.preventDefault();e.stopPropagation();},{capture:true,once:true});true`);
      await run(`document.elementFromPoint(${pt.x}, ${pt.y}).click()`);
      assert.equal(await run('window.pvClicked'),url);
    }
    await run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));true");
    assert.equal(await run('pvProbe.open().length'),0);
    await clickButton();
    assert.deepEqual(await run('pvProbe.state()'),Array(5).fill('grid'));

    const restore = await run('pvProbe.l.settings.propertyNames');
    try {
      await run("pvProbe.l.updateSettings({propertyNames:'\\n \\n'}); true");
      await wait();
      assert.equal(await run('pvProbe.matches().length'),0);
      await clickButton();
      assert.equal(await run('pvProbe.rows().filter(r=>getComputedStyle(r).display==="grid").length'),6);
      await run("pvProbe.l.updateSettings({propertyNames:'native source'}); true");
      await wait();
      assert.equal(await run('pvProbe.matches().length'),0);
    } finally {
      await run(`pvProbe.l.updateSettings({propertyNames:${JSON.stringify(restore)}}); true`);
      await wait();
    }
    assert.equal(await run('pvProbe.matches().length'),5);
    const native = await run("(async()=>{return (await pvProbe.l.Editor.getAllProperties()).find(p=>p.title==='Native Source').uuid;})()");
    try {
      await run(`pvProbe.l.Editor.upsertBlockProperty(${JSON.stringify(native)}, ':logseq.property/hide?', true)`);
      await wait();
      for(let i=0;i<3;i++){
        assert.equal(await run("pvProbe.rows().filter(r=>r.dataset.propertyTitle==='Native Source').length"),0);
        await clickButton();
      }
      assert.equal(await run(`(async()=>{const p=await pvProbe.l.Editor.getBlock(${JSON.stringify(native)});return p.properties[':logseq.property/hide?'];})()`),true);
    } finally {
      await run(`pvProbe.l.Editor.upsertBlockProperty(${JSON.stringify(native)}, ':logseq.property/hide?', false)`);
      await wait();
    }
    console.log('PASS: native and plugin properties, three states, unselected row, Node embed ownership, two clickable popup rows, live settings, case sensitivity, and Hide by default');
  });
}

main(process.argv[2]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
