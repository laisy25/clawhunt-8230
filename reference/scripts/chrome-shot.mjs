import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const browser = process.argv[2] || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const url = process.argv[3] || 'http://127.0.0.1:5173/';
const output = resolve(process.argv[4] || 'docs/screenshot.png');
const width = process.argv[5] || '1440';
const height = process.argv[6] || '1750';
const profile = join(tmpdir(), 'kestrel-headless-profile');

mkdirSync(dirname(output), { recursive: true });
try {
  rmSync(output);
} catch {
  // ignore
}

const args = [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--hide-scrollbars',
  `--window-size=${width},${height}`,
  `--user-data-dir=${profile}`,
  '--virtual-time-budget=9000',
  `--screenshot=${output}`,
  url,
];

console.log('launching', browser);
const child = spawn(browser, args, { stdio: 'inherit' });
child.on('error', (error) => {
  console.error('spawn error', error.message);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  console.log('browser exit', code, signal);
  if (existsSync(output)) {
    console.log('screenshot', output, statSync(output).size, 'bytes');
  } else {
    console.log('no screenshot produced');
    process.exitCode = 1;
  }
});
