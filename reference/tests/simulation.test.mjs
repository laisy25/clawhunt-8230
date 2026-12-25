import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { simulate } from '../src/sim/simulation.js';
import { runDiagnostics } from '../src/sim/diagnostics.js';
import { interpolateSample } from '../src/sim/sampling.js';
import { periodFromA } from '../src/physics/kepler.js';
import { norm } from '../src/physics/vector.js';

const mission = JSON.parse(
  readFileSync(new URL('../data/mission.json', import.meta.url), 'utf8'),
);
const mu = mission.environment.muM3S2;

test('default mission reenters inside the 30-day window', () => {
  const run = simulate(mission);
  assert.equal(run.summary.stoppedBy, 'reentry');
  assert.ok(
    run.summary.reentryTimeDays > 7.5 && run.summary.reentryTimeDays < 8.2,
    `reentry at ${run.summary.reentryTimeDays} days`,
  );
  const last = run.samples[run.samples.length - 1];
  assert.ok(last.altitudeKm <= 120, `final altitude ${last.altitudeKm}`);
  assert.ok(last.altitudeKm >= 119, `final altitude ${last.altitudeKm}`);
});

test('the simulator is deterministic', () => {
  const first = simulate(mission);
  const second = simulate(mission);
  assert.equal(first.summary.digest, second.summary.digest);
  assert.equal(first.summary.steps, second.summary.steps);
  assert.equal(first.summary.reentryTimeS, second.summary.reentryTimeS);
  assert.equal(first.samples.length, second.samples.length);
});

test('all seven numerical self-checks pass', () => {
  const diagnostics = runDiagnostics(mission);
  for (const item of diagnostics.items) {
    assert.ok(item.pass, `${item.id}: ${item.actual}`);
  }
  assert.equal(diagnostics.allPass, true);
});

test('two-body propagation returns to the start after one analytic period', () => {
  const a0 = mission.initial.semiMajorAxisKm * 1000;
  const period = periodFromA(a0, mu);
  const run = simulate(mission, {
    j2: false,
    drag: false,
    durationDays: period / 86400,
    stepsPerOrbit: 512,
    sampleIntervalSeconds: period / 64,
  });
  const first = run.samples[0];
  const last = run.samples[run.samples.length - 1];
  const positionError =
    norm([last.x - first.x, last.y - first.y, last.z - first.z]) / a0;
  const energyError = Math.abs(
    (last.energyMJkg - first.energyMJkg) / first.energyMJkg,
  );
  const angularError = Math.abs(
    (last.hKm2s - first.hKm2s) / first.hKm2s,
  );
  assert.ok(positionError < 1e-6, `position error ${positionError}`);
  assert.ok(energyError < 1e-9, `energy error ${energyError}`);
  assert.ok(angularError < 1e-9, `angular momentum error ${angularError}`);
});

test('step size convergence at the 7-day horizon is below 0.05 km', () => {
  const coarse = simulate(mission, {
    durationDays: 7,
    stepsPerOrbit: 256,
    sampleIntervalSeconds: 300,
  });
  const fine = simulate(mission, {
    durationDays: 7,
    stepsPerOrbit: 512,
    sampleIntervalSeconds: 300,
  });
  const coarseAltitude = coarse.samples[coarse.samples.length - 1].altitudeKm;
  const fineAltitude = fine.samples[fine.samples.length - 1].altitudeKm;
  const difference = Math.abs(coarseAltitude - fineAltitude);
  assert.ok(difference < 0.05, `altitude difference ${difference} km`);
});

test('drag work equals the two-body energy change when J2 is disabled', () => {
  const run = simulate(mission, {
    j2: false,
    drag: true,
    sampleIntervalSeconds: 300,
  });
  const first = run.samples[0];
  const last = run.samples[run.samples.length - 1];
  const deltaEnergy = last.energyMJkg - first.energyMJkg;
  const relativeError =
    Math.abs(deltaEnergy - last.dragWorkMJkg) / Math.abs(last.dragWorkMJkg);
  assert.ok(deltaEnergy < 0, 'drag must remove energy');
  assert.ok(relativeError < 1e-4, `energy budget error ${relativeError}`);
});

test('Hermite interpolation agrees with a 30 s reference run', () => {
  const coarse = simulate(mission, { sampleIntervalSeconds: 120 });
  const fine = simulate(mission, { sampleIntervalSeconds: 30 });
  for (const time of [150, 3450, 10368, 345750, 400000]) {
    const coarseAltitude = interpolateSample(coarse, time).altitudeKm;
    const fineAltitude = interpolateSample(fine, time).altitudeKm;
    const difference = Math.abs(coarseAltitude - fineAltitude);
    assert.ok(difference < 0.05, `t=${time}s altitude difference ${difference} km`);
  }
});

test('interpolation endpoints and ground-track longitude are well behaved', () => {
  const run = simulate(mission);
  const first = interpolateSample(run, 0);
  const last = interpolateSample(run, run.summary.durationS);
  assert.ok(Math.abs(first.altitudeKm - run.samples[0].altitudeKm) < 1e-9);
  assert.ok(
    Math.abs(last.altitudeKm - run.samples[run.samples.length - 1].altitudeKm) < 1e-6,
  );
  for (const time of [0, 1000, 50000, 300000, run.summary.durationS]) {
    const sample = interpolateSample(run, time);
    assert.ok(sample.lonDeg >= -180 && sample.lonDeg <= 180, `lon ${sample.lonDeg}`);
    assert.ok(sample.latDeg >= -90 && sample.latDeg <= 90, `lat ${sample.latDeg}`);
  }
});
