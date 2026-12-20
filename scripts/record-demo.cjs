const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { waitFor, withLogseq } = require('../tests/cdp.cjs');

const width = 900;
const height = 340;
const encoder = String.raw`
import base64, io, json, sys
from PIL import Image, ImageDraw, ImageFont

frames = []
durations = []
font = ImageFont.load_default(size=20)
for frame in json.load(sys.stdin):
    image = Image.open(io.BytesIO(base64.b64decode(frame["png"]))).convert("RGB")
    draw = ImageDraw.Draw(image)
    x, y = 24, image.height - 44
    draw.rounded_rectangle((x, y, x + 125, y + 32), radius=8, fill="#081c21")
    draw.text((x + 12, y + 16), frame["label"], font=font, anchor="lm", fill="#eaf5f2")
    x, y = frame["point"]["x"], frame["point"]["y"]
    draw.ellipse((x-13, y-13, x+13, y+13), outline="#85e4d2", width=2)
    frames.append(image)
    durations.append(frame["duration"])
frames[0].save(sys.argv[1], save_all=True, append_images=frames[1:],
               duration=durations, loop=0, disposal=2)
`;

async function main(debugLog) {
  assert(debugLog, 'Usage: node scripts/record-demo.cjs <isolated session DebugLog>');
  const session = path.dirname(path.resolve(debugLog));
  assert(fs.existsSync(path.join(session, 'launch.json')), 'Use a logseq-test-env session');
  const frames = [];
  await withLogseq(debugLog, async (evaluate, send) => {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: 600, deviceScaleFactor: 1, mobile: false,
    });
    try {
      await waitFor(() => evaluate("!!document.querySelector('.pv-toolbar-button')"), 'the plugin toolbar');
      await evaluate(`(async () => {
        const sdk = document.querySelector('#logseq-property-visibility_iframe').contentWindow.logseq;
        const page = await sdk.Editor.getPage('Carousel DB fixture');
        if (!page) throw new Error('Import tests/fixtures/Demo.zip and open the imported graph first');
        sdk.updateSettings({ propertyNames: 'Original Source\\nNative Source' });
        await sdk.App.pushState('page', { name: page.uuid });
      })()`);
      const owner = await waitFor(() => evaluate(`document.querySelector(
        '.ls-page-blocks .swipe-item:not(.embed-block)[blockid]:has([data-pv-match] a[href="https://example.org/embedded"])'
      )?.getAttribute('blockid')`), 'the source node');
      const selector = `.ls-page-blocks .swipe-item[blockid=${JSON.stringify(owner)}]:not(.embed-block)`;
      const query = JSON.stringify(selector);
      await evaluate(`(() => {
        const style = document.createElement('style');
        style.id = 'pv-demo-crop';
        style.textContent = ${JSON.stringify(`.ls-page-blocks .swipe-item[blockid]:not(${selector}, ${selector} *) { visibility: hidden; }`)};
        document.head.append(style);
      })()`);

      async function point(selector) {
        return evaluate(`(() => {
          const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
          return { x: Math.round(r.left + Math.min(60, r.width / 2)), y: Math.round(r.top + r.height / 2) };
        })()`);
      }
      const toolbar = await point('.pv-toolbar-button');
      const target = () => point(selector + ' .block-content');
      const mode = () => evaluate('document.documentElement.dataset.pvMode');
      const move = position => send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...position });
      async function nextMode(expected) {
        await move(toolbar);
        await evaluate("document.querySelector('.pv-toolbar-button').click()");
        await waitFor(async () => await mode() === expected, expected + ' mode');
      }
      async function capture(label, position, duration, display) {
        const rows = await waitFor(() => evaluate(`(() => {
          const block = document.querySelector(${query});
          const rows = [...block.querySelectorAll('[data-pv-match]')];
          if (rows.length !== 2) return false;
          return rows.map(row => ({
            display: getComputedStyle(row).display,
            open: row.matches(':popover-open'),
            bottom: row.getBoundingClientRect().bottom,
          }));
        })()`), 'both selected properties');
        assert(rows.every(row => display === 'popup' ? row.open : !row.open && row.display === display));
        assert(rows.every(row => row.bottom <= height), 'Property rows must fit inside the recording');
        await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))');
        const { data } = await send('Page.captureScreenshot', {
          format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 },
        });
        frames.push({ png: data, label, point: position, duration });
      }

      const current = await mode();
      if (current === 'hide') await nextMode('hover');
      if (current !== 'show') await nextMode('show');
      await move(toolbar);
      await capture('Show', toolbar, 1800, 'grid');
      await nextMode('hide');
      await capture('Hide', toolbar, 1800, 'none');
      await nextMode('hover');
      await capture('On hover', toolbar, 900, 'none');
      const nodePoint = await target();
      await move(nodePoint);
      await waitFor(() => evaluate(`document.querySelector(${query}).querySelectorAll(':popover-open').length === 2`),
        'the selected node’s hover popup');
      await capture('On hover', nodePoint, 2400, 'popup');
      await nextMode('show');
    } finally {
      await evaluate("document.querySelector('#pv-demo-crop')?.remove()");
      await send('Emulation.clearDeviceMetricsOverride');
    }
  });

  const output = path.resolve(__dirname, '../demo.gif');
  const result = spawnSync('python', ['-c', encoder, output], {
    encoding: 'utf8', input: JSON.stringify(frames),
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr);
  console.log('Recorded ' + output);
}

main(process.argv[2]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
