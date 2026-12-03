import { CANVAS } from '@/data/architecture';

/** Bounding box of a node (data uses centre coordinates). */
export function box(n) {
  return { x0: n.x - n.w / 2, y0: n.y - n.h / 2, x1: n.x + n.w / 2, y1: n.y + n.h / 2, cx: n.x, cy: n.y };
}

const cubicPoint = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};

function cubic(sx, sy, c1x, c1y, c2x, c2y, ex, ey) {
  return {
    d: `M${sx},${sy} C${c1x},${c1y} ${c2x},${c2y} ${ex},${ey}`,
    mid: { x: cubicPoint(sx, c1x, c2x, ex, 0.5), y: cubicPoint(sy, c1y, c2y, ey, 0.5) },
    length: Math.hypot(ex - sx, ey - sy) * 1.15,
  };
}

/** Orthogonal route with rounded corners through the given points. */
function rounded(points, r = 16) {
  let d = `M${points[0][0]},${points[0][1]}`;
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [px, py] = points[i - 1];
    length += Math.hypot(x - px, y - py);
    if (i < points.length - 1) {
      const [nx, ny] = points[i + 1];
      const inLen = Math.hypot(x - px, y - py);
      const outLen = Math.hypot(nx - x, ny - y);
      const rr = Math.min(r, inLen / 2, outLen / 2);
      const ax = x - ((x - px) / inLen) * rr;
      const ay = y - ((y - py) / inLen) * rr;
      const bx = x + ((nx - x) / outLen) * rr;
      const by = y + ((ny - y) / outLen) * rr;
      d += ` L${ax},${ay} Q${x},${y} ${bx},${by}`;
    } else {
      d += ` L${x},${y}`;
    }
  }
  const mi = Math.floor(points.length / 2);
  const mid = { x: (points[mi - 1][0] + points[mi][0]) / 2, y: (points[mi - 1][1] + points[mi][1]) / 2 };
  return { d, mid, length };
}

/**
 * SVG path between two nodes. Vertical neighbours connect bottom→top,
 * horizontal neighbours side→side; the Kafka bar accepts connections at the
 * x position of the other node. `offset` separates parallel edges.
 */
export function edgePath(edge, byId) {
  const a = byId[edge.from];
  const b = byId[edge.to];
  if (!a || !b) return null;
  const A = box(a);
  const B = box(b);
  const off = edge.offset || 0;

  if (edge.route === 'side') {
    const gutter = CANVAS.width - 50;
    const lane = 652;
    const targetTop = B.y0;
    return rounded([
      [A.x1, A.cy],
      [gutter, A.cy],
      [gutter, lane],
      [B.cx + 30, lane],
      [B.cx + 30, targetTop],
    ]);
  }

  if (a.bar || b.bar) {
    const other = a.bar ? B : A;
    const bar = a.bar ? A : B;
    const x = Math.min(bar.x1 - 12, Math.max(bar.x0 + 12, other.cx)) + off;
    const otherAbove = other.cy < bar.cy;
    const barY = otherAbove ? bar.y0 : bar.y1;
    const otherY = otherAbove ? other.y1 : other.y0;
    const [sy, ey] = a.bar ? [barY, otherY] : [otherY, barY];
    const ox = other.cx + off;
    const [sx, ex] = a.bar ? [x, ox] : [ox, x];
    const my = (ey - sy) / 2;
    return cubic(sx, sy, sx, sy + my, ex, ey - my, ex, ey);
  }

  const dy = B.cy - A.cy;
  const vertical = Math.abs(dy) > (a.h + b.h) / 2 + 8;
  if (vertical) {
    const down = dy > 0;
    const sx = A.cx + off;
    const ex = B.cx + off;
    const sy = down ? A.y1 : A.y0;
    const ey = down ? B.y0 : B.y1;
    const my = (ey - sy) * 0.5;
    return cubic(sx, sy, sx, sy + my, ex, ey - my, ex, ey);
  }
  const right = B.cx > A.cx;
  const sx = right ? A.x1 : A.x0;
  const ex = right ? B.x0 : B.x1;
  const sy = A.cy + off;
  const ey = B.cy + off;
  const mx = (ex - sx) * 0.5;
  return cubic(sx, sy, sx + mx, sy, ex - mx, ey, ex, ey);
}
