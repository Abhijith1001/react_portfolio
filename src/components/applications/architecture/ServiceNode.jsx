'use client';

import { memo } from 'react';
import { BASIS, GROUPS } from '@/data/architecture';
import { ICONS } from '../../shared/Icon';
import { box } from './geometry';

/**
 * A service box on the architecture canvas. Illustrative boundaries are drawn
 * with a dashed outline; confirmed features/technologies with a solid one.
 */
function ServiceNode({ node, state = 'normal', selected, onHover, onSelect }) {
  const b = box(node);
  const group = GROUPS[node.group];
  const basis = BASIS[node.basis];
  const Glyph = ICONS[node.icon] || ICONS.Boxes;
  const dim = state === 'dim';
  const lit = state === 'highlight' || selected;
  const illustrative = node.basis === 'illustrative';
  const maxChars = Math.floor((node.w - 66) / 6.3);

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(node.id);
    }
  };

  return (
    <g
      transform={`translate(${b.x0} ${b.y0})`}
      role="button"
      tabIndex={0}
      aria-label={`${node.label}. ${basis?.label || ''}. Press Enter for details.`}
      aria-pressed={selected}
      data-node
      className="cursor-pointer outline-none"
      style={{ opacity: dim ? 0.28 : 1, transition: 'opacity 220ms ease' }}
      onPointerEnter={() => onHover(node.id)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(node.id)}
      onBlur={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onKeyDown={handleKey}
    >
      {lit ? <rect x={-5} y={-5} width={node.w + 10} height={node.h + 10} rx={18} fill="none" stroke={group.color} strokeOpacity={0.35} strokeWidth={6} /> : null}
      <rect
        width={node.w}
        height={node.h}
        rx={14}
        fill={lit ? '#17263b' : '#111b2c'}
        stroke={group.color}
        strokeOpacity={lit ? 0.95 : 0.55}
        strokeWidth={selected ? 2 : 1.2}
        strokeDasharray={illustrative ? '5 4' : undefined}
      />
      <rect x={1} y={1} width={node.w - 2} height={node.h / 2} rx={13} fill="url(#node-sheen)" />

      <g transform={`translate(${node.bar ? 18 : 14} ${node.h / 2 - 15})`}>
        <rect width={30} height={30} rx={9} fill={group.color} fillOpacity={0.14} stroke={group.color} strokeOpacity={0.35} />
        <Glyph x={6} y={6} width={18} height={18} color={group.color} strokeWidth={1.8} aria-hidden="true" />
      </g>

      {node.bar ? (
        <>
          <text x={60} y={node.h / 2 + 4.5} fontSize="14" fontWeight="600" fill="#f8fafc">
            {node.label}
          </text>
          <text x={node.w - 18} y={node.h / 2 + 4} textAnchor="end" fontSize="11" fontFamily="var(--font-jetbrains), monospace" fill="#94a3b8">
            {node.sub}
          </text>
        </>
      ) : (
        <>
          <text x={54} y={node.h / 2 - 3} fontSize="13" fontWeight="600" fill="#f8fafc">
            {node.label}
          </text>
          {node.sub ? (
            <text x={54} y={node.h / 2 + 13} fontSize="10.5" fontFamily="var(--font-jetbrains), monospace" fill="#94a3b8">
              {node.sub.length > maxChars ? `${node.sub.slice(0, maxChars - 1)}…` : node.sub}
            </text>
          ) : null}
        </>
      )}

      <circle cx={node.w - 11} cy={11} r={3.5} fill={basis?.color || '#94a3b8'}>
        <title>{basis?.label}</title>
      </circle>
    </g>
  );
}

export default memo(ServiceNode);
