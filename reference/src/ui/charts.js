const NS = 'http://www.w3.org/2000/svg';
const WIDTH = 640;
const HEIGHT = 240;
const MARGIN = { left: 58, right: 16, top: 34, bottom: 36 };
const PLOT_WIDTH = WIDTH - MARGIN.left - MARGIN.right;
const PLOT_HEIGHT = HEIGHT - MARGIN.top - MARGIN.bottom;

function node(tag, attributes = {}) {
  const element = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function clear(svg) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
}

function niceStep(range, targetTicks) {
  const raw = range / Math.max(1, targetTicks);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  let step;
  if (normalized <= 1) step = 1;
  else if (normalized <= 2) step = 2;
  else if (normalized <= 5) step = 5;
  else step = 10;
  return step * magnitude;
}

function makeTicks(min, max, targetTicks) {
  const step = niceStep(max - min, targetTicks);
  const start = Math.ceil(min / step - 1e-9) * step;
  const ticks = [];
  for (let value = start; value <= max + step * 1e-9; value += step) {
    ticks.push(Number(value.toFixed(10)));
  }
  return { ticks, step };
}

function decimalsFor(step) {
  return Math.max(0, Math.ceil(-Math.log10(step) + 1e-9));
}

function unwrapDegrees(values) {
  const out = [values[0]];
  for (let i = 1; i < values.length; i += 1) {
    let delta = values[i] - values[i - 1];
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
    out.push(out[i - 1] + delta);
  }
  return out;
}

