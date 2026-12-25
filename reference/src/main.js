import { simulate } from './sim/simulation.js';
import { runDiagnostics } from './sim/diagnostics.js';
import { interpolateSample } from './sim/sampling.js';
import { perigeeAltitudeKm, validateOrbitGeometry } from './sim/validation.js';
import { OrbitView } from './ui/orbit-view.js';
import { renderAltitudeChart, renderAngleChart } from './ui/charts.js';
import { renderGroundTrack, updateGroundMarker } from './ui/ground-track.js';

const form = document.getElementById('mission-form');
const statusPill = document.getElementById('status');
const timeline = document.getElementById('timeline');
const playToggle = document.getElementById('play-toggle');
const speedSelect = document.getElementById('speed');
const clock = document.getElementById('clock');
const phase = document.getElementById('phase');
const formError = document.getElementById('form-error');
const verifySummary = document.getElementById('verify-summary');
const verifyRun = document.getElementById('verify-run');
const groundSvg = document.getElementById('ground-svg');
const groundNote = document.getElementById('ground-note');
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

let baseMission = null;
let mission = null;
let run = null;
let orbitView = null;
let altitudeChartUpdater = null;
let angleChartUpdater = null;
let currentTime = 0;
let playing = false;
let speedDaysPerSecond = 0.5;
let lastFrameTimestamp = 0;
let diagnosticsToken = 0;

const FIELD_RULES = [
  ['altitudeKm', 150, 1200, '初始半长轴高度需在 150–1200 km 之间'],
  ['eccentricity', 0, 0.2, '偏心率需在 0–0.2 之间'],
  ['inclinationDeg', 0, 180, '倾角需在 0–180° 之间'],
  ['raanDeg', 0, 360, '升交点赤经需在 0–360° 之间'],
  ['massKg', 20, 1000, '质量需在 20–1000 kg 之间'],
  ['areaM2', 0.5, 50, '迎风面积需在 0.5–50 m² 之间'],
  ['dragCoefficient', 1, 3, '阻力系数需在 1–3 之间'],
  ['durationDays', 1, 60, '仿真时长需在 1–60 天之间'],
];

const PRESETS = {
  decay: {
    altitudeKm: 330,
    eccentricity: 0.01,
    inclinationDeg: 51.6,
    raanDeg: 25,
    massKg: 120,
    areaM2: 6,
    dragCoefficient: 2.2,
    durationDays: 30,
  },
  long: {
    altitudeKm: 550,
    eccentricity: 0.01,
    inclinationDeg: 53,
    raanDeg: 120,
    massKg: 260,
    areaM2: 2.5,
    dragCoefficient: 2.2,
    durationDays: 10,
  },
};

function setStatus(text, kind = 'ok') {
  statusPill.textContent = text;
  statusPill.className = `status-pill ${kind}`;
}

function showError(message, fieldName) {
  formError.textContent = message;
  formError.hidden = false;
  if (fieldName && form.elements[fieldName]) form.elements[fieldName].focus();
}

function clearError() {
  formError.hidden = true;
  formError.textContent = '';
}

function updatePerigeePreview() {
  const preview = document.getElementById('perigee-preview');
  const altitude = Number(form.elements.altitudeKm.value);
  const eccentricity = Number(form.elements.eccentricity.value);
  const radiusKm = baseMission ? baseMission.environment.earthRadiusM / 1000 : 6378.137;
  if (!Number.isFinite(altitude) || !Number.isFinite(eccentricity)) {
    preview.textContent = '–';
    return;
  }
  const perigee = perigeeAltitudeKm(altitude, eccentricity, radiusKm);
  const reentry = baseMission ? baseMission.simulation.reentryAltitudeKm : 120;
  preview.textContent =
    perigee < reentry
      ? `${perigee.toFixed(1)} km（低于 ${reentry} km 再入阈值）`
      : `${perigee.toFixed(1)} km`;
}

