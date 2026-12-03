import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';

/*
 * Canvas artwork for the "about me" panels in the 3D aisle. Each panel is
 * drawn once (and again when web fonts finish loading) into a 1024×640
 * texture, so it costs one textured quad per frame.
 */

export const CARD_PX = { w: 1024, h: 640 };
/** Physical panel size in metres (same 16:10 aspect as the canvas). */
export const CARD_SIZE = { w: 0.84, h: 0.525 };

const M = 22; // margin left for the outer glow
const X0 = M;
const Y0 = M;
const PW = CARD_PX.w - M * 2;
const PH = CARD_PX.h - M * 2;
const PAD = 52;
const LEFT = X0 + PAD;
const RIGHT = X0 + PW - PAD;
const INNER = RIGHT - LEFT;
const FOOT = Y0 + PH - 64; // footer divider

const INK = '#F1F5F9';
const BODY = '#AEBBCD';
const MUTED = 'rgba(148,163,184,0.85)';

function families() {
  const css = typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null;
  const sans = css?.getPropertyValue('--font-inter').trim();
  const mono = css?.getPropertyValue('--font-jetbrains').trim();
  return {
    sans: `${sans ? `${sans}, ` : ''}Inter, "Segoe UI", system-ui, sans-serif`,
    mono: `${mono ? `${mono}, ` : ''}"JetBrains Mono", Consolas, monospace`,
  };
}

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function setFont(ctx, weight, size, family, spacing = 0) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.letterSpacing = `${spacing}px`;
}

