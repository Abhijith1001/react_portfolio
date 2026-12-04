'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight, ChevronsUp, Mouse, MousePointerClick, Pause, Power, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const RING_R = 30;
const RING_C = 2 * Math.PI * RING_R;

/**
 * "Hold to power up" — the visitor throws the main breaker. Holding the
 * pointer or Space fills the ring quickly; left alone it fills by itself so
 * the intro never stalls (unless the visitor paused the intro).
 */
export function PowerPrompt({ onComplete, touch, patient = false, paused = false }) {
  const ringRef = useRef(null);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;
  // While audio is still locked, wait a little longer before filling by itself:
  // the visitor's own hold is the gesture that lets the breaker and the hall be heard.
  const patientRef = useRef(patient);
  patientRef.current = patient;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let idle = 0; // seconds left alone, not counting a paused intro
    let progress = 0;
    let held = false;
    let done = false;

    const hold = (v) => {
      held = v;
      setHolding(v);
    };
    const onDown = (e) => {
      if (e.button > 0 || e.target.closest?.('button, a')) return;
      hold(true);
    };
    const onUp = () => hold(false);
    const onKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        hold(true);
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space') hold(false);
    };
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (held) progress += dt / 0.6;
      else if (!pausedRef.current) {
        idle += dt;
        if (idle > (patientRef.current ? 3.4 : 1.4)) progress += dt / 3.2;
      }
      progress = Math.min(1, progress);
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING_C * (1 - progress));
      if (progress >= 1 && !done) {
        done = true;
        doneRef.current?.();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  return (
    <motion.div
      className="pointer-events-none absolute inset-x-0 bottom-[12%] z-20 flex flex-col items-center gap-4 px-4 text-center"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.5 }}
    >
      <div className="relative grid h-[76px] w-[76px] place-items-center">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
          <circle cx="38" cy="38" r={RING_R} fill="none" stroke="rgb(148 163 184 / 0.18)" strokeWidth="3" />
          <circle
            ref={ringRef}
            cx="38"
            cy="38"
            r={RING_R}
            fill="none"
            stroke="url(#power-grad)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={RING_C}
            strokeDashoffset={RING_C}
          />
          <defs>
            <linearGradient id="power-grad" x1="0" x2="1">
              <stop offset="0" stopColor="#3B82F6" />
              <stop offset="1" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
        </svg>
        <span
          className={cn(
            'grid h-12 w-12 place-items-center rounded-full border transition-all duration-200',
            holding ? 'scale-95 border-cyan/60 bg-cyan/15 text-cyan shadow-[0_0_30px_rgb(34_211_238/0.5)]' : 'border-line-strong bg-[#070b12]/90 text-ink',
          )}
        >
          <Power size={20} />
        </span>
      </div>
      <div>
        <p className="font-mono text-[12px] font-semibold tracking-[0.32em] text-ink">HOLD TO POWER UP</p>
        <p className="mt-1.5 font-mono text-[10.5px] tracking-[0.18em] text-muted">
          {touch ? 'Touch and hold anywhere' : 'Click and hold · or hold Space'}
          {patient ? ' · sound on' : ''}
        </p>
      </div>
      <p className="flex items-center gap-2 rounded-full border border-amber-400/25 bg-[#0b0906]/80 px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-amber-300/90">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" /> DATA HALL 01 · ON STANDBY POWER
      </p>
    </motion.div>
  );
}

