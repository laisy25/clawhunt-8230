// Cross-field validation for the orbit geometry.
// The 8 field ranges are necessary but not sufficient: with a large eccentricity
// the perigee can fall below the reentry threshold (or even inside the Earth),
// which would make the initial state unphysical and the simulation explode.
// This module is deliberately dependency-free so it can be unit-tested in Node.

export function perigeeAltitudeKm(altitudeKm, eccentricity, earthRadiusKm) {
  const semiMajorAxisKm = earthRadiusKm + altitudeKm;
  return semiMajorAxisKm * (1 - eccentricity) - earthRadiusKm;
}

export function validateOrbitGeometry(
  { altitudeKm, eccentricity },
  earthRadiusKm,
  reentryAltitudeKm = 120,
) {
  const perigee = perigeeAltitudeKm(altitudeKm, eccentricity, earthRadiusKm);
  if (!Number.isFinite(perigee) || perigee < reentryAltitudeKm) {
    return {
      ok: false,
      field: 'eccentricity',
      perigeeAltitudeKm: perigee,
      message: `近地点高度为 ${Number.isFinite(perigee) ? perigee.toFixed(1) : '–'} km，低于 ${reentryAltitudeKm} km 再入阈值；请降低偏心率或提高初始半长轴高度。`,
    };
  }
  return { ok: true, perigeeAltitudeKm: perigee };
}