function fillForm(next) {
  const radiusKm = next.environment.earthRadiusM / 1000;
  form.elements.altitudeKm.value = (next.initial.semiMajorAxisKm - radiusKm).toFixed(1);
  form.elements.eccentricity.value = next.initial.eccentricity;
  form.elements.inclinationDeg.value = next.initial.inclinationDeg;
  form.elements.raanDeg.value = next.initial.raanDeg;
  form.elements.massKg.value = next.spacecraft.massKg;
  form.elements.areaM2.value = next.spacecraft.areaM2;
  form.elements.dragCoefficient.value = next.spacecraft.dragCoefficient;
  form.elements.durationDays.value = next.simulation.durationDays;
  updatePerigeePreview();
}

function readForm() {
  clearError();
  const values = {};
  for (const [name] of FIELD_RULES) values[name] = Number(form.elements[name].value);

  for (const [name, minimum, maximum, message] of FIELD_RULES) {
    if (!Number.isFinite(values[name]) || values[name] < minimum || values[name] > maximum) {
      showError(message, name);
      return null;
    }
  }

  const radiusKm = baseMission.environment.earthRadiusM / 1000;
  const geometry = validateOrbitGeometry(
    values,
    radiusKm,
    baseMission.simulation.reentryAltitudeKm,
  );
  if (!geometry.ok) {
    showError(geometry.message, geometry.field);
    return null;
  }

  const next = structuredClone(baseMission);
  next.initial.semiMajorAxisKm = radiusKm + values.altitudeKm;
  next.initial.eccentricity = values.eccentricity;
  next.initial.inclinationDeg = values.inclinationDeg;
  next.initial.raanDeg = values.raanDeg;
  next.spacecraft.massKg = values.massKg;
  next.spacecraft.areaM2 = values.areaM2;
  next.spacecraft.dragCoefficient = values.dragCoefficient;
  next.simulation.durationDays = values.durationDays;
  return next;
}

function updatePlayButton() {
  playToggle.textContent = playing ? '暂停' : '播放';
  playToggle.setAttribute('aria-pressed', String(playing));
}

function renderChartsAndGround() {
  altitudeChartUpdater = renderAltitudeChart(document.getElementById('alt-chart'), run);
  angleChartUpdater = renderAngleChart(document.getElementById('angle-chart'), run);
  renderGroundTrack(groundSvg, run, mission.environment);
  const last = run.samples[run.samples.length - 1];
  groundNote.textContent = `起点 2026-01-01 00:00 UTC · 末态 T+${(last.t / 86400).toFixed(2)} 天 · 轨迹采样 ${run.samples.length} 点`;
}

function updateTimeUI() {
  if (!run) return;
  const total = run.summary.durationS;
  const t = Math.max(0, Math.min(currentTime, total));
  const sample = interpolateSample(run, t);

  clock.textContent = `T+ ${(t / 86400).toFixed(2)} 天`;
  const atEnd = t >= total - 1;
  if (run.summary.stoppedBy === 'reentry' && atEnd) phase.textContent = '已再入';
  else if (run.summary.stoppedBy === 'horizon' && atEnd) phase.textContent = '窗口结束';
  else phase.textContent = '在轨';

  document.getElementById('orbit-epoch').textContent = `T+ ${(t / 86400).toFixed(2)} d`;
  document.getElementById('orbit-altitude').textContent = `高度 ${sample.altitudeKm.toFixed(1)} km`;
  document.getElementById('readout-altitude').textContent = `${sample.altitudeKm.toFixed(1)} km`;
  document.getElementById('readout-speed').textContent = `${sample.speedKmS.toFixed(2)} km/s`;
  document.getElementById('readout-period').textContent = `${(sample.periodS / 60).toFixed(1)} min`;
  document.getElementById('readout-inclination').textContent = `${sample.inclinationDeg.toFixed(2)}°`;

  if (!document.activeElement || document.activeElement !== timeline) {
    timeline.value = String(Math.round((t / total) * 1000));
  }

  orbitView.draw(sample, mission);
  altitudeChartUpdater?.setTime(t / 86400);
  angleChartUpdater?.setTime(t / 86400);
  updateGroundMarker(groundSvg, sample);
}

