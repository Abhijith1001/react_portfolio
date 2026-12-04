'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { sound } from '@/lib/sound';
import { cn } from '@/lib/utils';

const WIDTH = 30;
const LINES = [
  { kind: 'title', text: 'INITIALIZING DEV OS...' },
  { kind: 'step', label: 'Loading kernel modules', id: 'KRN' },
  { kind: 'step', label: 'Initializing graphics engine', id: 'GPU', waitFor: 'graphics' },
  { kind: 'step', label: 'Establishing network', id: 'NET', status: 'network' },
  { kind: 'step', label: 'Connecting database', id: 'DB' },
  { kind: 'step', label: 'Loading developer profile', id: 'USR' },
  { kind: 'step', label: 'Starting portfolio system', id: 'SYS' },
  { kind: 'final', text: 'SYSTEM STATUS: ONLINE' },
];

const lineBody = (l) => (l.kind === 'step' ? l.label + '.'.repeat(Math.max(2, WIDTH - l.label.length)) : l.text);

/**
 * Scene 1 — terminal boot. Typing, real status (graphics readiness and
 * network) and a progress bar. Calls onDone after ~3 s, or immediately with
 * reduced motion. While `paused`, the log stops typing where it is.
 */
export default function BootSequence({ graphics, reduced, fast, onDone, fading, paused = false }) {
  const graphicsRef = useRef(graphics);
  graphicsRef.current = graphics;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const [typed, setTyped] = useState(() => (reduced ? LINES.map((l) => lineBody(l).length) : []));
  const [results, setResults] = useState(() => (reduced ? LINES.map(() => 'OK') : []));
  const [current, setCurrent] = useState(reduced ? LINES.length : 0);

  useEffect(() => {
    let cancelled = false;
    const speed = fast ? 0.6 : 0.9;
    // A delay that does not count down while the intro is paused.
    const wait = (ms) =>
      new Promise((resolve) => {
        let left = ms;
        let last = performance.now();
        const tick = () => {
          const now = performance.now();
          if (!pausedRef.current) left -= now - last;
          last = now;
          if (left <= 0 || cancelled) resolve();
          else setTimeout(tick, Math.min(left, 40));
        };
        setTimeout(tick, Math.min(ms, 40));
      });

    const statusFor = (line) => {
      if (line.waitFor === 'graphics') {
        const g = graphicsRef.current;
        return g === 'fallback' ? '2D' : 'OK';
      }
      if (line.status === 'network') return navigator.onLine ? 'OK' : 'OFFLINE';
      return 'OK';
    };

    const run = async () => {
      if (reduced) {
        // Wait (briefly) for graphics so the status is truthful.
        const start = performance.now();
        while (!cancelled && graphicsRef.current === 'pending' && performance.now() - start < 4000) await wait(60);
        await wait(600);
        if (!cancelled) onDoneRef.current?.();
        return;
      }
      sound?.play('boot');
      for (let i = 0; i < LINES.length; i++) {
        if (cancelled) return;
        const line = LINES[i];
        setCurrent(i);
        const body = lineBody(line);
        const step = line.kind === 'title' ? 3 : 6;
        for (let c = 0; c <= body.length; c += step) {
          if (cancelled) return;
          setTyped((t) => {
            const next = [...t];
            next[i] = Math.min(c, body.length);
            return next;
          });
          await wait(12 * speed);
        }
        setTyped((t) => {
          const next = [...t];
          next[i] = body.length;
          return next;
        });
        if (line.waitFor === 'graphics') {
          const start = performance.now();
          while (!cancelled && graphicsRef.current === 'pending' && performance.now() - start < 7000) await wait(50);
        }
        if (line.kind === 'step') {
          setResults((r) => {
            const next = [...r];
            next[i] = statusFor(line);
            return next;
          });
          sound?.play('type');
        }
        await wait((line.kind === 'final' ? 420 : line.kind === 'title' ? 140 : 95) * speed);
      }
      setCurrent(LINES.length);
      await wait(260 * speed);
      if (!cancelled) onDoneRef.current?.();
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [reduced, fast]);

  const completed = results.filter(Boolean).length;
  const steps = LINES.filter((l) => l.kind === 'step').length;
  const progress = Math.min(1, (completed + (current >= LINES.length - 1 ? 1 : 0)) / (steps + 1));

  return (
    <motion.div
      className="absolute inset-0 z-20 flex items-center justify-center"
      initial={{ opacity: 1 }}
      animate={{ opacity: fading ? 0 : 1 }}
      transition={{ duration: reduced ? 0.3 : 0.9, ease: 'easeInOut' }}
      style={{ pointerEvents: fading ? 'none' : 'auto' }}
      aria-live="polite"
    >
      <motion.div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 55%, #0b1628 0%, #05080f 55%, #000 100%)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: progress }}
        transition={{ duration: 0.4 }}
      />
      <div className="absolute inset-0 bg-black" style={{ opacity: 1 - progress * 0.75 }} />

      <div className="relative w-full max-w-[600px] px-6 font-mono text-[12px] leading-[1.9] sm:text-[13px]">
        <div className="mb-6 flex items-center gap-2 text-[10px] tracking-[0.3em] text-muted/70 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-electric animate-pulse-soft" />
          DEV OS BOOT LOADER · v1.0
        </div>
        {LINES.map((line, i) => {
          if (i > current) return null;
          const body = lineBody(line);
          const shown = body.slice(0, typed[i] ?? 0);
          const result = results[i];
          return (
            <div
              key={i}
              className={cn(
                'whitespace-pre',
                line.kind === 'title' && 'mb-1 text-ink',
                line.kind === 'step' && 'text-muted',
                line.kind === 'final' && 'mt-2 font-semibold text-cyan',
              )}
            >
              {line.kind === 'step' ? <span className="text-electric/50">› </span> : null}
              {shown}
              {result ? (
                <span className={cn('ml-1', result === 'OK' ? 'text-cyan' : 'text-amber-400')}>{result}</span>
              ) : null}
              {i === current && !result ? <span className="ml-0.5 inline-block h-[1.05em] w-[0.6em] translate-y-[2px] animate-blink bg-electric" /> : null}
            </div>
          );
        })}
        {current >= LINES.length ? <span className="inline-block h-[1.05em] w-[0.6em] translate-y-[2px] animate-blink bg-electric" /> : null}

        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between text-[10px] tracking-[0.2em] text-muted/70 uppercase">
            <span>Loading</span>
            <span>{Math.round(progress * 100)}%</span>
          </div>
          <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-primary via-electric to-cyan"
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {LINES.filter((l) => l.kind === 'step').map((l) => {
              const idx = LINES.indexOf(l);
              const on = Boolean(results[idx]);
              return (
                <span key={l.id} className="flex items-center gap-1.5 text-[10px] tracking-[0.18em] text-muted/80">
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full transition-all duration-300',
                      on ? 'bg-electric shadow-[0_0_8px_#60A5FA]' : 'bg-white/10',
                    )}
                  />
                  {l.id}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
