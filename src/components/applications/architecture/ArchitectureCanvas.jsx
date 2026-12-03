'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { AWS_BOUNDARY, CANVAS, EDGE_KINDS } from '@/data/architecture';
import { clamp } from '@/lib/utils';
import ConnectionLine from './ConnectionLine';
import ServiceNode from './ServiceNode';
import { edgePath } from './geometry';

const MIN_K = 0.2;
const MAX_K = 2.6;

/**
 * Pannable / zoomable SVG canvas. The view transform is written straight to
 * the DOM while dragging (no React re-render per pointer move); zoom level
 * changes are reported through `onZoom`.
 */
const ArchitectureCanvas = forwardRef(function ArchitectureCanvas(
  { nodes, edges, byId, hovered, selected, activeEdge, packets, showBoundary, onHover, onSelect, onZoom },
  ref,
) {
  const wrapRef = useRef(null);
  const gRef = useRef(null);
  const view = useRef({ x: 0, y: 0, k: 0.5 });
  const size = useRef({ w: 800, h: 500 });
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const userMoved = useRef(false);

  const apply = useCallback(() => {
    const { x, y, k } = view.current;
    gRef.current?.setAttribute('transform', `translate(${x} ${y}) scale(${k})`);
    onZoom?.(k);
  }, [onZoom]);

  // Area actually drawn (nodes, boundary, side-routed edges), so "fit" frames the
  // diagram rather than the whole canvas — matters for the compact overview on phones.
  const bounds = useMemo(() => {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    const add = (a, b, c, d) => {
      x0 = Math.min(x0, a);
      y0 = Math.min(y0, b);
      x1 = Math.max(x1, c);
      y1 = Math.max(y1, d);
    };
    nodes.forEach((n) => add(n.x - n.w / 2, n.y - n.h / 2, n.x + n.w / 2, n.y + n.h / 2));
    if (!Number.isFinite(x0)) return { x: 0, y: 0, w: CANVAS.width, h: CANVAS.height };
    if (showBoundary) add(AWS_BOUNDARY.x, AWS_BOUNDARY.y, AWS_BOUNDARY.x + AWS_BOUNDARY.width, AWS_BOUNDARY.y + AWS_BOUNDARY.height);
    if (edges.some((e) => e.route === 'side')) add(x0, y0, CANVAS.width - 40, y1);
    const m = 36;
    return { x: x0 - m, y: y0 - m, w: x1 - x0 + m * 2, h: y1 - y0 + m * 2 };
  }, [nodes, edges, showBoundary]);

  const fit = useCallback(() => {
    const { w, h } = size.current;
    const pad = 16;
    const b = bounds;
    const k = clamp(Math.min((w - pad * 2) / b.w, (h - pad * 2) / b.h), MIN_K, MAX_K);
    view.current = { k, x: (w - b.w * k) / 2 - b.x * k, y: (h - b.h * k) / 2 - b.y * k };
    userMoved.current = false;
    apply();
  }, [apply, bounds]);

  const zoomAt = useCallback(
    (factor, px, py) => {
      const v = view.current;
      const k = clamp(v.k * factor, MIN_K, MAX_K);
      const cx = px ?? size.current.w / 2;
      const cy = py ?? size.current.h / 2;
      view.current = { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
      userMoved.current = true;
      apply();
    },
    [apply],
  );

  /** Pan so a canvas point is centred (used by flow tracing and selection). */
  const centerOn = useCallback(
    (cx, cy) => {
      const v = view.current;
      view.current = { ...v, x: size.current.w / 2 - cx * v.k, y: size.current.h / 2 - cy * v.k };
      apply();
    },
    [apply],
  );

  useImperativeHandle(ref, () => ({ fit, zoomIn: () => zoomAt(1.25), zoomOut: () => zoomAt(0.8), centerOn }), [fit, zoomAt, centerOn]);

  // Keep the SVG sized to its container; refit while the user has not moved the view.
  useEffect(() => {
    const el = wrapRef.current;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      size.current = { w: width, h: height };
      if (!userMoved.current) fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  // Wheel zoom (needs a non-passive listener to stop the page scrolling).
  useEffect(() => {
    const el = wrapRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const factor = Math.exp(-(e.ctrlKey ? e.deltaY * 3 : e.deltaY) * 0.0016);
      zoomAt(factor, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const onPointerDown = (e) => {
    if (e.target.closest?.('[data-node]')) return;
    wrapRef.current.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    if (pts.length === 1) {
      gesture.current = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: view.current.x, vy: view.current.y, moved: false };
    } else if (pts.length === 2) {
      const [a, b] = pts;
      gesture.current = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y), k: view.current.k, moved: true };
    }
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    if (g.type === 'pan') {
      const dx = e.clientX - g.sx;
      const dy = e.clientY - g.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) g.moved = userMoved.current = true;
      view.current = { ...view.current, x: g.vx + dx, y: g.vy + dy };
      apply();
    } else if (g.type === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = wrapRef.current.getBoundingClientRect();
      const target = clamp((g.k * dist) / g.dist, MIN_K, MAX_K);
      zoomAt(target / view.current.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    }
  };

  const onPointerUp = (e) => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) {
      if (g?.type === 'pan' && !g.moved) onSelect(null); // click on empty canvas clears selection
      gesture.current = null;
    } else if (pointers.current.size === 1) {
      const [p] = [...pointers.current.values()];
      gesture.current = { type: 'pan', sx: p.x, sy: p.y, vx: view.current.x, vy: view.current.y, moved: true };
    }
  };

  const onKeyDown = (e) => {
    if (e.target !== wrapRef.current) return;
    const step = 60;
    const map = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (map[e.key]) {
      e.preventDefault();
      const [dx, dy] = map[e.key];
      view.current = { ...view.current, x: view.current.x + dx, y: view.current.y + dy };
      userMoved.current = true;
      apply();
    } else if (e.key === '+' || e.key === '=') zoomAt(1.2);
    else if (e.key === '-') zoomAt(0.83);
    else if (e.key === '0') fit();
  };

  const geoms = useMemo(() => Object.fromEntries(edges.map((e) => [e.id, edgePath(e, byId)])), [edges, byId]);

  // Which nodes/edges are emphasised.
  const focusId = hovered || selected;
  const related = useMemo(() => {
    if (activeEdge) {
      const e = edges.find((x) => x.id === activeEdge);
      return e ? { nodes: new Set([e.from, e.to]), edges: new Set([e.id]) } : null;
    }
    if (!focusId) return null;
    const ns = new Set([focusId]);
    const es = new Set();
    edges.forEach((e) => {
      if (e.from === focusId || e.to === focusId) {
        es.add(e.id);
        ns.add(e.from);
        ns.add(e.to);
      }
    });
    return { nodes: ns, edges: es };
  }, [activeEdge, focusId, edges]);

  const edgeState = (e) => {
    if (!related) return 'normal';
    if (activeEdge) return e.id === activeEdge ? 'active' : 'dim';
    return related.edges.has(e.id) ? 'highlight' : 'dim';
  };
  const nodeState = (n) => {
    if (!related) return 'normal';
    return related.nodes.has(n.id) ? 'highlight' : 'dim';
  };

  // Draw the active edge last so it sits on top.
  const orderedEdges = useMemo(() => {
    if (!related) return edges;
    const hi = edges.filter((e) => related.edges.has(e.id));
    return [...edges.filter((e) => !related.edges.has(e.id)), ...hi];
  }, [edges, related]);

  return (
    <div
      ref={wrapRef}
      className="relative h-full w-full cursor-grab touch-none overflow-hidden outline-none select-none focus-visible:ring-2 focus-visible:ring-electric/50 focus-visible:ring-inset active:cursor-grabbing"
      tabIndex={0}
      aria-label="Architecture diagram. Drag to pan, scroll or pinch to zoom, arrow keys to move, plus and minus to zoom, 0 to fit."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <svg className="absolute inset-0 h-full w-full" role="img" aria-label="Storelix service architecture">
        <defs>
          <pattern id="arch-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="rgb(148 163 184 / 0.07)" strokeWidth="1" />
          </pattern>
          <linearGradient id="node-sheen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          {Object.entries(EDGE_KINDS).map(([id, k]) => (
            <marker key={id} id={`arrow-${id}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,1 L9,5 L0,9 z" fill={k.color} />
            </marker>
          ))}
        </defs>
        <g ref={gRef}>
          <rect x={-2000} y={-2000} width={CANVAS.width + 4000} height={CANVAS.height + 4000} fill="url(#arch-grid)" />
          {showBoundary ? (
            <g>
              <rect
                x={AWS_BOUNDARY.x}
                y={AWS_BOUNDARY.y}
                width={AWS_BOUNDARY.width}
                height={AWS_BOUNDARY.height}
                rx={24}
                fill="rgb(245 158 11 / 0.025)"
                stroke="#F59E0B"
                strokeOpacity={0.35}
                strokeDasharray="10 8"
              />
              <text x={AWS_BOUNDARY.x + 18} y={AWS_BOUNDARY.y + 24} fontSize="11.5" fontFamily="var(--font-jetbrains), monospace" fill="#F59E0B" fillOpacity={0.75}>
                {AWS_BOUNDARY.label}
              </text>
            </g>
          ) : null}
          {orderedEdges.map((e) => {
            const st = edgeState(e);
            return (
              <ConnectionLine
                key={e.id}
                edge={e}
                geom={geoms[e.id]}
                state={st}
                packets={packets && (st !== 'dim' || !related) && (st !== 'normal' || packets === 'all')}
                showLabel={st === 'active' || st === 'highlight'}
              />
            );
          })}
          {nodes.map((n) => (
            <ServiceNode key={n.id} node={n} state={nodeState(n)} selected={selected === n.id} onHover={onHover} onSelect={onSelect} />
          ))}
        </g>
      </svg>
    </div>
  );
});

export default ArchitectureCanvas;
