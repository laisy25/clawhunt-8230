import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  periodFromA,
  elementsToState,
  stateToElements,
  j2SecularRates,
} from '../src/physics/kepler.js';
import { createDerivative } from '../src/physics/forces.js';
import { densityKgM3 } from '../src/physics/atmosphere.js';
import {
  DEFAULT_ENVIRONMENT,
  DEFAULT_ATMOSPHERE,
  DEG,
  RAD,
} from '../src/physics/constants.js';

const mission = JSON.parse(
  readFileSync(new URL('../data/mission.json', import.meta.url), 'utf8'),
);
const env = mission.environment;
const mu = env.muM3S2;

function close(actual, expected, tolerance, label) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: actual=${actual}, expected=${expected}, tolerance=${tolerance}`,
  );
}

function wrapPi(angle) {
  let value = angle;
  while (value > Math.PI) value -= 2 * Math.PI;
  while (value < -Math.PI) value += 2 * Math.PI;
  return value;
}

test('mission.json environment matches the physics constants', () => {
  assert.deepEqual(mission.environment, DEFAULT_ENVIRONMENT);
  assert.deepEqual(mission.atmosphere, DEFAULT_ATMOSPHERE);
});

test('Kepler period matches a reference value', () => {
  close(periodFromA(7000e3, mu), 5828.516637686015, 1e-6, 'period');
});

test('default mission initial period matches 5467.8156777 s', () => {
  close(
    periodFromA(mission.initial.semiMajorAxisKm * 1000, mu),
    5467.8156777,
    1e-6,
    'default initial period',
  );
});

test('element/state round trip for eccentric orbits', () => {
  for (const eccentricity of [0.001, 0.01, 0.1]) {
    const elements = {
      a: 7000e3,
      e: eccentricity,
      i: 51.6 * DEG,
      raan: 25 * DEG,
      argp: 40 * DEG,
      nu: 123 * DEG,
    };
    const { r, v } = elementsToState(elements, mu);
    const back = stateToElements(r, v, mu);
    close(back.a, elements.a, 1e-4, `a e=${eccentricity}`);
    close(back.e, eccentricity, 1e-11, `e e=${eccentricity}`);
    close(back.i, elements.i, 1e-11, `i e=${eccentricity}`);
    close(wrapPi(back.raan - elements.raan), 0, 1e-9, `raan e=${eccentricity}`);
    close(wrapPi(back.argp - elements.argp), 0, 1e-9, `argp e=${eccentricity}`);
    close(wrapPi(back.nu - elements.nu), 0, 1e-9, `nu e=${eccentricity}`);
    close(back.period, periodFromA(elements.a, mu), 1e-9, `period e=${eccentricity}`);
  }
});

test('stateToElements handles circular and equatorial edge cases', () => {
  const circular = elementsToState(
    { a: 7000e3, e: 0, i: 30 * DEG, raan: 10 * DEG, argp: 0, nu: 77 * DEG },
    mu,
  );
  const circularBack = stateToElements(circular.r, circular.v, mu);
  close(circularBack.e, 0, 1e-12, 'circular e');
  close(circularBack.a, 7000e3, 1e-4, 'circular a');
  close(circularBack.i, 30 * DEG, 1e-12, 'circular i');
  close(wrapPi(circularBack.raan - 10 * DEG), 0, 1e-11, 'circular raan');

  const equatorial = elementsToState(
    { a: 7000e3, e: 0.01, i: 0, raan: 0, argp: 0, nu: 0 },
    mu,
  );
  const equatorialBack = stateToElements(equatorial.r, equatorial.v, mu);
  close(equatorialBack.e, 0.01, 1e-12, 'equatorial e');
  close(equatorialBack.i, 0, 1e-12, 'equatorial i');
});

test('J2 acceleration equals minus the gradient of the J2 potential', () => {
  const spacecraft = mission.spacecraft;
  const derivative = createDerivative(env, spacecraft, mission.atmosphere, {
    j2: true,
    drag: false,
  });
  const positions = [
    [7000e3, 0, 0],
    [0, 7000e3, 1000e3],
    [4500e3, -5200e3, 2800e3],
  ];
  const h = 10;
  const potential = (p) => {
    const radius = Math.hypot(p[0], p[1], p[2]);
    return (
      -mu / radius +
      (mu * env.j2 * env.earthRadiusM ** 2 * (3 * p[2] * p[2] - radius * radius)) /
        (2 * radius ** 5)
    );
  };

  for (const position of positions) {
    const derivativeState = derivative([...position, 0, 0, 0, 0]);
    const gradient = [0, 1, 2].map((axis) => {
      const plus = [...position];
      plus[axis] += h;
      const minus = [...position];
      minus[axis] -= h;
      return (potential(plus) - potential(minus)) / (2 * h);
    });
    for (let axis = 0; axis < 3; axis += 1) {
      close(derivativeState[3 + axis], -gradient[axis], 1e-7, `J2 gradient axis ${axis}`);
    }
  }
});

test('drag acceleration and power match the co-rotating exponential atmosphere', () => {
  const spacecraft = mission.spacecraft;
  const derivative = createDerivative(env, spacecraft, mission.atmosphere, {
    j2: false,
    drag: true,
  });
  const r = [6700e3, 500e3, 300e3];
  const v = [1200, 7600, -500];
  const d = derivative([...r, ...v, 0]);

  const rMag = Math.hypot(...r);
  const twoBody = r.map((component) => (-mu * component) / rMag ** 3);
  const drag = [d[3] - twoBody[0], d[4] - twoBody[1], d[5] - twoBody[2]];

  const vrel = [
    v[0] + env.earthRotationRadS * r[1],
    v[1] - env.earthRotationRadS * r[0],
    v[2],
  ];
  const vrelMag = Math.hypot(...vrel);
  const rho = densityKgM3(rMag - env.earthRadiusM, mission.atmosphere);
  const factor =
    -0.5 * rho * ((spacecraft.dragCoefficient * spacecraft.areaM2) / spacecraft.massKg) * vrelMag;

  for (let axis = 0; axis < 3; axis += 1) {
    close(drag[axis], factor * vrel[axis], 1e-12, `drag axis ${axis}`);
  }
  close(
    d[6],
    drag[0] * v[0] + drag[1] * v[1] + drag[2] * v[2],
    1e-9,
    'drag power',
  );
});

test('exponential atmosphere matches the reference points', () => {
  close(
    densityKgM3(400e3, mission.atmosphere),
    mission.atmosphere.referenceDensityKgM3,
    1e-24,
    'rho at 400 km',
  );
  close(
    densityKgM3(340e3, mission.atmosphere),
    mission.atmosphere.referenceDensityKgM3 *
      Math.exp(
        -((340 - mission.atmosphere.referenceAltitudeKm) * 1000) /
          (mission.atmosphere.scaleHeightKm * 1000),
      ),
    1e-24,
    'rho at 340 km',
  );
});

test('first-order J2 rates have the expected sign and magnitude', () => {
  const rates = j2SecularRates(
    6708.137e3,
    0.01,
    51.6 * DEG,
    mu,
    env.earthRadiusM,
    env.j2,
  );
  const raanDegPerDay = rates.raanDot * RAD * 86400;
  const argpDegPerDay = rates.argpDot * RAD * 86400;
  assert.ok(
    raanDegPerDay < -5.1 && raanDegPerDay > -5.3,
    `raan rate ${raanDegPerDay} deg/day`,
  );
  assert.ok(
    argpDegPerDay > 3.8 && argpDegPerDay < 3.95,
    `argp rate ${argpDegPerDay} deg/day`,
  );
  assert.ok(rates.meanDot > rates.n, 'J2 mean-motion correction should be positive');
});
