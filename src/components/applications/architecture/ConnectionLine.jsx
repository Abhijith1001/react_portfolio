'use client';

import { memo } from 'react';
import { EDGE_KINDS } from '@/data/architecture';

/**
 * One connection in the Architecture Lab. `state` is 'normal' | 'dim' |
 * 'highlight' | 'active' (the current step of a traced flow). Packets are SVG
 * <animateMotion> dots that travel along the path.
 */
function ConnectionLine({ edge, geom, state = 'normal', packets = true, showLabel = false }) {
  if (!geom) return null;
  const kind = EDGE_KINDS[edge.kind] || EDGE_KINDS.request;
  const pathId = `edge-${edge.id}`;
  const active = state === 'active';
  const lit = active || state === 'highlight';
  const opacity = state === 'dim' ? 0.12 : lit ? 1 : 0.5;
  const dur = Math.min(4.2, Math.max(1.3, geom.length / (active ? 340 : 190)));
  const packetCount = active ? 3 : lit ? 2 : 1;

  return (
    <g style={{ opacity, transition: 'opacity 220ms ease' }}>
      {lit ? (
        <path d={geom.d} fill="none" stroke={kind.color} strokeWidth={active ? 9 : 6} strokeOpacity={active ? 0.22 : 0.12} strokeLinecap="round" />
      ) : null}
      <path
        id={pathId}
        d={geom.d}
        fill="none"
        stroke={kind.color}
        strokeWidth={active ? 2.4 : lit ? 1.8 : 1.3}
        strokeDasharray={kind.dashed ? '6 6' : undefined}
        strokeLinecap="round"
        markerEnd={`url(#arrow-${edge.kind})`}
        className={kind.dashed && lit ? 'animate-dash' : undefined}
      />
      {packets
        ? Array.from({ length: packetCount }, (_, i) => (
            <circle key={i} r={active ? 4.2 : 3} fill={active ? '#ffffff' : kind.color} style={{ filter: `drop-shadow(0 0 4px ${kind.color})` }}>
              <animateMotion dur={`${dur}s`} begin={`${(i * dur) / packetCount}s`} repeatCount="indefinite" calcMode="linear">
                <mpath href={`#${pathId}`} />
              </animateMotion>
            </circle>
          ))
        : null}
      {showLabel && edge.label ? (
        <g transform={`translate(${geom.mid.x} ${geom.mid.y})`} style={{ pointerEvents: 'none' }}>
          <rect x={-(edge.label.length * 3.3 + 8)} y={-9} width={edge.label.length * 6.6 + 16} height={18} rx={6} fill="#05080f" stroke={kind.color} strokeOpacity={0.45} />
          <text textAnchor="middle" dy="3.6" fontSize="10" fontFamily="var(--font-jetbrains), monospace" fill={kind.color}>
            {edge.label}
          </text>
        </g>
      ) : null}
    </g>
  );
}

export default memo(ConnectionLine);