function frame(timestamp) {
  if (!lastFrameTimestamp) lastFrameTimestamp = timestamp;
  const delta = Math.min(0.1, (timestamp - lastFrameTimestamp) / 1000);
  lastFrameTimestamp = timestamp;

  if (playing && run) {
    currentTime += delta * speedDaysPerSecond * 86400;
    if (currentTime >= run.summary.durationS) {
      currentTime = run.summary.durationS;
      playing = false;
      updatePlayButton();
    }
  }

  updateTimeUI();
  requestAnimationFrame(frame);
}

function setVerifyBusy(busy) {
  verifyRun.disabled = busy;
  verifyRun.textContent = busy ? '自检中…' : '重新自检';
  if (busy) {
    verifySummary.textContent = '正在运行数值自检（两体回归、J2 漂移、能量收支、步长收敛、再入判定）…';
    verifySummary.className = 'summary-line';
  }
}

function renderDiagnostics(result) {
  const tbody = document.querySelector('#verify-table tbody');
  tbody.replaceChildren();

  for (const item of result.items) {
    const row = document.createElement('tr');

    const labelCell = document.createElement('td');
    const label = document.createElement('strong');
    label.textContent = item.label;
    const detail = document.createElement('span');
    detail.className = 'detail';
    detail.textContent = item.detail;
    const expected = document.createElement('span');
    expected.className = 'detail';
    expected.textContent = `判据：${item.expected}`;
    labelCell.append(label, detail, expected);

    const actualCell = document.createElement('td');
    actualCell.className = 'mono actual';
    actualCell.textContent = item.actual;

    const verdictCell = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `badge ${item.pass ? 'pass' : 'fail'}`;
    badge.textContent = item.pass ? '通过' : '未通过';
    verdictCell.appendChild(badge);

    row.append(labelCell, actualCell, verdictCell);
    tbody.appendChild(row);
  }

  const passed = result.items.filter((item) => item.pass).length;
  const main = result.main.summary;
  const state =
    main.stoppedBy === 'reentry'
      ? `T+${main.reentryTimeDays.toFixed(3)} 天再入`
      : `${result.main.settings.durationDays} 天内未再入`;
  verifySummary.textContent = `${passed}/${result.items.length} 项通过 · 主仿真 ${state} · 结果校验码 ${main.digest}`;
  verifySummary.className = `summary-line ${passed === result.items.length ? 'ok' : 'warn'}`;
}

function refreshDiagnostics(next) {
  const token = (diagnosticsToken += 1);
  setVerifyBusy(true);
  window.setTimeout(() => {
    if (token !== diagnosticsToken) return;
    try {
      const result = runDiagnostics(next, { mainRun: run });
      if (token !== diagnosticsToken) return;
      renderDiagnostics(result);
    } catch (error) {
      verifySummary.textContent = `自检失败：${error.message}`;
      verifySummary.className = 'summary-line warn';
    } finally {
      if (token === diagnosticsToken) setVerifyBusy(false);
    }
  }, 30);
}

