// Kepler element helpers and the first-order J2 secular rates.
// Angles are radians unless a function name ends in "Deg".
// Formulas are listed in SOURCES.md and task/inputs/constants-and-formulas.md.

import { cross, dot, norm, clamp } from './vector.js';

const TWO_PI = 2 * Math.PI;

export function periodFromA(a, mu) {
  return TWO_PI * Math.sqrt((a * a * a) / mu);
}

export function meanMotion(a, mu) {
  return Math.sqrt(mu / (a * a * a));
}

export function elementsToState(elements, mu) {
  const { a, e } = elements;
  const i = elements.i;
  const raan = elements.raan;
  const argp = elements.argp;
  const nu = elements.nu;

  const p = a * (1 - e * e);
  const r = p / (1 + e * Math.cos(nu));
  const sqrtMuP = Math.sqrt(mu / p);
  const rPeri = [r * Math.cos(nu), r * Math.sin(nu), 0];
  const vPeri = [
    -sqrtMuP * Math.sin(nu),
    sqrtMuP * (e + Math.cos(nu)),
    0,
  ];

  return {
    r: perifocalToEci(rPeri, i, raan, argp),
    v: perifocalToEci(vPeri, i, raan, argp),
  };
}

function perifocalToEci(vec, i, raan, argp) {
  const [x, y, z] = vec;

  const cw = Math.cos(argp);
  const sw = Math.sin(argp);
  const x1 = cw * x - sw * y;
  const y1 = sw * x + cw * y;
  const z1 = z;

  const ci = Math.cos(i);
  const si = Math.sin(i);
  const x2 = x1;
  const y2 = ci * y1 - si * z1;
  const z2 = si * y1 + ci * z1;

  const co = Math.cos(raan);
  const so = Math.sin(raan);
  return [co * x2 - so * y2, so * x2 + co * y2, z2];
}

export function stateToElements(r, v, mu) {
  const rMag = norm(r);
  const v2 = dot(v, v);
  const h = cross(r, v);
  const hMag = norm(h);
  const n = [-h[1], h[0], 0];
  const nMag = norm(n);

  const eVec = [
    (v[1] * h[2] - v[2] * h[1]) / mu - r[0] / rMag,
    (v[2] * h[0] - v[0] * h[2]) / mu - r[1] / rMag,
    (v[0] * h[1] - v[1] * h[0]) / mu - r[2] / rMag,
  ];
  const e = norm(eVec);

  const energy = v2 / 2 - mu / rMag;
  const a = energy < 0 ? -mu / (2 * energy) : Infinity;
  const i = Math.acos(clamp(h[2] / hMag, -1, 1));

  let raan = 0;
  let argp = 0;
  let nu = 0;

  const equatorial = nMag < 1e-9;
  const circular = e < 1e-9;

  if (!equatorial) {
    raan = Math.atan2(n[1], n[0]);
    if (raan < 0) raan += TWO_PI;
  }

  if (!circular) {
    if (!equatorial) {
      argp = Math.acos(clamp(dot(n, eVec) / (nMag * e), -1, 1));
      if (eVec[2] < 0) argp = TWO_PI - argp;
    } else {
      argp = Math.atan2(eVec[1], eVec[0]);
      if (argp < 0) argp += TWO_PI;
    }
  }

  if (!circular) {
    nu = Math.acos(clamp(dot(eVec, r) / (e * rMag), -1, 1));
    if (dot(r, v) < 0) nu = TWO_PI - nu;
  } else if (!equatorial) {
    const u = Math.acos(clamp(dot(n, r) / (nMag * rMag), -1, 1));
    nu = r[2] < 0 ? TWO_PI - u : u;
  } else {
    nu = Math.atan2(r[1], r[0]);
    if (nu < 0) nu += TWO_PI;
  }

  const period = Number.isFinite(a) ? periodFromA(a, mu) : Infinity;

  let E = 0;
  let M = 0;
  if (!circular && Number.isFinite(a)) {
    E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2));
    if (E < 0) E += TWO_PI;
    M = E - e * Math.sin(E);
    if (M < 0) M += TWO_PI;
  }

  return {
    a,
    e,
    i,
    raan,
    argp,
    nu,
    E,
    M,
    period,
    energy,
    hMag,
    perigeeRadius: Number.isFinite(a) ? a * (1 - e) : Infinity,
    apogeeRadius: Number.isFinite(a) ? a * (1 + e) : Infinity,
  };
}

// First-order secular rates from J2 (rad/s).  See SOURCES.md.
export function j2SecularRates(a, e, i, mu, R, J2) {
  const n = meanMotion(a, mu);
  const p = a * (1 - e * e);
  const k = 0.75 * n * J2 * (R / p) ** 2;
  const ci = Math.cos(i);
  return {
    n,
    raanDot: -2 * k * ci,
    argpDot: k * (5 * ci * ci - 1),
    meanDot: n + k * Math.sqrt(1 - e * e) * (3 * ci * ci - 1),
  };
}

export function wrapPi(angle) {
  let x = angle;
  while (x > Math.PI) x -= TWO_PI;
  while (x < -Math.PI) x += TWO_PI;
  return x;
}
