// Physical constants for the Kestrel-7 scenario.
// Values are WGS-84 / EGM96 public constants; see SOURCES.md.
// mission.json carries its own copy of the environment so the task inputs are
// self-contained; tests/data.test.mjs asserts the two copies stay identical.

export const DEFAULT_ENVIRONMENT = {
  muM3S2: 398600.4418e9,
  earthRadiusM: 6378137,
  j2: 0.00108262668,
  earthRotationRadS: 7.292115e-5,
};

export const DEFAULT_ATMOSPHERE = {
  referenceDensityKgM3: 3.614e-12,
  referenceAltitudeKm: 400,
  scaleHeightKm: 58,
};

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;
export const SECONDS_PER_DAY = 86400;
