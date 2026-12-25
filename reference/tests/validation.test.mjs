import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateOrbitGeometry } from '../src/sim/validation.js';
import { simulate } from '../src/sim/simulation.js';
import { runDiagnostics } from '../src/sim/diagnostics.js';

const mission = JSON.parse(
  readFileSync(new URL('../data/mission.json', import.meta.url), 'utf8'),
);
const radiusKm = mission.environment.earthRadiusM / 1000;

test('default and SDARS reference geometries pass the perigee check', () => {
  const defaults = validateOrbitGeometry(
    { altitudeKm: 330, eccentricity: 0.01 },
    radiusKm,
    120,
  );
  assert.equal(defaults.ok, true);
  assert.ok(defaults.perigeeAltitudeKm > 262 && defaults.perigeeAltitudeKm < 263);

  const reference = validateOrbitGeometry(
    { altitudeKm: 550, eccentricity: 0.01 },
    radiusKm,
    120,
  );
  assert.equal(reference.ok, true);
  assert.ok(reference.perigeeAltitudeKm > 480 && reference.perigeeAltitudeKm < 481);
});

test('geometries whose perigee falls below the reentry threshold are rejected', () => {
  for (const [altitudeKm, eccentricity] of [
    [150, 0.2],
    [1200, 0.2],
    [330, 0.2],
    [150, 0.01],
  ]) {
    const result = validateOrbitGeometry(
      { altitudeKm, eccentricity },
      radiusKm,
      120,
    );
    assert.equal(result.ok, false, `${altitudeKm}/${eccentricity}`);
    assert.equal(result.field, 'eccentricity');
    assert.ok(result.perigeeAltitudeKm < 120);
    assert.match(result.message, /近地点高度/);
  }
});

test('a valid high-drag non-default mission still passes the reentry event check', () => {
  const custom = structuredClone(mission);
  custom.initial.semiMajorAxisKm = radiusKm + 200; // perigee ~134 km, above 120
  custom.initial.eccentricity = 0.01;
  custom.spacecraft.massKg = 20;
  custom.spacecraft.areaM2 = 50;
  custom.spacecraft.dragCoefficient = 3;
  custom.simulation.durationDays = 5;

  const run = simulate(custom);
  assert.equal(run.summary.stoppedBy, 'reentry');

  const diagnostics = runDiagnostics(custom, { mainRun: run });
  const reentry = diagnostics.items.find((item) => item.id === 'reentry');
  assert.ok(reentry, 'reentry item exists');
  assert.equal(reentry.pass, true, reentry.actual);
  assert.equal(reentry.numbers.defaultMission, false);
});

test('near-circular mission uses the task orbit for RAAN and e=0.01 test orbit for argp', () => {
  const circular = structuredClone(mission);
  circular.initial.eccentricity = 0;

  const diagnostics = runDiagnostics(circular);
  const raan = diagnostics.items.find((item) => item.id === 'raan-rate');
  const argp = diagnostics.items.find((item) => item.id === 'argp-rate');
  assert.ok(raan, 'raan item exists');
  assert.ok(argp, 'argp item exists');
  assert.equal(raan.pass, true, raan.actual);
  assert.equal(raan.numbers.testE, 0);
  assert.equal(argp.pass, true, argp.actual);
  assert.equal(argp.numbers.testE, 0.01);
});
