import { CanvasTexture, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three';
import { hash } from '@/lib/utils';

/*
 * Procedural textures for the data hall. Everything is drawn once on 2D
 * canvases at load time — no image downloads.
 */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finish(canvas, { repeat, anisotropy = 4 } = {}) {
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.minFilter = LinearMipmapLinearFilter;
  if (repeat) {
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

const FONT = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';
const CORD_COLORS = ['#2f6fe4', '#2f6fe4', '#e7c62f', '#e7c62f', '#36b37e', '#e15252', '#dfe5ee', '#8a5cf6'];

/* --------------------------------------------------------------- rack doors */

const FACE_W = 384;
const FACE_H = 1360; // matches the 0.56 × 1.98 m door
const RAIL_L = 30;
const RAIL_R = FACE_W - 30;
const TOP = 46;
const BOTTOM = FACE_H - 44;
const UNIT = (BOTTOM - TOP) / 42;

/**
 * One rack door: the equipment stack behind a perforated steel door.
 * Returns the texture and LED positions in face space (u →, v ↓).
 */
export function createRackFace(variant, seed = 1) {
  const canvas = makeCanvas(FACE_W, FACE_H);
  const ctx = canvas.getContext('2d');
  const leds = [];
  const cords = [];
  let n = 0;
  const rnd = () => hash(seed * 977 + n++ * 13.37);
  const U = (px) => px / FACE_W;
  const V = (py) => py / FACE_H;
  const led = (x, y, kind, color) => leds.push({ u: U(x), v: V(y), kind, color, seed: rnd() });

  // Cabinet interior
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, FACE_W, FACE_H);

  // Mounting rails with U holes
  ctx.fillStyle = '#20252d';
  ctx.fillRect(RAIL_L - 12, TOP - 6, 12, BOTTOM - TOP + 12);
  ctx.fillRect(RAIL_R, TOP - 6, 12, BOTTOM - TOP + 12);
  ctx.fillStyle = '#07080a';
  for (let y = TOP; y < BOTTOM; y += UNIT / 3) {
    ctx.fillRect(RAIL_L - 8, y + 3, 4, 4);
    ctx.fillRect(RAIL_R + 4, y + 3, 4, 4);
  }

  const x0 = RAIL_L + 2;
  const w = RAIL_R - RAIL_L - 4;

  const bezel = (y, h, top = '#22272f', bottom = '#14181e') => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(x0, y + 1, w, h - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(x0, y + 1, w, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x0, y + h - 2, w, 1);
  };
  const ears = (y, h, color = '#3a414c') => {
    ctx.fillStyle = color;
    ctx.fillRect(x0 + 2, y + 3, 14, h - 6);
    ctx.fillRect(x0 + w - 16, y + 3, 14, h - 6);
  };
  const controlPanel = (y, h) => {
    led(x0 + 9, y + h * 0.35, 'power', '#3B82F6');
    led(x0 + 9, y + h * 0.7, rnd() > 0.97 ? 'amber' : 'health', rnd() > 0.97 ? '#F59E0B' : '#22C55E');
  };

  const draw = {
    blank(y, h) {
      bezel(y, h, '#101317', '#0b0d10');
      ctx.fillStyle = '#060709';
      for (let i = 0; i < 26; i++) ctx.fillRect(x0 + 34 + i * 11, y + h / 2 - 2, 6, 4);
    },
    manager(y, h) {
      bezel(y, h, '#0d0f12', '#0a0b0d');
      ctx.fillStyle = '#16191e';
      ctx.fillRect(x0 + 14, y + h * 0.3, w - 28, h * 0.4);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i < 70; i++) {
        const x = x0 + 16 + i * 4.5;
        ctx.beginPath();
        ctx.moveTo(x, y + h * 0.3);
        ctx.lineTo(x + 2, y + h * 0.7);
        ctx.stroke();
      }
    },
    patch(y, h) {
      bezel(y, h, '#15181d', '#0e1014');
      const ports = 24;
      const pw = (w - 40) / ports;
      for (let i = 0; i < ports; i++) {
        const px = x0 + 20 + i * pw + (i >= 12 ? 4 : 0);
        ctx.fillStyle = '#c9ced6';
        ctx.fillRect(px + 1, y + h * 0.3, pw - 3, h * 0.42);
        ctx.fillStyle = '#050608';
        ctx.fillRect(px + 2, y + h * 0.36, pw - 5, h * 0.3);
        if (rnd() > 0.2) {
          const color = CORD_COLORS[Math.floor(rnd() * CORD_COLORS.length)];
          ctx.fillStyle = color;
          ctx.fillRect(px + 1, y + h * 0.32, pw - 3, h * 0.36);
          // Cord drops down, then sweeps to the nearest side manager (drawn last, in front).
          const toLeft = i < 12;
          cords.push({ color, sx: px + pw / 2, sy: y + h * 0.65, drop: y + h * (1.25 + rnd() * 0.9), ex: toLeft ? x0 + 6 : x0 + w - 6 });
        }
      }
    },
    switch(y, h) {
      bezel(y, h, '#262b33', '#1a1e24');
      ears(y, h, '#2f353f');
      led(x0 + 24, y + h * 0.35, 'power', '#3B82F6');
      led(x0 + 24, y + h * 0.65, 'health', '#22C55E');
      const ports = 24;
      const pw = (w - 92) / ports;
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < ports; i++) {
          const px = x0 + 42 + i * pw + Math.floor(i / 6) * 2;
          const py = y + 4 + row * (h / 2 - 2);
          ctx.fillStyle = '#050608';
          ctx.fillRect(px, py, pw - 2, h / 2 - 7);
          if (rnd() > 0.35) {
            ctx.fillStyle = CORD_COLORS[Math.floor(rnd() * 3) * 2];
            ctx.fillRect(px, py + 1, pw - 2, h / 2 - 9);
            led(px + pw / 2 - 1, py + (row ? h / 2 - 6 : 2), 'link', rnd() > 0.88 ? '#F59E0B' : '#22C55E');
          }
        }
      }
      ctx.fillStyle = '#0c0e11';
      ctx.fillRect(x0 + w - 44, y + 5, 24, h - 10); // uplinks
      led(x0 + w - 32, y + h * 0.5, 'link', '#22D3EE');
    },
    server1u(y, h) {
      bezel(y, h, '#2a3039', '#1b2027');
      ears(y, h);
      controlPanel(y, h);
      const bays = 10;
      const bw = (w - 110) / bays;
      for (let i = 0; i < bays; i++) {
        const bx = x0 + 30 + i * bw;
        ctx.fillStyle = '#0f1216';
        ctx.fillRect(bx, y + 4, bw - 3, h - 8);
        ctx.fillStyle = '#4a515c';
        ctx.fillRect(bx + 2, y + 6, bw - 7, 3);
        led(bx + bw - 7, y + h - 8, 'activity', rnd() > 0.5 ? '#22C55E' : '#60A5FA');
      }
      ctx.fillStyle = '#0a0c0f';
      for (let i = 0; i < 9; i++) ctx.fillRect(x0 + w - 74 + i * 6, y + 5, 3, h - 10);
    },
    server2u(y, h) {
      bezel(y, h, '#2a3039', '#1a1e25');
      ears(y, h);
      controlPanel(y, h);
      const bays = 12;
      const rows = 2;
      const bw = (w - 60) / (bays / rows);
      const bh = (h - 10) / rows;
      for (let r = 0; r < rows; r++) {
        for (let i = 0; i < bays / rows; i++) {
          const bx = x0 + 30 + i * bw;
          const by = y + 5 + r * bh;
          ctx.fillStyle = '#0e1115';
          ctx.fillRect(bx, by, bw - 3, bh - 3);
          ctx.fillStyle = '#525a66';
          ctx.fillRect(bx + 3, by + bh / 2 - 3, bw - 20, 3);
          led(bx + bw - 10, by + bh / 2 - 2, 'activity', '#22C55E');
        }
      }
    },
    storage(y, h) {
      bezel(y, h, '#20252c', '#14181d');
      ears(y, h, '#343a45');
      controlPanel(y, h);
      const cols = 4;
      const rows = 3;
      const bw = (w - 44) / cols;
      const bh = (h - 10) / rows;
      for (let r = 0; r < rows; r++) {
        for (let i = 0; i < cols; i++) {
          const bx = x0 + 24 + i * bw;
          const by = y + 5 + r * bh;
          ctx.fillStyle = '#353b45';
          ctx.fillRect(bx, by, bw - 4, bh - 4);
          ctx.fillStyle = '#0c0e12';
          for (let s = 0; s < 8; s++) ctx.fillRect(bx + 8 + s * 7, by + 4, 3, bh - 12);
          ctx.fillStyle = '#5c6470';
          ctx.fillRect(bx + bw - 22, by + 3, 12, bh - 10);
          led(bx + bw - 14, by + bh - 9, 'activity', rnd() > 0.3 ? '#60A5FA' : '#22C55E');
        }
      }
    },
    gpu(y, h) {
      bezel(y, h, '#1d2228', '#121519');
      ears(y, h, '#30363f');
      controlPanel(y, h);
      // Honeycomb intake grille
      const gx = x0 + 26;
      const gy = y + 7;
      const gw = w - 52;
      const gh = h - 14;
      ctx.fillStyle = '#07080a';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.fillStyle = '#2c323b';
      for (let yy = 0; yy < gh; yy += 6) {
        for (let xx = (yy / 6) % 2 ? 3 : 0; xx < gw; xx += 6) ctx.fillRect(gx + xx, gy + yy, 3.6, 3.6);
      }
      led(x0 + w - 20, y + 10, 'power', '#22D3EE');
    },
    router(y, h) {
      bezel(y, h, '#1c2026', '#121418');
      ears(y, h, '#2e343d');
      const cards = 8;
      const cw = (w - 40) / cards;
      for (let i = 0; i < cards; i++) {
        const cx = x0 + 20 + i * cw;
        ctx.fillStyle = '#2a3038';
        ctx.fillRect(cx, y + 6, cw - 4, h - 12);
        for (let p = 0; p < 8; p++) {
          const py = y + 18 + p * ((h - 36) / 8);
          ctx.fillStyle = '#050608';
          ctx.fillRect(cx + 5, py, cw - 14, 8);
          if (rnd() > 0.3) {
            ctx.fillStyle = CORD_COLORS[2];
            ctx.fillRect(cx + 5, py + 1, cw - 14, 6);
            led(cx + cw - 7, py + 4, 'link', '#22C55E');
          }
        }
        led(cx + cw / 2, y + 11, 'health', '#22C55E');
      }
    },
  };

  const plans = {
    compute: () => {
      const s = [['patch', 1], ['manager', 1], ['switch', 1], ['blank', 1]];
      while (s.reduce((a, b) => a + b[1], 0) < 40) {
        const r = rnd();
        s.push(r < 0.5 ? ['server1u', 1] : r < 0.88 ? ['server2u', 2] : ['blank', 1]);
      }
      return s;
    },
    storage: () => {
      const s = [['switch', 1], ['blank', 1], ['server2u', 2], ['server2u', 2]];
      while (s.reduce((a, b) => a + b[1], 0) < 38) s.push(rnd() < 0.75 ? ['storage', 4] : ['blank', 1]);
      return s;
    },
    gpu: () => {
      const s = [['patch', 1], ['switch', 1], ['blank', 1]];
      while (s.reduce((a, b) => a + b[1], 0) < 37) s.push(rnd() < 0.8 ? ['gpu', 4] : ['blank', 1]);
      return s;
    },
    network: () => [
      ['patch', 1], ['manager', 1], ['patch', 1], ['manager', 1], ['patch', 1], ['manager', 1], ['patch', 1],
      ['switch', 1], ['switch', 1], ['manager', 1], ['switch', 1], ['switch', 1], ['blank', 1],
      ['router', 10], ['blank', 1], ['patch', 1], ['manager', 1], ['patch', 1], ['switch', 1], ['switch', 1],
      ['blank', 2], ['server1u', 1], ['server1u', 1], ['blank', 3],
    ],
  };

  let y = TOP;
  for (const [type, units] of plans[variant]()) {
    const h = units * UNIT;
    if (y + h > BOTTOM + 0.5) break;
    draw[type](y, h);
    y += h;
  }

  // Patch cords hang in front of the equipment.
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.92;
  cords.forEach((c) => {
    ctx.strokeStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(c.sx, c.sy);
    ctx.bezierCurveTo(c.sx, c.drop, c.ex, c.drop - 4, c.ex, c.drop + 14);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Perforated steel door over everything.
  const mesh = makeCanvas(6, 6);
  const mctx = mesh.getContext('2d');
  mctx.fillStyle = 'rgba(14,16,20,0.62)';
  mctx.fillRect(0, 0, 6, 6);
  mctx.clearRect(1, 1, 4, 4);
  ctx.fillStyle = ctx.createPattern(mesh, 'repeat');
  ctx.fillRect(0, 0, FACE_W, FACE_H);

  // Door frame, sheen and badge.
  ctx.strokeStyle = '#1a1e24';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, FACE_W - 16, FACE_H - 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, FACE_W - 32, FACE_H - 32);
  const sheen = ctx.createLinearGradient(0, 0, FACE_W, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.03)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, FACE_W, FACE_H);

  return { texture: finish(canvas), leds };
}

