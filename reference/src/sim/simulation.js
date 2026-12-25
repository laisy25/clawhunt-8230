// Deterministic mission simulator: RK4 with two-body + J2 + exponential drag.
// Step size is tied to the current osculating orbital period, so it shrinks
// automatically as the orbit decays.

import { rk4Step } from '../physics/integrator.js';
import { createDerivative } from '../physics/forces.js';
import { elementsToState, stateToElements } from '../physics/kepler.js';
import { DEG, RAD } from '../physics/constants.js';
import { norm } from '../physics/vector.js';

const TWO_PI = 2 * Math.PI;

export function initialStateFromMission(mission) {
  const { muM3S2: mu } = mission.environment;
  const el = mission.initial;
  return elementsToState(
    {
      a: el.semiMajorAxisKm * 1000,
      e: el.eccentricity,
      i: el.inclinationDeg * DEG,
      raan: el.raanDeg * DEG,
      argp: el.argpDeg * DEG,
      nu: el.trueAnomalyDeg * DEG,
    },
    mu,
  );
}

function makeSample(state, t, env) {
  const r = [state[0], state[1], state[2]];
  const v = [state[3], state[4], state[5]];
  const elements = stateToElements(r, v, env.muM3S2);
  return {
    t,
    x: state[0],
    y: state[1],
    z: state[2],
    vx: state[3],
    vy: state[4],
    vz: state[5],
    altitudeKm: (norm(r) - env.earthRadiusM) / 1000,
    aKm: elements.a / 1000,
    e: elements.e,
    iDeg: elements.i * RAD,
    raanDeg: elements.raan * RAD,
    argpDeg: elements.argp * RAD,
    nuDeg: elements.nu * RAD,
    periodS: elements.period,
    energyMJkg: elements.energy / 1e6,
    hKm2s: elements.hMag / 1e6,
    speedKmS: norm(v) / 1000,
    dragWorkMJkg: state[6] / 1e6,
  };
}

export function digestState(state) {
  const text = state
    .slice(0, 6)
    .map((v) => v.toFixed(6))
    .join('|');
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function simulate(mission, options = {}) {
  const env = mission.environment;
  const { muM3S2: mu, earthRadiusM: R } = env;

  const stepsPerOrbit = options.stepsPerOrbit ?? mission.simulation.stepsPerOrbit;
  const durationDays = options.durationDays ?? mission.simulation.durationDays;
  const sampleInterval = options.sampleIntervalSeconds ?? mission.simulation.sampleIntervalSeconds;
  const reentryAltitudeKm = options.reentryAltitudeKm ?? mission.simulation.reentryAltitudeKm;
  const reentryAltitudeM = reentryAltitudeKm * 1000;
  const duration = durationDays * 86400;
  const useJ2 = options.j2 !== false;
  const useDrag = options.drag !== false;
  const maxSteps = options.maxSteps ?? 5_000_000;

  const derivative = createDerivative(env, mission.spacecraft, mission.atmosphere, {
    j2: useJ2,
    drag: useDrag,
  });

  const { r, v } = initialStateFromMission(mission);
  let state = [r[0], r[1], r[2], v[0], v[1], v[2], 0];

  const samples = [];
  const events = [];
  let t = 0;
  let steps = 0;
  let nextSample = sampleInterval;
  let reentryTimeS = null;
  let stoppedBy = 'horizon';
  let altitude = norm(r) - R;
  let previousAltitude = altitude;

  samples.push(makeSample(state, 0, env));

  while (t < duration - 1e-9 && steps < maxSteps) {
    const rMag = Math.hypot(state[0], state[1], state[2]);
    const v2 = state[3] * state[3] + state[4] * state[4] + state[5] * state[5];
    const specificEnergy = v2 / 2 - mu / rMag;
    const osculatingA = specificEnergy < 0 ? -mu / (2 * specificEnergy) : 1e12;
    const period = TWO_PI * Math.sqrt((osculatingA * osculatingA * osculatingA) / mu);

    let dt = Math.min(period / stepsPerOrbit, sampleInterval);
    if (t + dt > duration) dt = duration - t;
    const untilSample = nextSample - t;
    if (untilSample > 0 && untilSample < dt) dt = untilSample;
    if (dt <= 0) break;

    const nextState = rk4Step(state, dt, derivative);
    const nextAltitude = norm([nextState[0], nextState[1], nextState[2]]) - R;

    if (useDrag && nextAltitude <= reentryAltitudeM) {
      const fraction = (previousAltitude - reentryAltitudeM) / (previousAltitude - nextAltitude);
      reentryTimeS = t + Math.max(0, Math.min(1, fraction)) * dt;
      t += dt;
      state = nextState;
      steps += 1;
      samples.push(makeSample(state, t, env));
      stoppedBy = 'reentry';
      events.push({
        type: 'reentry',
        timeS: reentryTimeS,
        timeDays: reentryTimeS / 86400,
        altitudeKm: reentryAltitudeKm,
      });
      break;
    }

    t += dt;
    state = nextState;
    steps += 1;
    previousAltitude = nextAltitude;
    altitude = nextAltitude;

    if (t >= nextSample - 1e-9) {
      samples.push(makeSample(state, t, env));
      nextSample += sampleInterval;
      while (nextSample <= t + 1e-9) nextSample += sampleInterval;
    }
  }

  const lastSample = samples[samples.length - 1];
  if (lastSample.t < t - 1e-9) {
    samples.push(makeSample(state, t, env));
  }

  if (stoppedBy !== 'reentry' && steps >= maxSteps) {
    stoppedBy = 'step-limit';
  } else if (stoppedBy !== 'reentry' && t >= duration - 1e-6) {
    stoppedBy = 'horizon';
    events.push({ type: 'horizon', timeS: t, timeDays: t / 86400, altitudeKm: reentryAltitudeKm });
  }

  const first = samples[0];
  const last = samples[samples.length - 1];
  const summary = {
    initialAltitudeKm: first.altitudeKm,
    finalAltitudeKm: last.altitudeKm,
    initialAKm: first.aKm,
    finalAKm: last.aKm,
    initialPeriodS: first.periodS,
    finalPeriodS: last.periodS,
    initialEnergyMJkg: first.energyMJkg,
    finalEnergyMJkg: last.energyMJkg,
    initialHKm2s: first.hKm2s,
    finalHKm2s: last.hKm2s,
    dragWorkMJkg: last.dragWorkMJkg,
    reentryTimeS,
    reentryTimeDays: reentryTimeS === null ? null : reentryTimeS / 86400,
    horizonReached: stoppedBy === 'horizon',
    stoppedBy,
    steps,
    durationS: t,
    digest: digestState(state),
  };

  return {
    mission: mission.mission,
    samples,
    events,
    summary,
    settings: {
      stepsPerOrbit,
      durationDays,
      sampleIntervalSeconds: sampleInterval,
      reentryAltitudeKm,
      j2: useJ2,
      drag: useDrag,
    },
    environment: env,
  };
}
