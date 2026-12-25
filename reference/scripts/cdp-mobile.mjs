import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const browser = process.argv[2] || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const url = process.argv[3] || 'http://127.0.0.1:5173/?t=4&paused=1';
const outFull = resolve(process.argv[4] || 'docs/screenshot-mobile.png');
const outFold = resolve(process.argv[5] || 'docs/screenshot-mobile-fold.png');
const width = Number(process.argv[6] || 390);
const height = Number(process.argv[7] || 844);
const port = 9223;
const profile = join(tmpdir(), `kestrel-cdp-mobile-${Date.now()}`);

mkdirSync(dirname(outFull), { recursive: true });
mkdirSync(dirname(outFold), { recursive: true });

const child = spawn(
  browser,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=800,1200',
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForTarget() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === 'page');
      if (page?.webSocketDebuggerUrl) return page;
    } catch {
      // not ready yet
    }
    await sleep(250);
  }
  throw new Error('CDP target not found');
}

const target = await waitForTarget();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (!message.id || !pending.has(message.id)) return;
  const { resolve, reject } = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) reject(new Error(message.error.message));
  else resolve(message.result);
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 1,
  mobile: width <= 680,
});
await send('Page.navigate', { url });
await sleep(3000);

const layout = await send('Page.getLayoutMetrics');
const contentSize = layout.cssContentSize ?? layout.contentSize;
const metrics = await send('Runtime.evaluate', {
  expression: `JSON.stringify({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    offenders: Array.from(document.querySelectorAll('*'))
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, id: el.id, cls: typeof el.className === 'string' ? el.className : '', left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
      })
      .filter((item) => item.right > window.innerWidth + 1 || item.left < -1)
      .slice(0, 20),
  })`,
  returnByValue: true,
});
console.log(metrics.result.value);

const fullHeight = Math.ceil(contentSize.height);
const full = await send('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: true,
  clip: { x: 0, y: 0, width, height: fullHeight, scale: 1 },
});
writeFileSync(outFull, Buffer.from(full.data, 'base64'));

const fold = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(outFold, Buffer.from(fold.data, 'base64'));

console.log('wrote', outFull, 'height', fullHeight, 'and', outFold);
socket.close();
child.kill();