/* -------------------------------------------------------------- raised floor */

/** One pod pitch of 600 mm tiles: perforated in the cold aisle, solid elsewhere. */
export function createFloorTexture() {
  const tile = 128;
  const across = 9;
  const canvas = makeCanvas(tile * across, tile);
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < across; i++) {
    const x = i * tile;
    const perforated = i >= 3 && i <= 5;
    const g = ctx.createLinearGradient(x, 0, x + tile, tile);
    g.addColorStop(0, perforated ? '#5d6674' : '#77818f');
    g.addColorStop(1, perforated ? '#535b68' : '#6c7684');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, tile, tile);
    if (perforated) {
      ctx.fillStyle = '#1a1e24';
      for (let yy = 12; yy < tile - 10; yy += 8) for (let xx = 12; xx < tile - 10; xx += 8) ctx.fillRect(x + xx, yy, 4, 4);
    } else {
      for (let k = 0; k < 90; k++) {
        ctx.fillStyle = `rgba(255,255,255,${0.02 + hash(i * 100 + k) * 0.04})`;
        ctx.fillRect(x + hash(k * 7 + i) * tile, hash(k * 13 + i) * tile, 2, 2);
      }
    }
    ctx.fillStyle = '#20252c';
    ctx.fillRect(x, 0, 3, tile);
    ctx.fillRect(x, 0, tile, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 3, 3, tile - 3, 1);
  }
  return finish(canvas, { anisotropy: 8 });
}