function wrap(ctx, text, maxW, maxLines = Infinity) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (!line || ctx.measureText(test).width <= maxW) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last.trimEnd()}…`;
    return kept;
  }
  return lines;
}

/** Largest font size (down to `min`) at which `text` fits in `maxLines` lines. */
function fit(ctx, text, weight, size, min, family, maxW, maxLines = 1, spacing = 0) {
  let s = size;
  for (;;) {
    setFont(ctx, weight, s, family, spacing);
    const lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines || s <= min) return { size: s, lines: wrap(ctx, text, maxW, maxLines) };
    s -= 2;
  }
}

function paragraph(ctx, lines, x, y, lh) {
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + (lines.length - 1) * lh;
}

/** A row of pill chips; returns the x after the last chip. */
function chips(ctx, list, x, y, F, accent, { size = 22, h = 42, gap = 10, maxX = RIGHT, mono = false } = {}) {
  setFont(ctx, 500, size, mono ? F.mono : F.sans);
  let cx = x;
  for (const label of list) {
    const w = ctx.measureText(label).width + 30;
    if (cx + w > maxX) break;
    rr(ctx, cx, y, w, h, h / 2);
    ctx.fillStyle = rgba(accent, 0.1);
    ctx.fill();
    ctx.strokeStyle = rgba(accent, 0.38);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx + 15, y + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    cx += w + gap;
  }
  return cx;
}

function frame(ctx, card, meta, F) {
  const { accent } = card;
  ctx.clearRect(0, 0, CARD_PX.w, CARD_PX.h);

  // Outer glow + panel body
  ctx.save();
  ctx.shadowColor = rgba(accent, 0.5);
  ctx.shadowBlur = 24;
  rr(ctx, X0, Y0, PW, PH, 30);
  ctx.fillStyle = 'rgba(8,13,24,0.96)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  rr(ctx, X0, Y0, PW, PH, 30);
  ctx.clip();
  const body = ctx.createLinearGradient(0, Y0, 0, Y0 + PH);
  body.addColorStop(0, 'rgba(17,29,50,0.97)');
  body.addColorStop(1, 'rgba(6,10,19,0.97)');
  ctx.fillStyle = body;
  ctx.fillRect(X0, Y0, PW, PH);
  const wash = ctx.createRadialGradient(X0 + 140, Y0 + 30, 0, X0 + 140, Y0 + 30, 560);
  wash.addColorStop(0, rgba(accent, 0.2));
  wash.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(X0, Y0, PW, PH);
  // Fine grid
  ctx.strokeStyle = 'rgba(148,163,184,0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = X0 + 32; x < X0 + PW; x += 32) {
    ctx.moveTo(x + 0.5, Y0);
    ctx.lineTo(x + 0.5, Y0 + PH);
  }
  for (let y = Y0 + 32; y < Y0 + PH; y += 32) {
    ctx.moveTo(X0, y + 0.5);
    ctx.lineTo(X0 + PW, y + 0.5);
  }
  ctx.stroke();
  // Accent edge along the top
  const edge = ctx.createLinearGradient(X0, 0, X0 + PW, 0);
  edge.addColorStop(0, rgba(accent, 1));
  edge.addColorStop(0.55, rgba(accent, 0.25));
  edge.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = edge;
  ctx.fillRect(X0, Y0, PW, 5);
  ctx.restore();

  rr(ctx, X0 + 1, Y0 + 1, PW - 2, PH - 2, 29);
  ctx.strokeStyle = 'rgba(148,163,184,0.26)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // HUD corner brackets
  ctx.strokeStyle = rgba(accent, 0.9);
  ctx.lineWidth = 3;
  const c = 16;
  const L = 28;
  [
    [X0 + c, Y0 + c, 1, 1],
    [X0 + PW - c, Y0 + c, -1, 1],
    [X0 + c, Y0 + PH - c, 1, -1],
    [X0 + PW - c, Y0 + PH - c, -1, -1],
  ].forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * L);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * L, y);
    ctx.stroke();
  });

  // Header: index + kicker, node label + status
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, 600, 21, F.mono, 5);
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.fillText(`${String(card.index + 1).padStart(2, '0')} · ${card.kicker}`, LEFT, Y0 + 66);
  setFont(ctx, 500, 18, F.mono, 3);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  const status = meta?.label ? `NODE ${meta.label} · LIVE` : 'LIVE';
  ctx.fillText(status, RIGHT, Y0 + 64);
  const sw = ctx.measureText(status).width;
  ctx.beginPath();
  ctx.arc(RIGHT - sw - 16, Y0 + 58, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#34D399';
  ctx.fill();
  ctx.textAlign = 'left';

  // Footer: divider, caption, progress segments
  ctx.fillStyle = 'rgba(148,163,184,0.14)';
  ctx.fillRect(LEFT, FOOT, INNER, 1.5);
  const seg = 24;
  const gap = 7;
  const segW = card.total * seg + (card.total - 1) * gap;
  for (let i = 0; i < card.total; i++) {
    rr(ctx, RIGHT - segW + i * (seg + gap), FOOT + 30, seg, 5, 2.5);
    ctx.fillStyle = i === card.index ? accent : i < card.index ? rgba(accent, 0.45) : 'rgba(148,163,184,0.2)';
    ctx.fill();
  }
  const caption = card.cta ? `${card.cta}  →` : card.footer || 'DEV OS · DATA HALL 01 · POD B';
  const cw = INNER - segW - 24;
  setFont(ctx, card.cta ? 600 : 500, 17, F.mono, 2.5);
  ctx.fillStyle = card.cta ? accent : MUTED;
  ctx.fillText(wrap(ctx, caption, cw, 1)[0] || '', LEFT, FOOT + 39);
}

/* ------------------------------------------------------------ layouts */

const LAYOUTS = {
  hello(ctx, card, F) {
    const { accent } = card;
    // Initials avatar
    const r = 64;
    const cx = RIGHT - r;
    const cy = Y0 + 172;
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, '#3B82F6');
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(accent, 0.35);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    setFont(ctx, 700, 50, F.sans, 1);
    ctx.fillStyle = '#04111f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.initials || '', cx, cy + 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    const tw = INNER - r * 2 - 40;
    const t = fit(ctx, card.title, 700, 76, 50, F.sans, tw, 1, -1);
    ctx.fillStyle = INK;
    ctx.fillText(t.lines[0], LEFT, Y0 + 170);
    setFont(ctx, 500, 31, F.sans);
    ctx.fillStyle = accent;
    ctx.fillText(wrap(ctx, card.subtitle, tw, 1)[0] || '', LEFT, Y0 + 218);
    setFont(ctx, 400, 28, F.sans);
    ctx.fillStyle = BODY;
    paragraph(ctx, wrap(ctx, card.body, INNER, 2), LEFT, Y0 + 288, 40);
    if (card.chips?.length) chips(ctx, card.chips, LEFT, FOOT - 70, F, accent);
  },

  statement(ctx, card, F) {
    const t = fit(ctx, card.title, 800, 70, 40, F.sans, INNER, 3, -0.5);
    const lh = t.size * 1.12;
    t.lines.forEach((line, i) => {
      if (i === t.lines.length - 1) {
        const g = ctx.createLinearGradient(LEFT, 0, LEFT + ctx.measureText(line).width, 0);
        g.addColorStop(0, card.accent);
        g.addColorStop(1, '#60A5FA');
        ctx.fillStyle = g;
      } else ctx.fillStyle = INK;
      ctx.fillText(line, LEFT, Y0 + 150 + i * lh);
    });
    const after = Y0 + 150 + (t.lines.length - 1) * lh;
    setFont(ctx, 400, 28, F.sans);
    ctx.fillStyle = BODY;
    paragraph(ctx, wrap(ctx, card.body, INNER, 3), LEFT, after + 64, 40);
  },

  grid(ctx, card, F) {
    const { accent } = card;
    setFont(ctx, 700, 52, F.sans, -0.5);
    ctx.fillStyle = INK;
    ctx.fillText(card.title, LEFT, Y0 + 150);
    const colW = (INNER - 18) / 2;
    const rowH = 82;
    card.items.forEach((label, i) => {
      const x = LEFT + (i % 2) * (colW + 18);
      const y = Y0 + 188 + Math.floor(i / 2) * rowH;
      rr(ctx, x, y, colW, rowH - 16, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      rr(ctx, x + 18, y + (rowH - 16) / 2 - 7, 14, 14, 4);
      ctx.fillStyle = accent;
      ctx.fill();
      const f = fit(ctx, label, 500, 27, 20, F.sans, colW - 66, 1);
      ctx.fillStyle = '#DCE3EE';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.lines[0], x + 46, y + (rowH - 16) / 2 + 1);
      ctx.textBaseline = 'alphabetic';
    });
  },

  experience(ctx, card, F) {
    const { accent } = card;
    const t = fit(ctx, card.title, 700, 56, 40, F.sans, INNER, 1, -0.5);
    ctx.fillStyle = INK;
    ctx.fillText(t.lines[0], LEFT, Y0 + 152);
    const s = fit(ctx, card.subtitle, 500, 25, 19, F.sans, INNER, 1);
    ctx.fillStyle = accent;
    ctx.fillText(s.lines[0], LEFT, Y0 + 196);
    setFont(ctx, 400, 24, F.sans);
    ctx.fillStyle = BODY;
    const bodyEnd = paragraph(ctx, wrap(ctx, card.body, INNER, 3), LEFT, Y0 + 242, 33);
    const stats = card.stats || [];
    if (stats.length) {
      const gap = 16;
      const w = (INNER - gap * (stats.length - 1)) / stats.length;
      const y = Math.max(Y0 + 300, bodyEnd + 28);
      stats.forEach((st, i) => {
        const x = LEFT + i * (w + gap);
        rr(ctx, x, y, w, 112, 16);
        ctx.fillStyle = rgba(accent, 0.07);
        ctx.fill();
        ctx.strokeStyle = rgba(accent, 0.28);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        setFont(ctx, 700, 44, F.sans, -0.5);
        ctx.fillStyle = accent;
        ctx.fillText(st.value, x + 20, y + 56);
        const l = fit(ctx, st.label, 500, 19, 15, F.sans, w - 40, 2);
        ctx.fillStyle = BODY;
        paragraph(ctx, l.lines, x + 20, y + 84, l.size + 4);
      });
      if (card.note) {
        setFont(ctx, 500, 15, F.mono, 1.5);
        ctx.fillStyle = 'rgba(148,163,184,0.6)';
        ctx.fillText(card.note.toUpperCase(), LEFT, Math.min(y + 138, FOOT - 14));
      }
    }
  },

  stack(ctx, card, F) {
    const { accent } = card;
    setFont(ctx, 700, 52, F.sans, -0.5);
    ctx.fillStyle = INK;
    ctx.fillText(card.title, LEFT, Y0 + 150);
    const rowH = 54;
    card.rows.slice(0, 6).forEach((row, i) => {
      const y = Y0 + 180 + i * rowH;
      setFont(ctx, 600, 18, F.mono, 2.5);
      ctx.fillStyle = MUTED;
      ctx.textBaseline = 'middle';
      ctx.fillText(row.label.toUpperCase(), LEFT, y + 21);
      ctx.textBaseline = 'alphabetic';
      chips(ctx, row.items, LEFT + 168, y, F, accent, { size: 23, h: 42, gap: 10 });
    });
  },

  principles(ctx, card, F) {
    const { accent } = card;
    setFont(ctx, 700, 52, F.sans, -0.5);
    ctx.fillStyle = INK;
    ctx.fillText(card.title, LEFT, Y0 + 146);
    const itemH = 104;
    card.items.forEach((it, i) => {
      const y = Y0 + 196 + i * itemH;
      setFont(ctx, 700, 22, F.mono, 2);
      ctx.fillStyle = accent;
      ctx.fillText(String(i + 1).padStart(2, '0'), LEFT, y + 26);
      ctx.fillStyle = rgba(accent, 0.35);
      ctx.fillRect(LEFT + 50, y + 8, 2, itemH - 26);
      setFont(ctx, 600, 28, F.sans);
      ctx.fillStyle = INK;
      ctx.fillText(it.title, LEFT + 72, y + 27);
      setFont(ctx, 400, 22, F.sans);
      ctx.fillStyle = BODY;
      paragraph(ctx, wrap(ctx, it.text, INNER - 72, 2), LEFT + 72, y + 60, 29);
    });
  },

  contact(ctx, card, F) {
    const { accent } = card;
    const t = fit(ctx, card.title, 800, 62, 44, F.sans, INNER, 1, -1);
    ctx.fillStyle = INK;
    ctx.fillText(t.lines[0], LEFT, Y0 + 160);
    setFont(ctx, 400, 28, F.sans);
    ctx.fillStyle = BODY;
    paragraph(ctx, wrap(ctx, card.body, INNER, 3), LEFT, Y0 + 220, 40);
    if (card.chips?.length) chips(ctx, card.chips, LEFT, FOOT - 74, F, accent, { size: 21, mono: true });
  },
};

export function drawAboutCard(canvas, card, meta) {
  const ctx = canvas.getContext('2d');
  const F = families();
  ctx.save();
  frame(ctx, card, meta, F);
  (LAYOUTS[card.layout] || LAYOUTS.statement)(ctx, card, F);
  ctx.restore();
  ctx.letterSpacing = '0px';
}

export function createAboutCardTexture(card, meta) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_PX.w;
  canvas.height = CARD_PX.h;
  drawAboutCard(canvas, card, meta);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return {
    texture,
    redraw: () => {
      drawAboutCard(canvas, card, meta);
      texture.needsUpdate = true;
    },
  };
}
