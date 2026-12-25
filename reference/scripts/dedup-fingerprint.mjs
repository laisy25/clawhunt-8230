#!/usr/bin/env node
// Task fingerprint + public B1 series dedup helper.
// Zero dependencies. Prints a JSON report; optionally writes it with --out.
//
// Usage:
//   node scripts/dedup-fingerprint.mjs
//   node scripts/dedup-fingerprint.mjs --series ../task/inputs/series-public-b1.json
//   node scripts/dedup-fingerprint.mjs --out docs/series-dedup-record.json
//
// The series list may contain {id,title,topic,current} entries. If a full B1
// list from the platform/client is available, pass it with --series. Optional
// `mission` objects on series entries are compared by key structure.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const referenceDir = resolve(scriptDir, '..');
const projectDir = resolve(referenceDir, '..');
const args = process.argv.slice(2);

function argValue(flag, fallback = null) {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

const seriesPath = resolve(argValue('--series', join(projectDir, 'task', 'inputs', 'series-public-b1.json')));
const outPath = argValue('--out');
const currentTitle = 'Kestrel-7 轨道衰减交互展项';
const currentTopic = '轨道衰减/再入';

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function sha256File(path) {
  return sha256(readFileSync(path));
}

function walk(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git') continue;
    const path = join(dir, entry);
    const info = statSync(path);
    if (info.isDirectory()) out.push(...walk(path, base));
    else out.push(path);
  }
  return out;
}

const excluded = new Set([
  join(referenceDir, 'docs', 'series-dedup-record.json'),
  join(referenceDir, 'docs', 'SHA256SUMS.txt'),
]);
const taskFiles = walk(join(projectDir, 'task'), projectDir);
const referenceFiles = walk(referenceDir, projectDir).filter(
  (path) => !excluded.has(path),
);
const rootFiles = [
  'README.md',
  'SOURCES.md',
  'LICENSE-CODE.txt',
  'LICENSE-CONTENT.txt',
  'LICENSE-SDARS.txt',
].map((name) => join(projectDir, name));
const allFiles = [...rootFiles, ...taskFiles, ...referenceFiles].sort();
const fileHashes = {};
for (const path of allFiles) {
  fileHashes[relative(projectDir, path).replaceAll('\\', '/')] = sha256File(path);
}
const aggregate = sha256(
  Object.entries(fileHashes)
    .map(([path, hash]) => `${path}\n${hash}\n`)
    .join(''),
);

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[（(][^）)]*[）)]/g, ' ')
    .replace(/[#｜|·—–\-]/g, ' ')
    .replace(/\s+/g, '')
    .slice(0);
}

function bigrams(text) {
  const value = normalize(text);
  const set = new Set();
  for (let i = 0; i < value.length - 1; i += 1) set.add(value.slice(i, i + 2));
  return set;
}

function jaccard(a, b) {
  const left = bigrams(a);
  const right = bigrams(b);
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const value of left) if (right.has(value)) intersection += 1;
  return intersection / (left.size + right.size - intersection);
}

function missionKeys(object) {
  if (!object || typeof object !== 'object') return [];
  return Object.keys(object).sort();
}

const mission = JSON.parse(
  readFileSync(join(projectDir, 'task', 'inputs', 'mission.json'), 'utf8'),
);
const series = JSON.parse(readFileSync(seriesPath, 'utf8'));

const comparisons = series.map((task) => ({
  id: task.id,
  title: task.title,
  topic: task.topic,
  current: Boolean(task.current),
  title_jaccard: Number(jaccard(currentTitle, task.title).toFixed(4)),
  topic_jaccard: Number(jaccard(currentTopic, task.topic || '').toFixed(4)),
  same_topic: task.topic === currentTopic,
  mission_key_overlap:
    task.mission && typeof task.mission === 'object'
      ? missionKeys(task.mission).filter((key) => missionKeys(mission).includes(key))
      : null,
}));

const duplicates = comparisons.filter(
  (item) =>
    !item.current &&
    (item.same_topic || item.topic_jaccard >= 0.65 || item.title_jaccard >= 0.65),
);

const report = {
  task: {
    id: 8230,
    title: currentTitle,
    topic: currentTopic,
    source_project: {
      name: 'SDARS — Satellite Deorbit and Atmospheric Reentry Simulation',
      repo: 'https://github.com/22naresn/SDARS',
      commit: '748ab42b0e230563ef33b66dc1823e624cfee1e0',
      doi: '10.1109/GCAT66372.2025.11368580',
      license: 'MIT',
      authors: 'Nilesh Naresh; A. Srikrishnan; Amuthanantham K; M Nithesh Narayana; Parella Balakrishna; Pravin Jayanth E',
    },
    mission_fingerprint: {
      initial: mission.initial,
      spacecraft: mission.spacecraft,
      atmosphere: mission.atmosphere,
      simulation: mission.simulation,
    },
  },
  generated_at: new Date().toISOString(),
  series_source: relative(projectDir, seriesPath).replaceAll('\\', '/'),
  public_series_scan: {
    scanned: series.length,
    comparisons,
    duplicates_in_scanned_set: duplicates,
    note:
      '扫描集合是 ClawHunt 公开队列/任务页中可读到的 B1 Visual Coding 任务（2026-12-24 只读）。私有的完整 B1 清单未获取；平台/客户提供完整清单后，用同一脚本复跑并补记。',
  },
  file_sha256: fileHashes,
  aggregate_sha256: aggregate,
};

const text = `${JSON.stringify(report, null, 2)}\n`;
if (outPath) writeFileSync(resolve(outPath), text, 'utf8');
console.log(text);