/* --------------------------------------------------------------- rack labels */

export const LABEL_CELL = { w: 256, h: 64, cols: 4 };

/**
 * Atlas of top-of-door labels: white asset tags for ordinary racks, lit
 * accent plates for racks that hold a portfolio project.
 */
export function createLabelAtlas(entries) {
  const rows = Math.ceil(entries.length / LABEL_CELL.cols);
  const canvas = makeCanvas(LABEL_CELL.w * LABEL_CELL.cols, LABEL_CELL.h * Math.max(1, rows));
  const ctx = canvas.getContext('2d');
  entries.forEach((e, i) => {
    const x = (i % LABEL_CELL.cols) * LABEL_CELL.w;
    const y = Math.floor(i / LABEL_CELL.cols) * LABEL_CELL.h;
    if (e.project) {
      ctx.fillStyle = '#060a12';
      ctx.fillRect(x, y, LABEL_CELL.w, LABEL_CELL.h);
      ctx.strokeStyle = e.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 3, y + 3, LABEL_CELL.w - 6, LABEL_CELL.h - 6);
      ctx.fillStyle = e.accent;
      let size = 30;
      ctx.font = `700 ${size}px ${FONT}`;
      while (ctx.measureText(e.text).width > LABEL_CELL.w - 28 && size > 14) {
        size -= 2;
        ctx.font = `700 ${size}px ${FONT}`;
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(e.text, x + LABEL_CELL.w / 2, y + LABEL_CELL.h / 2 + 1);
    } else {
      ctx.fillStyle = '#d9dee6';
      ctx.fillRect(x + 8, y + 8, LABEL_CELL.w - 16, LABEL_CELL.h - 16);
      ctx.fillStyle = '#0b0e13';
      ctx.font = `700 30px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(e.text, x + 22, y + LABEL_CELL.h / 2 + 1);
      for (let b = 0; b < 26; b++) {
        const bw = hash(i * 31 + b) > 0.5 ? 3 : 1.5;
        ctx.fillRect(x + 128 + b * 4.4, y + 18, bw, LABEL_CELL.h - 36);
      }
    }
  });
  return finish(canvas, { anisotropy: 4 });
}

/* ------------------------------------------------------------------- signage */

export function createPodSign(name, active) {
  const canvas = makeCanvas(1024, 96);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0b0f16';
  ctx.fillRect(0, 0, 1024, 96);
  ctx.fillStyle = active ? '#3B82F6' : '#334155';
  ctx.fillRect(0, 88, 1024, 8);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(`POD ${name}`, 34, 46);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `600 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('COLD AISLE', 512, 46);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 24px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('ROW A  ◂  ▸  ROW B', 990, 46);
  return finish(canvas);
}

export function createExitSign() {
  const canvas = makeCanvas(256, 96);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f9d58';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#ecfdf5';
  ctx.font = `800 46px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 108, 50);
  // Running figure
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ecfdf5';
  ctx.beginPath();
  ctx.arc(58, 22, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(52, 34);
  ctx.lineTo(44, 58);
  ctx.lineTo(28, 76);
  ctx.moveTo(44, 58);
  ctx.lineTo(62, 66);
  ctx.lineTo(66, 84);
  ctx.moveTo(52, 36);
  ctx.lineTo(72, 48);
  ctx.moveTo(50, 38);
  ctx.lineTo(32, 46);
  ctx.stroke();
  return finish(canvas);
}

/** Operations wall display (decorative telemetry for the hall itself). */
export function createNocTexture() {
  const W = 1024;
  const H = 448;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#060b14';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0d1828';
  ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 22px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('DATA HALL 01 · OPERATIONS', 20, 23);
  ctx.fillStyle = '#22c55e';
  ctx.textAlign = 'right';
  ctx.fillText('● ALL SYSTEMS NOMINAL', W - 20, 23);
  ctx.textAlign = 'left';

  const panel = (x, y, w, h, title) => {
    ctx.fillStyle = '#0a1322';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#1e2c42';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(title, x + 12, y + 16);
  };
  // Rack heat map
  panel(16, 58, 360, 372, 'RACK THERMAL MAP');
  for (let pod = 0; pod < 3; pod++) {
    for (let row = 0; row < 2; row++) {
      for (let k = 0; k < 16; k++) {
        const t = hash(pod * 97 + row * 31 + k * 7);
        ctx.fillStyle = t > 0.93 ? '#f59e0b' : t > 0.55 ? '#22d3ee' : '#3b82f6';
        ctx.globalAlpha = 0.45 + t * 0.5;
        ctx.fillRect(36 + pod * 112 + row * 46, 92 + k * 20, 40, 15);
      }
    }
  }
  ctx.globalAlpha = 1;
  // Line charts
  const chart = (x, y, w, h, title, color, s) => {
    panel(x, y, w, h, title);
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 26 + (i * (h - 36)) / 4);
      ctx.lineTo(x + w - 10, y + 26 + (i * (h - 36)) / 4);
      ctx.stroke();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const px = x + 12 + (i / 60) * (w - 24);
      const v = 0.5 + 0.22 * Math.sin(i * 0.35 + s) + 0.14 * (hash(i + s * 10) - 0.5);
      const py = y + h - 12 - v * (h - 44);
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  };
  chart(392, 58, 300, 180, 'NETWORK THROUGHPUT', '#60a5fa', 1);
  chart(708, 58, 300, 180, 'POWER DRAW', '#22d3ee', 4);
  chart(392, 250, 300, 180, 'SUPPLY AIR TEMP', '#34d399', 7);
  panel(708, 250, 300, 180, 'SUBSYSTEMS');
  ['UPS', 'COOLING', 'FIRE SUPPRESSION', 'ACCESS CONTROL', 'NETWORK CORE'].forEach((s, i) => {
    ctx.fillStyle = '#94a3b8';
    ctx.font = `500 14px ${FONT}`;
    ctx.fillText(s, 724, 290 + i * 27);
    ctx.fillStyle = '#22c55e';
    ctx.textAlign = 'right';
    ctx.fillText('OK', 990, 290 + i * 27);
    ctx.textAlign = 'left';
  });
  return finish(canvas);
}

/** Front of a computer-room air handler: louvres and a small status display. */
export function createCrahTexture() {
  const canvas = makeCanvas(256, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b9c0c9';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#8f98a4';
  for (let y = 70; y < 246; y += 9) ctx.fillRect(14, y, 228, 4);
  ctx.fillStyle = '#1b2533';
  ctx.fillRect(22, 18, 82, 36);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('SUPPLY', 30, 34);
  ctx.fillText('AIR  OK', 30, 48);
  ctx.fillStyle = '#6b7480';
  ctx.fillRect(0, 0, 256, 4);
  ctx.fillRect(126, 0, 4, 256);
  return finish(canvas);
}

/* -------------------------------------------------------------- server sled */

/** Top view of a 2U server with its lid off. */
export function createServerTopTexture() {
  const W = 256;
  const H = 400;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2a2f37';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0d1f1a';
  ctx.fillRect(8, 8, W - 16, H - 16);
  // Drive cage (front)
  ctx.fillStyle = '#3a404a';
  ctx.fillRect(8, 8, W - 16, 56);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#20252c';
    ctx.fillRect(14 + i * 29, 14, 24, 44);
  }
  // Fan wall
  for (let i = 0; i < 6; i++) {
    const cx = 26 + i * 41;
    ctx.fillStyle = '#111418';
    ctx.fillRect(cx - 18, 76, 36, 36);
    ctx.strokeStyle = '#3c434d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, 94, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 94, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // CPUs with heatsinks and DIMM banks
  [74, 182].forEach((cx) => {
    for (let d = 0; d < 6; d++) {
      ctx.fillStyle = d % 2 ? '#1c4f8f' : '#1f5aa3';
      ctx.fillRect(cx - 58 + (d < 3 ? 0 : 92) + (d % 3) * 7, 128, 4, 104);
    }
    ctx.fillStyle = '#9aa3ae';
    ctx.fillRect(cx - 30, 140, 60, 80);
    ctx.fillStyle = '#6b7480';
    for (let f = 0; f < 14; f++) ctx.fillRect(cx - 28 + f * 4.3, 142, 1.6, 76);
  });
  // PCIe risers and PSUs (rear)
  ctx.fillStyle = '#2d343e';
  ctx.fillRect(20, 262, 120, 60);
  ctx.fillStyle = '#1e7a4f';
  ctx.fillRect(28, 272, 104, 12);
  ctx.fillRect(28, 292, 104, 12);
  ctx.fillStyle = '#4b535e';
  ctx.fillRect(160, 300, 80, 44);
  ctx.fillRect(160, 348, 80, 40);
  // Cables
  ctx.strokeStyle = '#d4a20c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 120);
  ctx.bezierCurveTo(20, 200, 60, 250, 80, 262);
  ctx.stroke();
  ctx.strokeStyle = '#111';
  ctx.beginPath();
  ctx.moveTo(200, 296);
  ctx.bezierCurveTo(230, 250, 220, 200, 214, 128);
  ctx.stroke();
  return finish(canvas);
}

/** Front bezel of the pulled server, carrying the project name. */
export function drawServerBezel(canvas, title, accent) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = '#20252c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#383f49';
  ctx.fillRect(0, 0, 22, H);
  ctx.fillRect(W - 22, 0, 22, H);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#0e1115';
    ctx.fillRect(30 + i * 30, 8, 26, H - 16);
    ctx.fillStyle = '#525a66';
    ctx.fillRect(33 + i * 30, 12, 20, 3);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(48 + i * 30, H - 16, 4, 4);
  }
  ctx.fillStyle = '#0a0d12';
  ctx.fillRect(282, 10, W - 316, H - 20);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(282, 10, W - 316, H - 20);
  ctx.fillStyle = accent;
  let size = 30;
  ctx.font = `700 ${size}px ${FONT}`;
  while (ctx.measureText(title).width > W - 340 && size > 12) {
    size -= 2;
    ctx.font = `700 ${size}px ${FONT}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 282 + (W - 316) / 2, H / 2 + 1);
  ctx.textAlign = 'left';
}

export function createBezelTexture() {
  const canvas = makeCanvas(512, 96);
  return { canvas, texture: finish(canvas) };
}

/* ----------------------------------------------------------------- workstation */

/** Subtle dark wood grain for the desk top. */
export function createDeskTexture() {
  const canvas = makeCanvas(1024, 256);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#17130f';
  ctx.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 140; i++) {
    const y = hash(i) * 256;
    ctx.strokeStyle = `rgba(${60 + hash(i + 3) * 30},${44 + hash(i + 5) * 20},${30},${0.08 + hash(i + 9) * 0.12})`;
    ctx.lineWidth = 0.6 + hash(i + 11) * 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) ctx.lineTo(x, y + Math.sin(x * 0.006 + i) * 3);
    ctx.stroke();
  }
  return finish(canvas, { anisotropy: 8 });
}

