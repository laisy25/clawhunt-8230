// Derivative of the 7-element state [rx, ry, rz, vx, vy, vz, w].
// w is the specific work done by atmospheric drag, in J/kg.  It is carried
// through the RK4 stages so the drag work can be compared with the change in
// specific two-body energy as an independent quantitative check.

import { densityKgM3 } from './atmosphere.js';

export function createDerivative(environment, spacecraft, atmosphere, options = {}) {
  const { muM3S2: mu, earthRadiusM: R, j2, earthRotationRadS: omega } = environment;
  const { massKg, areaM2, dragCoefficient } = spacecraft;
  const ballistic = (dragCoefficient * areaM2) / massKg;
  const useJ2 = options.j2 !== false;
  const useDrag = options.drag !== false;

  return function derivative(state) {
    const x = state[0];
    const y = state[1];
    const z = state[2];
    const vx = state[3];
    const vy = state[4];
    const vz = state[5];

    const r2 = x * x + y * y + z * z;
    const r = Math.sqrt(r2);
    const r3 = r2 * r;
    const invR3 = 1 / r3;

    // Two-body (point mass) acceleration.
    let ax = -mu * x * invR3;
    let ay = -mu * y * invR3;
    let az = -mu * z * invR3;

    // First-order J2 oblateness.  Standard form, see SOURCES.md.
    if (useJ2) {
      const z2r2 = (z * z) / r2;
      const common = (-1.5 * j2 * mu * R * R) / (r3 * r2);
      const fxy = 1 - 5 * z2r2;
      ax += common * x * fxy;
      ay += common * y * fxy;
      az += common * z * (3 - 5 * z2r2);
    }

    let power = 0;

    if (useDrag) {
      const altitude = r - R;
      const rho = densityKgM3(altitude, atmosphere);
      // Atmosphere co-rotates with the Earth: v_rel = v - omega x r.
      const rvx = vx + omega * y;
      const rvy = vy - omega * x;
      const rvz = vz;
      const vrel = Math.sqrt(rvx * rvx + rvy * rvy + rvz * rvz);
      const k = -0.5 * rho * ballistic * vrel;
      const dx = k * rvx;
      const dy = k * rvy;
      const dz = k * rvz;
      ax += dx;
      ay += dy;
      az += dz;
      power = dx * vx + dy * vy + dz * vz;
    }

    return [vx, vy, vz, ax, ay, az, power];
  };
}