/** Index of the "about me" panel whose reading spot is nearest, if one is close. */
function nearestPanel(panels, walk) {
  let best = -1;
  let gap = 1.2;
  panels.forEach((m, i) => {
    const d = Math.abs(m.read - walk);
    if (d < gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}

/**
 * While the intro is paused: which panel you are at, and steps to the
 * previous and next one.
 */
function PausedBar({ director, panels, onStep, touch }) {
  const [at, setAt] = useState({ current: -1, prev: false, next: false });

  // The visitor can still walk while paused, so follow where they are.
  useEffect(() => {
    let raf = 0;
    let key = '';
    const tick = () => {
      const w = director.walkTarget;
      const next = { current: nearestPanel(panels, w), prev: panels.some((m) => m.read < w - 0.2), next: panels.some((m) => m.read > w + 0.2) };
      const k = `${next.current}|${next.prev}|${next.next}`;
      if (k !== key) {
        key = k;
        setAt(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [director, panels]);

  const panel = panels[at.current];
  const step = 'grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.07] hover:text-ink disabled:pointer-events-none disabled:opacity-30';
  return (
    <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-cyan/30 bg-[#05080f]/90 p-1 font-mono text-[10.5px] tracking-[0.12em] shadow-[0_0_24px_rgb(34_211_238/0.12)]">
      {panels.length ? (
        <button type="button" onClick={() => onStep(-1)} disabled={!at.prev} className={step} aria-label="Previous panel">
          <ChevronLeft size={16} />
        </button>
      ) : null}
      <span className="flex min-w-0 items-center gap-2 px-2">
        <Pause size={12} className="shrink-0 text-cyan" aria-hidden="true" />
        <span className="text-cyan">PAUSED</span>
        {panel ? (
          <span className="truncate text-ink/85">
            · {String(panel.index + 1).padStart(2, '0')}/{String(panel.total).padStart(2, '0')} {panel.title}
          </span>
        ) : null}
        {touch ? null : (
          <span className="hidden whitespace-nowrap text-muted/80 md:inline">
            · {panels.length ? '← → panels · ' : ''}Space resumes
          </span>
        )}
      </span>
      {panels.length ? (
        <button type="button" onClick={() => onStep(1)} disabled={!at.next} className={step} aria-label="Next panel">
          <ChevronRight size={16} />
        </button>
      ) : null}
    </div>
  );
}

/**
 * Walk progress, project markers (keyboard-accessible shortcuts to each
 * project rack) and control hints; while paused, steps between the panels.
 */
export function WalkHUD({ director, length, markers, onMarker, panels = [], onPanel, onStep, paused = false, showHints, touch }) {
  const fillRef = useRef(null);
  const dotRef = useRef(null);
  const hints = showHints && !paused;

  useEffect(() => {
    let raf = 0;
    let last = -1;
    const tick = () => {
      const p = Math.min(1, Math.max(0, director.walk / (length || 1)));
      // Transforms only (no layout), and only when the value moved.
      if (Math.abs(p - last) > 0.0004) {
        last = p;
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${p})`;
        if (dotRef.current) dotRef.current.style.transform = `translate3d(${(p * 100).toFixed(2)}%,0,0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [director, length]);

  return (
    <motion.div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 px-6 pb-6"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={{ duration: 0.5 }}
    >
      <div className="relative flex w-full justify-center">
        <motion.p
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-line bg-[#05080f]/80 px-4 py-2 font-mono text-[10.5px] tracking-[0.12em] text-muted"
          animate={{ opacity: hints ? 1 : 0, y: hints ? 0 : 6 }}
          transition={{ duration: 0.4 }}
          aria-hidden={!hints}
        >
          {touch ? (
            <>
              <span className="flex items-center gap-1.5">
                <ChevronsUp size={13} className="text-cyan" /> Swipe up to walk faster
              </span>
              <span className="flex items-center gap-1.5">
                <MousePointerClick size={13} className="text-cyan" /> Tap a glowing rack
              </span>
            </>
          ) : (
            <>
              <span className="flex items-center gap-1.5">
                <Mouse size={13} className="text-cyan" /> Scroll or ↑ ↓ to walk faster
              </span>
              <span>Space to pause and read</span>
              <span className="flex items-center gap-1.5">
                <MousePointerClick size={13} className="text-cyan" /> Click a glowing rack to inspect a project
              </span>
            </>
          )}
        </motion.p>
        <AnimatePresence>
          {paused ? (
            <motion.div
              key="paused"
              className="absolute bottom-0 flex max-w-full justify-center"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.25 }}
            >
              <PausedBar director={director} panels={panels} onStep={onStep} touch={touch} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="pointer-events-auto w-[min(620px,100%)]">
        <div className="mb-2 flex justify-between font-mono text-[9.5px] tracking-[0.22em] text-muted/80">
          <span>ENTRANCE</span>
          <span>POD B · COLD AISLE</span>
          <span>WORKSTATION</span>
        </div>
        <div className="relative h-6">
          <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-white/10" />
          <div
            ref={fillRef}
            className="absolute inset-x-0 top-1/2 h-[2px] origin-left -translate-y-1/2 rounded-full bg-gradient-to-r from-primary to-cyan"
            style={{ transform: 'scaleX(0)' }}
          />
          {panels.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onPanel?.(m.read)}
              className="group absolute top-1/2 grid h-6 w-4 -translate-x-1/2 -translate-y-1/2 place-items-center"
              style={{ left: `${m.at * 100}%` }}
              aria-label={`Go to panel: ${m.title.toLowerCase()}`}
            >
              <span
                className="h-2 w-[3px] rounded-full opacity-70 transition-[transform,opacity] group-hover:scale-y-150 group-hover:opacity-100 group-focus-visible:scale-y-150"
                style={{ background: m.accent }}
              />
              <span className="pointer-events-none absolute top-full mt-1 whitespace-nowrap rounded-md border border-line bg-[#05080f]/95 px-2 py-1 font-mono text-[9.5px] tracking-wider text-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {m.title}
              </span>
            </button>
          ))}
          {markers.map((m) => (
            <button
              key={m.index}
              type="button"
              onClick={() => onMarker(m.index)}
              className="group absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
              style={{ left: `${m.at * 100}%` }}
              aria-label={`Inspect ${m.title}`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/40 transition-transform group-hover:scale-150 group-focus-visible:scale-150"
                style={{ background: m.accent, boxShadow: `0 0 10px ${m.accent}` }}
              />
              <span className="pointer-events-none absolute bottom-full mb-1.5 whitespace-nowrap rounded-md border border-line bg-[#05080f]/95 px-2 py-1 font-mono text-[10px] tracking-wider text-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {m.title}
              </span>
            </button>
          ))}
          {/* Full-width track translated by its own width × progress; the dot sits at its left edge. */}
          <span ref={dotRef} className="pointer-events-none absolute inset-0" style={{ transform: 'translate3d(0,0,0)' }}>
            <span className="absolute top-1/2 left-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan bg-[#05080f] shadow-[0_0_12px_#22D3EE]" />
          </span>
        </div>
      </div>
    </motion.div>
  );
}

/** Details of the project behind the inspected rack. */
export function InspectPanel({ rack, onClose, onOpen }) {
  const p = rack.project;
  const accent = p.accent || '#60A5FA';
  const right = rack.side < 0;
  return (
    <motion.aside
      role="dialog"
      aria-label={`${p.title} — project rack`}
      className={cn(
        'absolute top-1/2 z-30 w-[min(380px,calc(100vw-32px))] -translate-y-1/2 overflow-hidden rounded-2xl border border-line-strong bg-[#070b13]/95 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.8)]',
        right ? 'right-4 sm:right-10' : 'left-4 sm:left-10',
      )}
      initial={{ opacity: 0, x: right ? 30 : -30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: right ? 30 : -30 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-[10px] tracking-[0.22em] text-muted">
            RACK {rack.label} · POD B
          </p>
          <button
            type="button"
            onClick={onClose}
            className="-mt-1 -mr-1 grid h-7 w-7 place-items-center rounded-lg text-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
            aria-label="Back to the aisle"
          >
            <X size={15} />
          </button>
        </div>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">{p.title}</h2>
        <p className="mt-0.5 text-xs" style={{ color: accent }}>
          {p.category}
          {p.stage ? <span className="text-muted"> · {p.stage}</span> : null}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink/80">{p.summary}</p>
        {p.tech?.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {p.tech.slice(0, 7).map((t) => (
              <span key={t} className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-px font-mono text-[10px] text-ink/75">
                {t}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpen(p.slug)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-white transition-colors hover:bg-primary/85"
          >
            Open case study <ArrowUpRight size={14} />
          </button>
          {p.links?.live ? (
            <a
              href={p.links.live}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-xs text-ink/90 transition-colors hover:bg-white/[0.06]"
            >
              Live site <ArrowUpRight size={13} />
            </a>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs text-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
          >
            Back to aisle <kbd className="rounded border border-line px-1 font-mono text-[10px]">Esc</kbd>
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
