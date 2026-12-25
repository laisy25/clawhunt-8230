import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const mission = JSON.parse(
  readFileSync(new URL('../data/mission.json', import.meta.url), 'utf8'),
);
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const rubric = JSON.parse(
  readFileSync(new URL('../../task/rubric.json', import.meta.url), 'utf8'),
);
const inputMission = JSON.parse(
  readFileSync(new URL('../../task/inputs/mission.json', import.meta.url), 'utf8'),
);

test('mission parameters stay inside the documented UI ranges', () => {
  const radiusKm = mission.environment.earthRadiusM / 1000;
  const altitude = mission.initial.semiMajorAxisKm - radiusKm;
  assert.ok(altitude >= 150 && altitude <= 1200, `altitude ${altitude}`);
  assert.ok(mission.initial.eccentricity >= 0 && mission.initial.eccentricity <= 0.2);
  assert.ok(
    mission.initial.inclinationDeg >= 0 && mission.initial.inclinationDeg <= 180,
  );
  assert.ok(mission.simulation.durationDays >= 1 && mission.simulation.durationDays <= 60);
  assert.ok(mission.spacecraft.massKg >= 20 && mission.spacecraft.massKg <= 1000);
  assert.ok(mission.spacecraft.areaM2 >= 0.5 && mission.spacecraft.areaM2 <= 50);
  assert.ok(
    mission.spacecraft.dragCoefficient >= 1 && mission.spacecraft.dragCoefficient <= 3,
  );
});

test('index.html contains every element the UI binds to', () => {
  const ids = [
    'orbit-canvas',
    'ground-svg',
    'alt-chart',
    'angle-chart',
    'verify-table',
    'verify-summary',
    'timeline',
    'mission-form',
    'play-toggle',
    'speed',
    'export-csv',
    'export-json',
    'form-error',
    'clock',
    'phase',
  ];
  for (const id of ids) {
    assert.ok(html.includes(`id="${id}"`), `missing id="${id}"`);
  }
  for (const name of [
    'altitudeKm',
    'eccentricity',
    'inclinationDeg',
    'raanDeg',
    'massKg',
    'areaM2',
    'dragCoefficient',
    'durationDays',
  ]) {
    assert.ok(html.includes(`name="${name}"`), `missing input ${name}`);
  }
});

test('the reference page has no external runtime dependency', () => {
  assert.ok(!/<script[^>]+src=["']https?:/i.test(html), 'external script');
  assert.ok(!/<link[^>]+href=["']https?:/i.test(html), 'external stylesheet');
  assert.ok(!/@import\s+url\(\s*["']?https?:/i.test(css), 'external CSS import');
  assert.equal(pkg.dependencies, undefined, 'runtime dependencies');
});

test('task input mission matches the reference data', () => {
  assert.deepEqual(inputMission, mission);
});

test('rubric.json has 35 checkable items with a matching critical list', () => {
  assert.equal(rubric.items.length, 35);
  const counts = { visual: 0, functional: 0, quantitative: 0, delivery: 0 };
  for (const item of rubric.items) {
    counts[item.dimension] += 1;
    assert.ok(item.id, 'rubric item id');
    assert.ok(item.question, `rubric question ${item.id}`);
    assert.ok(item.check, `rubric check ${item.id}`);
    assert.equal(typeof item.critical, 'boolean', `rubric critical ${item.id}`);
  }
  assert.deepEqual(counts, {
    visual: 8,
    functional: 9,
    quantitative: 13,
    delivery: 5,
  });
  const critical = rubric.items
    .filter((item) => item.critical)
    .map((item) => item.id)
    .sort();
  assert.deepEqual([...rubric.critical].sort(), critical);
});

test('core modules and the four task parts exist', () => {
  const files = [
    '../README.md',
    '../src/main.js',
    '../src/physics/kepler.js',
    '../src/physics/forces.js',
    '../src/physics/integrator.js',
    '../src/sim/simulation.js',
    '../src/sim/diagnostics.js',
    '../src/sim/validation.js',
    '../src/ui/orbit-view.js',
    '../src/ui/charts.js',
    '../src/ui/ground-track.js',
    '../docs/verification-report.md',
    '../docs/screenshot.png',
    '../docs/screenshot-mobile.png',
    '../docs/dom.html',
    '../docs/series-dedup-record.json',
    '../docs/SHA256SUMS.txt',
    '../../README.md',
    '../../task/README.md',
    '../../task/original-request.md',
    '../../task/inputs/mission.json',
    '../../task/rubric.md',
    '../../task/inputs/constants-and-formulas.md',
    '../../task/inputs/design-mock.svg',
    '../../task/inputs/source-project.md',
    '../../task/inputs/series-dedup.md',
    '../../task/inputs/series-public-b1.json',
    '../../SOURCES.md',
    '../../LICENSE-CODE.txt',
    '../../LICENSE-CONTENT.txt',
    '../../LICENSE-SDARS.txt',
    '../scripts/dedup-fingerprint.mjs',
    '../tests/validation.test.mjs',
  ];
  for (const file of files) {
    assert.ok(existsSync(new URL(file, import.meta.url)), `missing ${file}`);
  }
});
