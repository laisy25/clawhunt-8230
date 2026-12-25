import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const browser = process.argv[2] || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const url = process.argv[3] || 'http://127.0.0.1:5173/';
const output = resolve(process.argv[4] || 'docs/dom.html');
const profile = join(tmpdir(), 'kestrel-headless-profile-dom');
mkdirSync(dirname(output), { recursive: true });

const args = [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--hide-scrollbars',
  '--window-size=1440,1750',
  `--user-data-dir=${profile}`,
  '--virtual-time-budget=9000',
  '--dump-dom',
  url,
];

const child = spawn(browser, args, { stdio: ['ignore', 'pipe', 'inherit'] });
let out = '';
child.stdout.on('data', (chunk) => {
  out += chunk;
});
child.on('error', (error) => {
  console.error('spawn error', error.message);
  process.exitCode = 1;
});
child.on('exit', (code) => {
  writeFileSync(output, out, 'utf8');
  console.log('browser exit', code, 'dom bytes', out.length, '->', output);
});
