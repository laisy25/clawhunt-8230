import { RAD } from '../physics/constants.js';

const NS = 'http://www.w3.org/2000/svg';
const WIDTH = 640;
const HEIGHT = 320;
const MARGIN = { left: 42, right: 14, top: 16, bottom: 28 };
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

function xOf(lon) {
  return MARGIN.left + ((lon + 180) / 360) * PLOT_WIDTH;
}

function yOf(lat) {
  return MARGIN.top + ((90 - lat) / 180) * PLOT_HEIGHT;
}

function toLatLon(sample, environment) {
  const r = Math.hypot(sample.x, sample.y, sample.z);
  const lat = Math.asin(sample.z / r) * RAD;
  let lon = Math.atan2(sample.y, sample.x) * RAD - environment.earthRotationRadS * sample.t * RAD;
  lon = ((((lon + 180) % 360) + 360) % 360) - 180;
  return { lat, lon };
}

export function renderGroundTrack(svg, run, environment) {
  clear(svg);

  const titleNode = node('title');
  titleNode.textContent = '卫星星下点地面轨迹';
  svg.appendChild(titleNode);
  const descNode = node('desc');
  descNode.textContent = `等距圆柱投影，纬度 -90° 到 90°，经度 -180° 到 180°，共 ${run.samples.length} 个采样点。`;
  svg.appendChild(descNode);

  svg.appendChild(node('rect', { x: 0, y: 0, width: WIDTH, height: HEIGHT, fill: '#081120' }));

  for (let lon = -180; lon <= 180; lon += 60) {
    svg.appendChild(
      node('line', {
        x1: xOf(lon),
        y1: MARGIN.top,
        x2: xOf(lon),
        y2: HEIGHT - MARGIN.bottom,
        stroke: '#16243a',
        'stroke-width': 1,
      }),
    );
    if (lon % 60 === 0) {
      const label = node('text', {
        x: xOf(lon),
        y: HEIGHT - 10,
        fill: '#8ea3bf',
        'font-size': 9,
        'text-anchor': 'middle',
        'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      });
      label.textContent = lon === 0 ? '0°' : `${Math.abs(lon)}°${lon < 0 ? 'W' : 'E'}`;
      svg.appendChild(label);
    }
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    svg.appendChild(
      node('line', {
        x1: MARGIN.left,
        y1: yOf(lat),
        x2: WIDTH - MARGIN.right,
        y2: yOf(lat),
        stroke: '#16243a',
        'stroke-width': 1,
      }),
    );
    const label = node('text', {
      x: MARGIN.left - 6,
      y: yOf(lat),
      fill: '#8ea3bf',
      'font-size': 9,
      'text-anchor': 'end',
      'dominant-baseline': 'middle',
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    });
    label.textContent = lat === 0 ? '0°' : `${Math.abs(lat)}°${lat < 0 ? 'S' : 'N'}`;
    svg.appendChild(label);
  }

  svg.appendChild(
    node('rect', {
      x: MARGIN.left,
      y: MARGIN.top,
      width: PLOT_WIDTH,
      height: PLOT_HEIGHT,
      fill: 'none',
      stroke: '#1e2d45',
      'stroke-width': 1,
    }),
  );

  let d = '';
  let previousLon = null;
  let first = null;
  let last = null;
  for (const sample of run.samples) {
    const { lat, lon } = toLatLon(sample, environment);
    if (!first) first = { lat, lon };
    last = { lat, lon };
    if (previousLon === null || Math.abs(lon - previousLon) > 180) {
      d += ` M ${xOf(lon).toFixed(2)} ${yOf(lat).toFixed(2)}`;
    } else {
      d += ` L ${xOf(lon).toFixed(2)} ${yOf(lat).toFixed(2)}`;
    }
    previousLon = lon;
  }
  svg.appendChild(
    node('path', {
      d,
      fill: 'none',
      stroke: '#38bdf8',
      'stroke-width': 1.1,
      'stroke-opacity': 0.55,
      'stroke-linejoin': 'round',
    }),
  );

  svg.appendChild(
    node('circle', {
      cx: xOf(first.lon).toFixed(2),
      cy: yOf(first.lat).toFixed(2),
      r: 3.2,
      fill: '#fbbf24',
      stroke: '#081120',
      'stroke-width': 1,
    }),
  );

  const endColor = run.summary.stoppedBy === 'reentry' ? '#f87171' : '#a78bfa';
  svg.appendChild(
    node('rect', {
      x: (xOf(last.lon) - 3).toFixed(2),
      y: (yOf(last.lat) - 3).toFixed(2),
      width: 6,
      height: 6,
      fill: endColor,
      stroke: '#081120',
      'stroke-width': 1,
    }),
  );

  const marker = node('g', { id: 'gt-marker', opacity: 0 });
  marker.appendChild(node('circle', { r: 9, fill: 'rgba(94,234,212,0.18)' }));
  marker.appendChild(
    node('circle', { r: 4, fill: '#e6fffb', stroke: '#5eead4', 'stroke-width': 1.5 }),
  );
  svg.appendChild(marker);
}

export function updateGroundMarker(svg, sample) {
  const marker = svg.querySelector('#gt-marker');
  if (!marker) return;
  const x = xOf(sample.lonDeg);
  const y = yOf(sample.latDeg);
  marker.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  marker.setAttribute('opacity', '1');
}