function runMission(next) {
  mission = next;
  try {
    run = simulate(next);
  } catch (error) {
    setStatus(`仿真失败：${error.message}`, 'fail');
    return;
  }

  currentTime = 0;
  playing = !reducedMotion;
  updatePlayButton();
  renderChartsAndGround();
  updateTimeUI();

  const reentry = run.summary.stoppedBy === 'reentry';
  setStatus(
    reentry
      ? `仿真完成 · T+${run.summary.reentryTimeDays.toFixed(2)} 天再入`
      : `仿真完成 · ${next.simulation.durationDays} 天内未再入`,
    'ok',
  );
  refreshDiagnostics(next);
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
  if (!run) return;
  const header = [
    'time_s',
    'time_days',
    'altitude_km',
    'semi_major_axis_km',
    'eccentricity',
    'inclination_deg',
    'raan_deg',
    'argp_deg',
    'speed_km_s',
    'energy_MJ_kg',
    'drag_work_MJ_kg',
  ].join(',');
  const rows = run.samples.map((s) =>
    [
      s.t.toFixed(1),
      (s.t / 86400).toFixed(6),
      s.altitudeKm.toFixed(4),
      s.aKm.toFixed(4),
      s.e.toFixed(7),
      s.iDeg.toFixed(4),
      s.raanDeg.toFixed(4),
      s.argpDeg.toFixed(4),
      s.speedKmS.toFixed(4),
      s.energyMJkg.toFixed(6),
      s.dragWorkMJkg.toFixed(6),
    ].join(','),
  );
  download(
    new Blob([`${header}\n${rows.join('\n')}\n`], { type: 'text/csv;charset=utf-8' }),
    `kestrel7-orbit-${run.settings.stepsPerOrbit}spd.csv`,
  );
}

function exportJson() {
  if (!run) return;
  const payload = {
    mission,
    settings: run.settings,
    summary: run.summary,
    events: run.events,
    samples: run.samples,
  };
  download(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `kestrel7-orbit-${run.settings.stepsPerOrbit}spd.json`,
  );
}

function applyPreset(name) {
  const preset = PRESETS[name];
  if (!preset) return;
  for (const [key, value] of Object.entries(preset)) {
    form.elements[key].value = value;
  }
  updatePerigeePreview();
  const next = readForm();
  if (next) runMission(next);
}

function bindUi() {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const next = readForm();
    if (next) runMission(next);
  });

  form.addEventListener('input', (event) => {
    if (event.target.name === 'altitudeKm' || event.target.name === 'eccentricity') {
      updatePerigeePreview();
    }
    clearError();
  });

  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => applyPreset(button.dataset.preset));
  });

  playToggle.addEventListener('click', () => {
    if (!run) return;
    if (!playing && currentTime >= run.summary.durationS - 1) currentTime = 0;
    playing = !playing;
    updatePlayButton();
  });

  speedSelect.addEventListener('change', () => {
    speedDaysPerSecond = Number(speedSelect.value);
  });

  timeline.addEventListener('input', () => {
    if (!run) return;
    playing = false;
    updatePlayButton();
    currentTime = (Number(timeline.value) / 1000) * run.summary.durationS;
    updateTimeUI();
  });

  document.getElementById('export-csv').addEventListener('click', exportCsv);
  document.getElementById('export-json').addEventListener('click', exportJson);
  verifyRun.addEventListener('click', () => refreshDiagnostics(mission));
}

async function init() {
  try {
    const response = await fetch('./data/mission.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    baseMission = await response.json();
    mission = structuredClone(baseMission);

    orbitView = new OrbitView(document.getElementById('orbit-canvas'));
    fillForm(mission);
    bindUi();
    runMission(mission);

    const params = new URLSearchParams(window.location.search);
    if (params.has('t')) {
      const days = Number(params.get('t'));
      if (Number.isFinite(days)) {
        currentTime = Math.max(0, Math.min(days, run.summary.durationS / 86400)) * 86400;
      }
    }
    if (params.get('paused') === '1') playing = false;
    updatePlayButton();
    updateTimeUI();

    window.__kestrel = {
      get run() {
        return run;
      },
      get mission() {
        return mission;
      },
      get currentTime() {
        return currentTime;
      },
      get playing() {
        return playing;
      },
      setTime(days) {
        currentTime = Math.max(0, Math.min(days, run.summary.durationS / 86400)) * 86400;
        updateTimeUI();
      },
      pause() {
        playing = false;
        updatePlayButton();
      },
      play() {
        playing = true;
        updatePlayButton();
      },
    };

    requestAnimationFrame(frame);
  } catch (error) {
    setStatus(`加载失败：${error.message}`, 'fail');
    verifySummary.textContent =
      '无法加载 mission.json。请在本目录运行 npm start，并访问终端打印的本地地址。';
  }
}

init();
