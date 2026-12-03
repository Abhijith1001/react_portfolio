/**
 * Lightweight 2D (canvas) rendering of the server aisle in one-point
 * perspective. Used for the mobile/reduced-motion intro, the no-WebGL
 * fallback and the dynamic desktop wallpaper. Static geometry is pre-rendered
 * once per resize; each frame only draws LEDs and light glows.
 */
import { hash } from './utils';

/** Smooth 1D value noise in [0, 1]: eases between random levels once per unit of `x`. */
function drift(x, seed) {
  const i = Math.floor(x);
  let f = x - i;
  f = f * f * (3 - 2 * f);
  const a = hash(i + seed);
  return a + (hash(i + 1 + seed) - a) * f;
}

const CAM_Y = 1.6;
const NEAR = 0.6;
const FAR = 36;
const AISLE = 1.05;
const RACK_H = 2.2;
const PITCH = 0.62;
const FOG = 0.055;

const COLORS = [
  [59, 130, 246], // status blue
  [96, 165, 250], // activity electric blue
  [34, 211, 238], // link cyan
  [245, 158, 11], // amber
];

const fogAmount = (z) => {
  const d = FOG * z;
  return 1 - Math.exp(-d * d);
};

function mix(a, b, t) {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
}

function rgb(c, a = 1) {
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

function makeGlowSprite(size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.18, 'rgba(255,255,255,0.65)');
  grd.addColorStop(0.45, 'rgba(255,255,255,0.12)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return c;
}

function tintSprite(sprite, color) {
  const c = document.createElement('canvas');
  c.width = sprite.width;
  c.height = sprite.height;
  const g = c.getContext('2d');
  g.drawImage(sprite, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = rgb(color);
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/** True when the browser dropped this canvas's pixels (GPU reset, sleep, memory pressure). */
const isLost = (c) => !c || c.getContext('2d')?.isContextLost?.() === true;

export function createAisleRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const s = { w: 0, h: 0, f: 0, cx: 0, cy: 0, leds: [], fixtures: [], strips: [], layer: null, vignette: null };
  let sprites = [];
  let whiteSprite = null;
  // Everything below is drawn once into off-screen canvases and copied each frame. Browsers may
  // discard those pixels without warning; a canvas that comes back is blank, so rebuild then.
  let stale = true;
  let lastTime = null;
  const markStale = () => {
    stale = true;
  };
  const watch = (c) => {
    c.addEventListener('contextlost', markStale);
    c.addEventListener('contextrestored', markStale);
    return c;
  };
  watch(canvas);

  const P = (X, Y, Z) => [s.cx + (X * s.f) / Z, s.cy - ((Y - CAM_Y) * s.f) / Z];

  function poly(g, pts, fill) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }

  function line(g, a, b) {
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
  }

  function build() {
    stale = false;
    const base = makeGlowSprite();
    sprites = COLORS.map((c) => watch(tintSprite(base, c)));
    whiteSprite = watch(tintSprite(base, [210, 228, 255]));

    const { w, h } = s;
    const layer = watch(document.createElement('canvas'));
    layer.width = w;
    layer.height = h;
    const g = layer.getContext('2d');
    const bg = [5, 8, 15];

    g.fillStyle = rgb(bg);
    g.fillRect(0, 0, w, h);

    // Ceiling and floor
    poly(g, [P(-4.4, 3.1, NEAR), P(4.4, 3.1, NEAR), P(4.4, 3.1, FAR), P(-4.4, 3.1, FAR)], '#070b12');
    const floorGrad = g.createLinearGradient(0, h, 0, s.cy);
    floorGrad.addColorStop(0, '#111a28');
    floorGrad.addColorStop(1, '#070b12');
    poly(g, [P(-4.4, 0, NEAR), P(4.4, 0, NEAR), P(4.4, 0, FAR), P(-4.4, 0, FAR)], floorGrad);

    g.lineWidth = Math.max(1, s.f / 900);
    g.strokeStyle = 'rgba(148,163,184,0.07)';
    for (let z = 1.2; z < FAR; z += 0.6) line(g, P(-AISLE, 0, z), P(AISLE, 0, z));
    for (let x = -0.9; x <= 0.91; x += 0.6) line(g, P(x, 0, NEAR), P(x, 0, FAR));

    // Back wall
    const bw = P(-4.4, 3.1, FAR);
    const bw2 = P(4.4, 0, FAR);
    g.fillStyle = '#090e17';
    g.fillRect(bw[0], bw[1], bw2[0] - bw[0], bw2[1] - bw[1]);

    // Racks, far to near
    s.leds = [];
    let seed = 1;
    const count = Math.floor((FAR - 1.4) / PITCH);
    for (let k = count; k >= 0; k--) {
      const z0 = 1.4 + k * PITCH;
      const z1 = z0 + PITCH - 0.02;
      const fog = fogAmount((z0 + z1) / 2);
      [-1, 1].forEach((side) => {
        const X = side * AISLE;
        const face = mix([16, 22, 32], bg, fog);
        poly(g, [P(X, 0, z0), P(X, RACK_H, z0), P(X, RACK_H, z1), P(X, 0, z1)], rgb(face));
        // Rack body side visible beyond the front plane
        poly(g, [P(X, RACK_H, z0), P(X + side * 1.0, RACK_H, z0), P(X + side * 1.0, RACK_H, z1), P(X, RACK_H, z1)], rgb(mix([10, 14, 21], bg, fog)));
        // Server units
        g.strokeStyle = `rgba(255,255,255,${0.05 * (1 - fog)})`;
        for (let y = 0.18; y < RACK_H - 0.1; y += 0.088) line(g, P(X, y, z0 + 0.02), P(X, y, z1 - 0.02));
        // Rails
        g.strokeStyle = `rgba(148,163,184,${0.14 * (1 - fog)})`;
        line(g, P(X, 0, z0 + 0.015), P(X, RACK_H, z0 + 0.015));
        line(g, P(X, 0, z1 - 0.015), P(X, RACK_H, z1 - 0.015));

        // LEDs belonging to this rack
        const act = (side < 0 ? 0 : 0.15) + 0.5 + k * 0.05;
        for (let y = 0.22; y < RACK_H - 0.12; y += 0.088) {
          const r = hash(seed++);
          if (r < 0.35) continue;
          const kind = r > 0.985 ? 3 : r > 0.82 ? 2 : r > 0.55 ? 1 : 0;
          const zLed = z0 + 0.05 + hash(seed++) * 0.08;
          const [px, py] = P(X, y, zLed);
          const size = (0.05 * s.f) / zLed;
          if (size < 0.6) continue;
          const [rx, ry] = P(X, -y, zLed);
          s.leds.push({ x: px, y: py, rx, ry, size, kind, seed: hash(seed++), act: act + (1 - y / RACK_H) * 0.3, fog });
        }
      });
    }

    // Light fixtures and containment strips (drawn dynamically)
    s.fixtures = [];
    for (let z = 2; z < FAR - 4; z += 2.8) {
      const [x, y] = P(0, 3.08, z);
      s.fixtures.push({ x, y, size: (0.9 * s.f) / z, z, fog: fogAmount(z) });
    }
    s.strips = [-1, 1].map((side) => [P(side * AISLE, RACK_H + 0.02, 1.4), P(side * AISLE, RACK_H + 0.02, FAR)]);

    s.layer = layer;

    // Vignette layer
    const v = watch(document.createElement('canvas'));
    v.width = w;
    v.height = h;
    const vg = v.getContext('2d');
    const grd = vg.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.2, w / 2, h * 0.5, Math.max(w, h) * 0.75);
    grd.addColorStop(0, 'rgba(5,8,15,0)');
    grd.addColorStop(1, 'rgba(5,8,15,0.85)');
    vg.fillStyle = grd;
    vg.fillRect(0, 0, w, h);
    s.vignette = v;
  }

  function resize(cssW, cssH, dpr = 1) {
    s.w = Math.max(1, Math.round(cssW * dpr));
    s.h = Math.max(1, Math.round(cssH * dpr));
    canvas.width = s.w;
    canvas.height = s.h;
    s.f = Math.max(s.w * 0.62, Math.min(s.w, s.h) * 1.05);
    s.cx = s.w / 2;
    s.cy = s.h * 0.47;
    build();
  }

  /**
   * @param {number} time    seconds
   * @param {number} power   seconds since power-on (Infinity = fully on)
   * @param {object} opts    { brightness, blink }
   */
  function render(time, power = Infinity, { brightness = 1, blink = true } = {}) {
    if (!s.w) return;
    // A gap of seconds between frames means the tab was hidden or the machine slept, which is
    // when browsers drop canvas memory, often without reporting it. Rebuilding takes a few ms.
    const resumed = lastTime != null && time - lastTime > 2;
    if (stale || resumed || [s.layer, s.vignette, whiteSprite, ...sprites].some(isLost)) build();
    lastTime = time;

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // Paint the background first so a frame never builds on the previous one: if a cached layer
    // were blank, the glows and particles would otherwise smear into streaks across the screen.
    ctx.fillStyle = 'rgb(5,8,15)';
    ctx.fillRect(0, 0, s.w, s.h);
    ctx.drawImage(s.layer, 0, 0);
    ctx.globalCompositeOperation = 'lighter';

    // Ceiling fixtures
    s.fixtures.forEach((fx, i) => {
      const on = 0.3 + i * 0.22;
      if (power < on) return;
      const age = power - on;
      const flicker = age < 0.3 ? (Math.sin(age * 80) > 0 ? 1 : 0.25) : 1;
      const a = 0.55 * flicker * (1 - fx.fog) * brightness;
      ctx.globalAlpha = a;
      const sw = fx.size * 1.6;
      const sh = fx.size * 0.5;
      ctx.drawImage(whiteSprite, fx.x - sw / 2, fx.y - sh / 2, sw, sh);
      ctx.globalAlpha = a * 0.25;
      ctx.drawImage(whiteSprite, fx.x - sw, fx.y - sh * 0.2, sw * 2, sh * 6);
    });

    // Containment strips
    const strip = Math.min(1, Math.max(0, (power - 0.4) / 1.2));
    if (strip > 0) {
      ctx.globalAlpha = 0.5 * strip * brightness;
      ctx.strokeStyle = 'rgb(59,130,246)';
      ctx.lineWidth = Math.max(1, s.f / 700);
      s.strips.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      });
    }

    // LEDs and their floor reflections
    for (let i = 0; i < s.leds.length; i++) {
      const l = s.leds[i];
      if (power < l.act) continue;
      const age = power - l.act;
      let k;
      // Activity and link LEDs breathe slowly between levels instead of
      // strobing; these sprites are large and soft, so fast on/off reads as flashing.
      if (l.kind === 0) k = 0.9;
      else if (l.kind === 1) k = !blink ? 0.9 : 0.45 + 0.55 * drift(time * (0.25 + l.seed * 0.45), l.seed * 977);
      else if (l.kind === 2) k = !blink ? 0.9 : 0.6 + 0.35 * drift(time * (0.08 + l.seed * 0.12), l.seed * 311);
      else k = 0.7;
      if (age < 0.3) k *= 1 + 1.6 * (1 - age / 0.3);
      const a = Math.min(1, k * (1 - l.fog * 0.85) * brightness);
      const size = l.size * 7;
      ctx.globalAlpha = a;
      ctx.drawImage(sprites[l.kind], l.x - size / 2, l.y - size / 2, size, size);
      ctx.globalAlpha = a * 0.16;
      ctx.drawImage(sprites[l.kind], l.rx - size / 2, l.ry - size, size, size * 2.2);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(s.vignette, 0, 0);
  }

  return { resize, render };
}
