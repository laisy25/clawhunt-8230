import { stateToElements } from '../physics/kepler.js';
import { RAD } from '../physics/constants.js';

export function interpolateSample(run, timeS) {
  const samples = run.samples;
  const clamped = Math.max(samples[0].t, Math.min(timeS, samples[samples.length - 1].t));

  let lo = 0;
  let hi = samples.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= clamped) lo = mid;
    else hi = mid;
  }

  const a = samples[lo];
  const b = samples[hi];
  const span = b.t - a.t;
  const s = span > 0 ? (clamped - a.t) / span : 0;

  // Cubic Hermite interpolation of position and velocity.  Linear position
  // interpolation between 300 s samples cuts a chord through the orbit and
  // would under-report altitude by up to ~100 km at 330 km.
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  const dh00 = 6 * s2 - 6 * s;
  const dh10 = 3 * s2 - 4 * s + 1;
  const dh01 = -6 * s2 + 6 * s;
  const dh11 = 3 * s2 - 2 * s;

  const r = [
    h00 * a.x + h10 * span * a.vx + h01 * b.x + h11 * span * b.vx,
    h00 * a.y + h10 * span * a.vy + h01 * b.y + h11 * span * b.vy,
    h00 * a.z + h10 * span * a.vz + h01 * b.z + h11 * span * b.vz,
  ];
  const v = [
    (dh00 * a.x + dh01 * b.x) / span + dh10 * a.vx + dh11 * b.vx,
    (dh00 * a.y + dh01 * b.y) / span + dh10 * a.vy + dh11 * b.vy,
    (dh00 * a.z + dh01 * b.z) / span + dh10 * a.vz + dh11 * b.vz,
  ];
  const env = run.environment;
  const elements = stateToElements(r, v, env.muM3S2);
  const rMag = Math.hypot(r[0], r[1], r[2]);

  const latitude = (Math.asin(r[2] / rMag) * RAD);
  let longitude = Math.atan2(r[1], r[0]) * RAD - env.earthRotationRadS * clamped * RAD;
  longitude = ((((longitude + 180) % 360) + 360) % 360) - 180;

  return {
    t: clamped,
    x: r[0],
    y: r[1],
    z: r[2],
    vx: v[0],
    vy: v[1],
    vz: v[2],
    altitudeKm: (rMag - env.earthRadiusM) / 1000,
    speedKmS: Math.hypot(v[0], v[1], v[2]) / 1000,
    periodS: elements.period,
    inclinationDeg: elements.i * RAD,
    raanDeg: elements.raan * RAD,
    argpDeg: elements.argp * RAD,
    aKm: elements.a / 1000,
    e: elements.e,
    latDeg: latitude,
    lonDeg: longitude,
  };
}