/** Secondary monitor: an editor with real-looking code. */
export function createCodeScreenTexture() {
  const W = 1024;
  const H = 576;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a1220';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0f1a2c';
  ctx.fillRect(0, 0, W, 34);
  ctx.fillRect(0, 34, 180, H - 34);
  ['#f87171', '#fbbf24', '#34d399'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(20 + i * 18, 17, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = '#94a3b8';
  ['src/', '  app/', '  components/', '    intro/', '    desktop/', '  data/', '  hooks/', 'package.json'].forEach((l, i) =>
    ctx.fillText(l, 14, 64 + i * 24),
  );
  const lines = [
    [['import', '#c084fc'], [' { boot } ', '#e2e8f0'], ['from', '#c084fc'], [" './kernel'", '#86efac']],
    [],
    [['const', '#c084fc'], [' workspace ', '#e2e8f0'], ['=', '#94a3b8'], [' await', '#c084fc'], [' boot', '#60a5fa'], ['({', '#e2e8f0']],
    [['  profile', '#7dd3fc'], [": 'full-stack'", '#86efac'], [',', '#e2e8f0']],
    [['  stack', '#7dd3fc'], [': [', '#e2e8f0'], ["'next'", '#86efac'], [', ', '#e2e8f0'], ["'node'", '#86efac'], [', ', '#e2e8f0'], ["'mongo'", '#86efac'], ['],', '#e2e8f0']],
    [['  services', '#7dd3fc'], [': ', '#e2e8f0'], ['tenants', '#fbbf24'], ['.', '#e2e8f0'], ['map', '#60a5fa'], ['(', '#e2e8f0'], ['spawn', '#60a5fa'], ['),', '#e2e8f0']],
    [['});', '#e2e8f0']],
    [],
    [['workspace', '#e2e8f0'], ['.', '#94a3b8'], ['on', '#60a5fa'], ["('ready'", '#86efac'], [', () ', '#e2e8f0'], ['=>', '#c084fc'], [' {', '#e2e8f0']],
    [['  console', '#e2e8f0'], ['.', '#94a3b8'], ['log', '#60a5fa'], ["('SYSTEM STATUS: ONLINE')", '#86efac']],
    [['  ', '#e2e8f0'], ['render', '#60a5fa'], ['(<', '#e2e8f0'], ['Desktop', '#22d3ee'], [' />);', '#e2e8f0']],
    [['});', '#e2e8f0']],
  ];
  lines.forEach((tokens, i) => {
    ctx.fillStyle = '#334155';
    ctx.fillText(String(i + 1).padStart(2, ' '), 196, 64 + i * 26);
    let x = 232;
    tokens.forEach(([text, color]) => {
      ctx.fillStyle = color;
      ctx.fillText(text, x, 64 + i * 26);
      x += ctx.measureText(text).width;
    });
  });
  ctx.fillStyle = '#0f1a2c';
  ctx.fillRect(180, H - 120, W - 180, 120);
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('$ npm run build', 196, H - 88);
  ctx.fillStyle = '#86efac';
  ctx.fillText('✓ Compiled successfully', 196, H - 62);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('✓ Generating static pages', 196, H - 36);
  return finish(canvas);
}
