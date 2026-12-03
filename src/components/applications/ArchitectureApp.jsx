'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Info, Maximize2, Minus, Pause, Play, Plus, Route, X } from 'lucide-react';
import { BASIS, EDGE_KINDS, edges as detailedEdges, flows, nodeMap, nodes as detailedNodes, overview, overviewNodeMap } from '@/data/architecture';
import { useAppWindow } from '@/context/DesktopContext';
import { useSystemStore } from '@/store/useSystemStore';
import { cn } from '@/lib/utils';
import ArchitectureCanvas from './architecture/ArchitectureCanvas';
import ServiceDetails from './architecture/ServiceDetails';

const STEP_MS = 2600;

function ToolbarButton({ onClick, label, children, active, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      className={cn(
        'grid h-8 w-8 place-items-center rounded-lg border transition-colors disabled:opacity-40',
        active ? 'border-electric/50 bg-primary/20 text-ink' : 'border-line bg-white/[0.03] text-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

function Legend({ onClose }) {
  return (
    <motion.div
      className="glass-strong absolute top-3 left-3 z-20 w-64 rounded-xl p-3 text-[11px] shadow-float"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono tracking-wider text-muted uppercase">Legend</span>
        <button type="button" onClick={onClose} aria-label="Close legend" className="text-muted hover:text-ink">
          <X size={13} />
        </button>
      </div>
      <p className="mb-1.5 text-muted">Connections</p>
      <ul className="space-y-1">
        {Object.entries(EDGE_KINDS).map(([id, k]) => (
          <li key={id} className="flex items-center gap-2 text-ink/85">
            <svg width="28" height="6" aria-hidden="true">
              <line x1="0" y1="3" x2="28" y2="3" stroke={k.color} strokeWidth="2" strokeDasharray={k.dashed ? '5 4' : undefined} />
            </svg>
            {k.label}
          </li>
        ))}
      </ul>
      <p className="mt-3 mb-1.5 text-muted">Evidence</p>
      <ul className="space-y-1">
        {Object.entries(BASIS).map(([id, b]) => (
          <li key={id} className="flex items-center gap-2 text-ink/85">
            <span className="h-2 w-2 rounded-full" style={{ background: b.color }} /> {b.label}
          </li>
        ))}
        <li className="flex items-center gap-2 text-ink/85">
          <span className="h-3 w-5 rounded border border-dashed border-muted" /> Dashed box = illustrative boundary
        </li>
      </ul>
    </motion.div>
  );
}

export default function ArchitectureApp() {
  const { payload, isMobile } = useAppWindow();
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const canvasRef = useRef(null);
  // Phones open on the simpler overview; deep links (flow/node payloads) still switch to detailed.
  const [mode, setMode] = useState(isMobile ? 'overview' : 'detailed');
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);
  const [flowId, setFlowId] = useState(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [packets, setPackets] = useState(!reduced);
  const [legend, setLegend] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [banner, setBanner] = useState(true);

  const data = useMemo(
    () =>
      mode === 'overview'
        ? { nodes: overview.nodes, edges: overview.edges, byId: overviewNodeMap }
        : { nodes: detailedNodes, edges: detailedEdges, byId: nodeMap },
    [mode],
  );

  const flow = flows.find((f) => f.id === flowId) || null;
  const activeEdge = flow ? flow.steps[step]?.edge : null;

  // Open directly on a node or a flow, e.g. from the terminal: { node: 'kafka' } / { flow: 'checkout' }.
  useEffect(() => {
    if (payload?.flow && flows.some((f) => f.id === payload.flow)) {
      setMode('detailed');
      setFlowId(payload.flow);
      setStep(0);
      setPlaying(!reduced);
    } else if (payload?.node && nodeMap[payload.node]) {
      setMode('detailed');
      setSelected(payload.node);
    }
  }, [payload, reduced]);

  // Auto-advance the traced flow.
  useEffect(() => {
    if (!flow || !playing) return undefined;
    const id = setTimeout(() => {
      if (step < flow.steps.length - 1) setStep((s) => s + 1);
      else setPlaying(false);
    }, STEP_MS);
    return () => clearTimeout(id);
  }, [flow, playing, step]);

  const startFlow = (id) => {
    if (!id) {
      setFlowId(null);
      setPlaying(false);
      return;
    }
    setMode('detailed');
    setSelected(null);
    setFlowId(id);
    setStep(0);
    setPlaying(!reduced);
  };

  const switchMode = (m) => {
    setMode(m);
    setSelected(null);
    setHovered(null);
    if (m === 'overview') {
      setFlowId(null);
      setPlaying(false);
    }
    requestAnimationFrame(() => canvasRef.current?.fit());
  };

  const expandMember = useCallback((id) => {
    setMode('detailed');
    setSelected(id);
    requestAnimationFrame(() => {
      canvasRef.current?.fit();
      const n = nodeMap[id];
      if (n) canvasRef.current?.centerOn(n.x, n.y);
    });
  }, []);

  const onSelect = useCallback((id) => {
    setSelected(id);
    if (id) setPlaying(false);
  }, []);

  const selectedNode = selected ? data.byId[selected] : null;
  const zoomPct = Math.round(zoom * 100);

  return (
    <div className="@container flex h-full flex-col bg-[#070b14]">
      {/* Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-navy/90 px-3 py-2">
        <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label="Detail level">
          {[
            ['overview', 'Overview'],
            ['detailed', 'Detailed'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchMode(id)}
              aria-pressed={mode === id}
              className={cn('h-7 rounded-md px-2.5 text-xs transition-colors', mode === id ? 'bg-white/10 text-ink' : 'text-muted hover:text-ink')}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-1.5 text-xs text-muted">
          <Route size={14} className="text-cyan" aria-hidden="true" />
          <span className="sr-only @3xl:not-sr-only">Trace</span>
          <select
            value={flowId || ''}
            onChange={(e) => startFlow(e.target.value || null)}
            className="h-8 max-w-44 rounded-lg border border-line bg-surface px-2 text-xs text-ink focus:border-electric/50 focus:outline-none"
            aria-label="Trace a request flow"
          >
            <option value="">No flow</option>
            {flows.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
              </option>
            ))}
          </select>
        </label>

        <div className="ml-auto flex items-center gap-1.5">
          <ToolbarButton label={packets ? 'Hide data packets' : 'Show data packets'} active={packets} onClick={() => setPackets((p) => !p)}>
            <span className="relative block h-2 w-2 rounded-full bg-current" />
          </ToolbarButton>
          <ToolbarButton label="Legend" active={legend} onClick={() => setLegend((l) => !l)}>
            <Info size={14} />
          </ToolbarButton>
          <span className="mx-1 h-5 w-px bg-line" />
          <ToolbarButton label="Zoom out" onClick={() => canvasRef.current?.zoomOut()}>
            <Minus size={14} />
          </ToolbarButton>
          <span className="w-10 text-center font-mono text-[10.5px] text-muted tabular-nums">{zoomPct}%</span>
          <ToolbarButton label="Zoom in" onClick={() => canvasRef.current?.zoomIn()}>
            <Plus size={14} />
          </ToolbarButton>
          <ToolbarButton label="Fit to view" onClick={() => canvasRef.current?.fit()}>
            <Maximize2 size={13} />
          </ToolbarButton>
        </div>
      </div>

      {/* Honesty banner */}
      <AnimatePresence initial={false}>
        {banner ? (
          <motion.div
            className="flex shrink-0 items-start gap-2 overflow-hidden border-b border-line bg-primary/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-ink/80"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            <Info size={14} className="mt-0.5 shrink-0 text-electric" aria-hidden="true" />
            <p className="min-w-0 flex-1">
              <strong className="font-medium text-ink">Storelix — illustrative architecture model.</strong> Product surfaces and technologies are
              confirmed; service boundaries and connections (dashed) are a model drawn to explain the design, not a copy of production
              infrastructure.
            </p>
            <button type="button" onClick={() => setBanner(false)} className="shrink-0 text-muted hover:text-ink" aria-label="Dismiss note">
              <X size={14} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <ArchitectureCanvas
            ref={canvasRef}
            nodes={data.nodes}
            edges={data.edges}
            byId={data.byId}
            hovered={hovered}
            selected={selected}
            activeEdge={activeEdge}
            packets={packets ? (reduced ? 'focus' : 'all') : false}
            showBoundary={mode === 'detailed'}
            onHover={setHovered}
            onSelect={onSelect}
            onZoom={setZoom}
          />
          <AnimatePresence>{legend ? <Legend onClose={() => setLegend(false)} /> : null}</AnimatePresence>

          {!selectedNode && !flow ? (
            <p className="pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 rounded-full border border-line bg-void/70 px-3 py-1 font-mono text-[10.5px] text-muted backdrop-blur @2xl:block">
              Click a service for details · drag to pan · scroll to zoom
            </p>
          ) : null}

          {/* Flow trace caption */}
          <AnimatePresence>
            {flow ? (
              <motion.div
                className="glass-strong absolute inset-x-3 bottom-3 z-20 mx-auto max-w-2xl rounded-xl p-3 shadow-float"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] tracking-wider text-cyan uppercase">{flow.title}</span>
                  <span className="ml-auto font-mono text-[10.5px] text-muted tabular-nums">
                    {step + 1}/{flow.steps.length}
                  </span>
                  <button type="button" onClick={() => startFlow(null)} className="text-muted hover:text-ink" aria-label="Stop tracing">
                    <X size={14} />
                  </button>
                </div>
                <p className="mt-1.5 min-h-[2.6em] text-[13px] leading-snug text-ink" aria-live="polite">
                  {flow.steps[step].text}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <ToolbarButton label="Previous step" disabled={step === 0} onClick={() => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); }}>
                    <ChevronLeft size={15} />
                  </ToolbarButton>
                  <ToolbarButton
                    label={playing ? 'Pause' : 'Play'}
                    onClick={() => {
                      if (!playing && step === flow.steps.length - 1) setStep(0);
                      setPlaying((p) => !p);
                    }}
                  >
                    {playing ? <Pause size={14} /> : <Play size={14} />}
                  </ToolbarButton>
                  <ToolbarButton
                    label="Next step"
                    disabled={step === flow.steps.length - 1}
                    onClick={() => { setPlaying(false); setStep((s) => Math.min(flow.steps.length - 1, s + 1)); }}
                  >
                    <ChevronRight size={15} />
                  </ToolbarButton>
                  <div className="ml-1 flex flex-1 gap-1" aria-hidden="true">
                    {flow.steps.map((s, i) => (
                      <span key={s.edge + i} className={cn('h-1 flex-1 rounded-full transition-colors', i <= step ? 'bg-cyan' : 'bg-white/10')} />
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Details: side panel on wide windows, bottom sheet otherwise */}
        <AnimatePresence>
          {selectedNode ? (
            <motion.div
              key="details"
              className={cn(
                'z-30 border-line bg-navy',
                isMobile
                  ? 'absolute inset-x-0 bottom-0 h-[68%] rounded-t-2xl border-t shadow-window'
                  : 'absolute inset-y-0 right-0 w-[min(340px,100%)] border-l shadow-window @5xl:relative @5xl:shadow-none',
              )}
              initial={isMobile ? { y: '100%' } : { x: 40, opacity: 0 }}
              animate={isMobile ? { y: 0 } : { x: 0, opacity: 1 }}
              exit={isMobile ? { y: '100%' } : { x: 40, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            >
              <ServiceDetails
                className="h-full"
                node={selectedNode}
                edges={data.edges}
                byId={data.byId}
                detailedById={nodeMap}
                onSelect={onSelect}
                onClose={() => setSelected(null)}
                onExpandMember={expandMember}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
