// Classical fourth-order Runge-Kutta for a 7-element state.

export function rk4Step(state, dt, derivative) {
  const k1 = derivative(state);
  const s2 = state.map((v, i) => v + 0.5 * dt * k1[i]);
  const k2 = derivative(s2);
  const s3 = state.map((v, i) => v + 0.5 * dt * k2[i]);
  const k3 = derivative(s3);
  const s4 = state.map((v, i) => v + dt * k3[i]);
  const k4 = derivative(s4);

  return state.map(
    (v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]),
  );
}
