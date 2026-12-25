import { stateToElements, elementsToState } from '../physics/kepler.js';
import { DEG } from '../physics/constants.js';

const TWO_PI = Math.PI * 2;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const random = mulberry32(20260101);
  const out = [];
  for (let i = 0; i < 180; i += 1) {
    out.push({
      x: random(),
      y: random(),
      r: 0.35 + random() * 1.05,
      a: 0.1 + random() * 0.55,
    });
  }
  return out;
})();

// Unit-sphere graticule, stored Earth-fixed; rotated by the Earth angle at draw time.
const GRATICULE = (() => {
  const out = [];
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts = [];
    for (let lon = 0; lon <= 360; lon += 6) {
      const phi = lat * DEG;
      const lam = lon * DEG;
      pts.push([Math.cos(phi) * Math.cos(lam), Math.cos(phi) * Math.sin(lam), Math.sin(phi)]);
    }
    out.push({ pts, major: lat === 0 });
  }
  for (let lon = 0; lon < 360; lon += 30) {
    const pts = [];
    for (let lat = -90; lat <= 90; lat += 6) {
      const phi = lat * DEG;
      const lam = lon * DEG;
      pts.push([Math.cos(phi) * Math.cos(lam), Math.cos(phi) * Math.sin(lam), Math.sin(phi)]);
    }
    out.push({ pts, major: lon === 0 });
  }
  return out;
})();

