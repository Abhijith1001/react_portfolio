'use client';

import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { BASIS, EDGE_KINDS, GROUPS } from '@/data/architecture';
import { cn } from '@/lib/utils';
import Icon from '../../shared/Icon';
import { Eyebrow } from '../ui';

function Connection({ edge, other, direction, onSelect }) {
  const kind = EDGE_KINDS[edge.kind];
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(other.id)}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-white/[0.05]"
      >
        {direction === 'out' ? (
          <ArrowUpRight size={13} style={{ color: kind.color }} aria-label="Outgoing" />
        ) : (
          <ArrowDownLeft size={13} style={{ color: kind.color }} aria-label="Incoming" />
        )}
        <span className="min-w-0 flex-1 truncate text-ink/90">{other.label}</span>
        {edge.label ? <span className="max-w-[45%] truncate font-mono text-[10px] text-muted">{edge.label}</span> : null}
      </button>
    </li>
  );
}

/** Detail panel for the selected node (detailed or overview mode). */
export default function ServiceDetails({ node, edges, byId, detailedById, onSelect, onClose, onExpandMember, className }) {
  if (!node) return null;
  const group = GROUPS[node.group];
  const basis = BASIS[node.basis];
  const outgoing = edges.filter((e) => e.from === node.id);
  const incoming = edges.filter((e) => e.to === node.id);

  return (
    <aside className={cn('flex flex-col overflow-hidden', className)} aria-label={`${node.label} details`}>
      <div className="flex items-start gap-3 border-b border-line p-4">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border"
          style={{ color: group.color, borderColor: `${group.color}55`, background: `${group.color}1f` }}
        >
          <Icon name={node.icon} size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold text-ink">{node.label}</h3>
          <p className="truncate font-mono text-[10.5px] text-muted">{node.sub}</p>
        </div>
        <button type="button" onClick={onClose} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted hover:bg-white/[0.06] hover:text-ink" aria-label="Close details">
          <X size={15} />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 scrollbar-thin">
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-[11px] text-ink/85">
            <span className="h-2 w-2 rounded-full" style={{ background: basis.color }} /> {basis.label}
          </span>
          <span className="rounded-md border border-line px-2 py-0.5 text-[11px] text-muted">{group.label}</span>
        </div>

        {node.description ? <p className="text-[13px] leading-relaxed text-ink/85">{node.description}</p> : null}

        {node.members ? (
          <div>
            <Eyebrow>Contains</Eyebrow>
            <ul className="mt-1.5 space-y-0.5">
              {node.members.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onExpandMember(id)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-ink/90 transition-colors hover:bg-white/[0.05]"
                  >
                    {detailedById?.[id]?.label || id}
                    <ArrowUpRight size={13} className="text-electric" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[11px] text-muted">Opens the detailed view focused on that component.</p>
          </div>
        ) : null}

        {node.responsibilities?.length ? (
          <div>
            <Eyebrow>Responsibilities</Eyebrow>
            <ul className="mt-1.5 space-y-1">
              {node.responsibilities.map((r) => (
                <li key={r} className="flex gap-2 text-xs leading-relaxed text-ink/80">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full" style={{ background: group.color }} /> {r}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {node.events && (node.events.publishes.length || node.events.consumes.length) ? (
          <div className="grid grid-cols-2 gap-3">
            {[
              ['Publishes', node.events.publishes],
              ['Consumes', node.events.consumes],
            ].map(([label, list]) => (
              <div key={label}>
                <Eyebrow>{label}</Eyebrow>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {list.length ? (
                    list.map((ev) => (
                      <span key={ev} className="rounded border border-cyan/25 bg-cyan/[0.06] px-1.5 py-px font-mono text-[10px] text-cyan">
                        {ev}
                      </span>
                    ))
                  ) : (
                    <span className="font-mono text-[10px] text-muted">—</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {node.tech?.length ? (
          <div>
            <Eyebrow>Technology</Eyebrow>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {node.tech.map((t) => (
                <span key={t} className="rounded-md border border-line bg-white/[0.04] px-2 py-0.5 font-mono text-[10.5px] text-ink/85">
                  {t}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {outgoing.length || incoming.length ? (
          <div>
            <Eyebrow>Connections</Eyebrow>
            <ul className="mt-1">
              {outgoing.map((e) => (byId[e.to] ? <Connection key={e.id} edge={e} other={byId[e.to]} direction="out" onSelect={onSelect} /> : null))}
              {incoming.map((e) => (byId[e.from] ? <Connection key={e.id} edge={e} other={byId[e.from]} direction="in" onSelect={onSelect} /> : null))}
            </ul>
          </div>
        ) : null}

        {node.basis === 'illustrative' ? (
          <p className="rounded-lg border border-dashed border-line-strong px-3 py-2 text-[11px] leading-relaxed text-muted">
            This boundary is an illustrative model used to explain the design; the production code may group responsibilities differently.
          </p>
        ) : null}
      </div>
    </aside>
  );
}