function downsample(points, maxPoints = 1200) {
  if (points.length <= maxPoints) return points;
  const stride = Math.ceil(points.length / maxPoints);
  const out = [];
  for (let i = 0; i < points.length; i += stride) out.push(points[i]);
  const last = points[points.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

function movingAverage(points, window) {
  const half = Math.max(1, Math.floor(window / 2));
  const out = [];
  for (let i = 0; i < points.length; i += 1) {
    const start = Math.max(0, i - half);
    const end = Math.min(points.length - 1, i + half);
    let sum = 0;
    let count = 0;
    for (let j = start; j <= end; j += 1) {
      sum += points[j][1];
      count += 1;
    }
    out.push([points[i][0], sum / count]);
  }
  return out;
}

function orbitWindow(run) {
  const periods = run.samples.map((s) => s.periodS);
  const meanPeriod = periods.reduce((sum, value) => sum + value, 0) / periods.length;
  const interval = run.settings.sampleIntervalSeconds || 300;
  return Math.max(3, Math.round(meanPeriod / interval));
}

function drawChart(svg, options) {
  const { title, description, series, xMax, hLine, yLabel } = options;
  clear(svg);

  const titleNode = node('title');
  titleNode.textContent = title;
  svg.appendChild(titleNode);
  const descNode = node('desc');
  descNode.textContent = description;
  svg.appendChild(descNode);

  const allValues = series.flatMap((s) => s.points.map((p) => p[1]));
  if (hLine) allValues.push(hLine.y);
  let yMin = Math.min(...allValues);
  let yMax = Math.max(...allValues);
  if (yMax - yMin < 1e-6) {
    yMax += 1;
    yMin -= 1;
  }
  const padding = (yMax - yMin) * 0.09;
  yMin -= padding;
  yMax += padding;

  svg.appendChild(node('rect', { x: 0, y: 0, width: WIDTH, height: HEIGHT, fill: '#081120' }));

  const mapX = (value) => MARGIN.left + (value / xMax) * PLOT_WIDTH;
  const mapY = (value) =>
    MARGIN.top + (1 - (value - yMin) / (yMax - yMin)) * PLOT_HEIGHT;

  const xAxis = makeTicks(0, xMax, 5);
  const yAxis = makeTicks(yMin, yMax, 4);
  const xDecimals = decimalsFor(xAxis.step);
  const yDecimals = decimalsFor(yAxis.step);

  for (const tick of yAxis.ticks) {
    const y = mapY(tick);
    svg.appendChild(
      node('line', {
        x1: MARGIN.left,
        y1: y,
        x2: WIDTH - MARGIN.right,
        y2: y,
        stroke: '#16243a',
        'stroke-width': 1,
      }),
    );
    const label = node('text', {
      x: MARGIN.left - 8,
      y,
      fill: '#8ea3bf',
      'font-size': 10,
      'text-anchor': 'end',
      'dominant-baseline': 'middle',
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    });
    label.textContent = tick.toFixed(yDecimals);
    svg.appendChild(label);
  }

  for (const tick of xAxis.ticks) {
    const x = mapX(tick);
    svg.appendChild(
      node('line', {
        x1: x,
        y1: MARGIN.top,
        x2: x,
        y2: HEIGHT - MARGIN.bottom,
        stroke: '#16243a',
        'stroke-width': 1,
      }),
    );
    const label = node('text', {
      x,
      y: HEIGHT - MARGIN.bottom + 16,
      fill: '#8ea3bf',
      'font-size': 10,
      'text-anchor': 'middle',
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    });
    label.textContent = tick.toFixed(xDecimals);
    svg.appendChild(label);
  }

  const xLabel = node('text', {
    x: WIDTH - MARGIN.right,
    y: HEIGHT - 8,
    fill: '#8ea3bf',
    'font-size': 10,
    'text-anchor': 'end',
  });
  xLabel.textContent = '时间 (天)';
  svg.appendChild(xLabel);

  const titleLabel = node('text', {
    x: MARGIN.left,
    y: 20,
    fill: '#cfe0f5',
    'font-size': 12.5,
    'font-weight': 600,
  });
  titleLabel.textContent = title;
  svg.appendChild(titleLabel);

  if (yLabel) {
    const yAxisLabel = node('text', {
      x: MARGIN.left,
      y: 32,
      fill: '#8ea3bf',
      'font-size': 9.5,
    });
    yAxisLabel.textContent = yLabel;
    svg.appendChild(yAxisLabel);
  }

  // Legend in the top-right corner.
  let legendX = WIDTH - MARGIN.right - series.length * 118;
  for (const item of series) {
    svg.appendChild(
      node('line', {
        x1: legendX,
        y1: 16,
        x2: legendX + 16,
        y2: 16,
        stroke: item.color,
        'stroke-width': 2,
      }),
    );
    const legendLabel = node('text', {
      x: legendX + 21,
      y: 20,
      fill: '#b9cbe4',
      'font-size': 10,
    });
    legendLabel.textContent = item.name;
    svg.appendChild(legendLabel);
    legendX += 118;
  }

  if (hLine) {
    const y = mapY(hLine.y);
    svg.appendChild(
      node('line', {
        x1: MARGIN.left,
        y1: y,
        x2: WIDTH - MARGIN.right,
        y2: y,
        stroke: '#f87171',
        'stroke-width': 1.2,
        'stroke-dasharray': '5 4',
      }),
    );
    const hLabel = node('text', {
      x: WIDTH - MARGIN.right - 4,
      y: y - 5,
      fill: '#f87171',
      'font-size': 10,
      'text-anchor': 'end',
    });
    hLabel.textContent = hLine.label;
    svg.appendChild(hLabel);
  }

  for (const item of series) {
    const points = downsample(item.points);
    let d = '';
    for (let i = 0; i < points.length; i += 1) {
      const x = mapX(points[i][0]);
      const y = mapY(points[i][1]);
      d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)} `;
    }
    svg.appendChild(
      node('path', {
        d,
        fill: 'none',
        stroke: item.color,
        'stroke-width': item.width ?? 1.8,
        'stroke-opacity': item.opacity ?? 1,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      }),
    );
  }

  const marker = node('line', {
    x1: MARGIN.left,
    y1: MARGIN.top,
    x2: MARGIN.left,
    y2: HEIGHT - MARGIN.bottom,
    stroke: '#fbbf24',
    'stroke-width': 1,
    'stroke-dasharray': '2 4',
    opacity: 0,
  });
  svg.appendChild(marker);

  return {
    setTime(days) {
      const x = mapX(Math.max(0, Math.min(days, xMax)));
      marker.setAttribute('x1', x.toFixed(2));
      marker.setAttribute('x2', x.toFixed(2));
      marker.setAttribute('opacity', '0.85');
    },
  };
}

export function renderAltitudeChart(svg, run) {
  const points = run.samples.map((s) => [s.t / 86400, s.altitudeKm]);
  const meanPoints = movingAverage(points, orbitWindow(run));
  const reentry = run.summary.stoppedBy === 'reentry';
  const hLine = reentry
    ? {
        y: run.settings.reentryAltitudeKm,
        label: `再入阈值 ${run.settings.reentryAltitudeKm} km`,
      }
    : null;
  return drawChart(svg, {
    title: '轨道高度 (km)',
    description: `瞬时高度从 ${points[0][1].toFixed(1)} km 变化到 ${points[points.length - 1][1].toFixed(1)} km，共 ${points.length} 个采样点；粗线为单圈滑动平均。`,
    series: [
      { name: '瞬时高度', color: '#38bdf8', points, width: 1, opacity: 0.35 },
      { name: '单圈均值', color: '#5eead4', points: meanPoints, width: 2 },
    ],
    xMax: run.summary.durationS / 86400,
    hLine,
    yLabel: '高度 (km)；粗线为单圈滑动平均',
  });
}

export function renderAngleChart(svg, run) {
  const raan = unwrapDegrees(run.samples.map((s) => s.raanDeg));
  const argp = unwrapDegrees(run.samples.map((s) => s.argpDeg));
  const window = orbitWindow(run);
  const raanPoints = movingAverage(
    run.samples.map((s, i) => [s.t / 86400, raan[i]]),
    window,
  );
  const argpPoints = movingAverage(
    run.samples.map((s, i) => [s.t / 86400, argp[i]]),
    window,
  );
  return drawChart(svg, {
    title: '升交点赤经 Ω 与近地点幅角 ω (°)',
    description: `单圈滑动平均后，Ω 从 ${raan[0].toFixed(1)}° 变化到 ${raan[raan.length - 1].toFixed(1)}°，ω 从 ${argp[0].toFixed(1)}° 变化到 ${argp[argp.length - 1].toFixed(1)}°。`,
    series: [
      { name: 'Ω 升交点赤经', color: '#5eead4', points: raanPoints },
      { name: 'ω 近地点幅角', color: '#fbbf24', points: argpPoints },
    ],
    xMax: run.summary.durationS / 86400,
    yLabel: '角度 (°，单圈滑动平均)',
  });
}