export class OrbitView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.defaultYaw = -0.62;
    this.defaultPitch = 0.38;
    this.yaw = this.defaultYaw;
    this.pitch = this.defaultPitch;
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement);

    canvas.addEventListener('pointerdown', (event) => {
      this.dragging = true;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('dragging');
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      const dx = event.clientX - this.lastX;
      const dy = event.clientY - this.lastY;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      this.yaw -= dx * 0.006;
      this.pitch = Math.max(-1.15, Math.min(1.15, this.pitch + dy * 0.006));
    });
    const stop = () => {
      this.dragging = false;
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('dblclick', () => {
      this.yaw = this.defaultYaw;
      this.pitch = this.defaultPitch;
    });
    canvas.addEventListener('keydown', (event) => {
      const step = 0.08;
      if (event.key === 'ArrowLeft') this.yaw -= step;
      else if (event.key === 'ArrowRight') this.yaw += step;
      else if (event.key === 'ArrowUp') this.pitch = Math.min(1.15, this.pitch + step);
      else if (event.key === 'ArrowDown') this.pitch = Math.max(-1.15, this.pitch - step);
      else if (event.key === '0') {
        this.yaw = this.defaultYaw;
        this.pitch = this.defaultPitch;
      } else return;
      event.preventDefault();
    });

    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  project(vector, scale, cx, cy) {
    const cosYaw = Math.cos(this.yaw);
    const sinYaw = Math.sin(this.yaw);
    const cosPitch = Math.cos(this.pitch);
    const sinPitch = Math.sin(this.pitch);
    const x1 = cosYaw * vector[0] + sinYaw * vector[1];
    const y1 = -sinYaw * vector[0] + cosYaw * vector[1];
    const z1 = vector[2];
    const X = x1;
    const Y = y1 * cosPitch - z1 * sinPitch;
    const Z = y1 * sinPitch + z1 * cosPitch;
    return { x: cx + X * scale, y: cy - Y * scale, z: Z, X, Y };
  }

  draw(sample, mission) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const env = mission.environment;
    const mu = env.muM3S2;
    const R = env.earthRadiusM;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);
    const background = ctx.createLinearGradient(0, 0, 0, h);
    background.addColorStop(0, '#081222');
    background.addColorStop(1, '#03060c');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);

    for (const star of STARS) {
      ctx.globalAlpha = star.a;
      ctx.fillStyle = '#cfe6ff';
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.r, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const elements = stateToElements(
      [sample.x, sample.y, sample.z],
      [sample.vx, sample.vy, sample.vz],
      mu,
    );
    if (!Number.isFinite(elements.a)) return;

    const scale = (Math.min(w, h) * 0.43) / (elements.a * (1 + elements.e));
    const earthPx = R * scale;
    const earthAngle = env.earthRotationRadS * sample.t;

    const glow = ctx.createRadialGradient(cx, cy, earthPx * 0.92, cx, cy, earthPx * 1.35);
    glow.addColorStop(0, 'rgba(56,189,248,0.22)');
    glow.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, earthPx * 1.35, 0, TWO_PI);
    ctx.fill();

    const disk = ctx.createRadialGradient(
      cx - earthPx * 0.35,
      cy - earthPx * 0.42,
      earthPx * 0.05,
      cx,
      cy,
      earthPx * 1.02,
    );
    disk.addColorStop(0, '#2b5d8a');
    disk.addColorStop(0.55, '#12324f');
    disk.addColorStop(1, '#061321');
    ctx.fillStyle = disk;
    ctx.beginPath();
    ctx.arc(cx, cy, earthPx, 0, TWO_PI);
    ctx.fill();

    const cosT = Math.cos(earthAngle);
    const sinT = Math.sin(earthAngle);
    const minor = new Path2D();
    const major = new Path2D();
    for (const line of GRATICULE) {
      let previous = null;
      for (const p of line.pts) {
        const vector = [
          R * (cosT * p[0] - sinT * p[1]),
          R * (sinT * p[0] + cosT * p[1]),
          R * p[2],
        ];
        const q = this.project(vector, scale, cx, cy);
        if (previous && previous.z > 0 && q.z > 0) {
          const target = line.major ? major : minor;
          target.moveTo(previous.x, previous.y);
          target.lineTo(q.x, q.y);
        }
        previous = q;
      }
    }
    ctx.strokeStyle = 'rgba(120,160,200,0.18)';
    ctx.lineWidth = 0.8;
    ctx.stroke(minor);
    ctx.strokeStyle = 'rgba(94,234,212,0.30)';
    ctx.lineWidth = 1;
    ctx.stroke(major);

    ctx.save();
    ctx.shadowColor = 'rgba(94,234,212,0.75)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(94,234,212,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, earthPx, 0, TWO_PI);
    ctx.stroke();
    ctx.restore();

    const orbitPoints = [];
    const count = 360;
    for (let k = 0; k <= count; k += 1) {
      const nu = (k / count) * TWO_PI;
      const { r } = elementsToState(
        { a: elements.a, e: elements.e, i: elements.i, raan: elements.raan, argp: elements.argp, nu },
        mu,
      );
      orbitPoints.push(this.project(r, scale, cx, cy));
    }

    const front = new Path2D();
    const back = new Path2D();
    for (let k = 1; k < orbitPoints.length; k += 1) {
      const p0 = orbitPoints[k - 1];
      const p1 = orbitPoints[k];
      const hidden0 = p0.z < 0 && p0.X * p0.X + p0.Y * p0.Y < R * R;
      const hidden1 = p1.z < 0 && p1.X * p1.X + p1.Y * p1.Y < R * R;
      if (hidden0 || hidden1) continue;
      const target = (p0.z + p1.z) / 2 > 0 ? front : back;
      target.moveTo(p0.x, p0.y);
      target.lineTo(p1.x, p1.y);
    }
    ctx.strokeStyle = 'rgba(56,189,248,0.38)';
    ctx.lineWidth = 1.2;
    ctx.stroke(back);
    ctx.strokeStyle = 'rgba(94,234,212,0.95)';
    ctx.lineWidth = 1.5;
    ctx.stroke(front);

    const satellite = this.project([sample.x, sample.y, sample.z], scale, cx, cy);
    const satelliteHidden =
      satellite.z < 0 && satellite.X * satellite.X + satellite.Y * satellite.Y < R * R;

    const arrow = this.project(
      [
        sample.x + sample.vx * 240,
        sample.y + sample.vy * 240,
        sample.z + sample.vz * 240,
      ],
      scale,
      cx,
      cy,
    );
    if (!satelliteHidden && arrow.z > 0) {
      ctx.strokeStyle = 'rgba(251,191,36,0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(satellite.x, satellite.y);
      ctx.lineTo(arrow.x, arrow.y);
      ctx.stroke();
      const angle = Math.atan2(arrow.y - satellite.y, arrow.x - satellite.x);
      ctx.beginPath();
      ctx.moveTo(arrow.x, arrow.y);
      ctx.lineTo(arrow.x - 8 * Math.cos(angle - 0.4), arrow.y - 8 * Math.sin(angle - 0.4));
      ctx.moveTo(arrow.x, arrow.y);
      ctx.lineTo(arrow.x - 8 * Math.cos(angle + 0.4), arrow.y - 8 * Math.sin(angle + 0.4));
      ctx.stroke();
    }

    ctx.save();
    ctx.globalAlpha = satelliteHidden ? 0.35 : 1;
    ctx.shadowColor = '#5eead4';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#e6fffb';
    ctx.beginPath();
    ctx.arc(satellite.x, satellite.y, 4.2, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }
}
