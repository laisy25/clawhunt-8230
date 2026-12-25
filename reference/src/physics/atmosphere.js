// Author-created exponential atmosphere used by the scenario.
// rho(h) = rho0 * exp(-(h - h0) / H)
// It is a deliberately simple teaching model, not a flight-certified model.

export function densityKgM3(altitudeM, atmosphere) {
  const { referenceDensityKgM3, referenceAltitudeKm, scaleHeightKm } = atmosphere;
  const h0 = referenceAltitudeKm * 1000;
  const H = scaleHeightKm * 1000;
  return referenceDensityKgM3 * Math.exp(-(altitudeM - h0) / H);
}
