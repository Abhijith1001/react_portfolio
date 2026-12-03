'use client';

import { forwardRef, useEffect, useRef, useState } from 'react';
import { animate, useInView } from 'framer-motion';
import { Info } from 'lucide-react';
import { useSystemStore } from '@/store/useSystemStore';
import { cn } from '@/lib/utils';

/** Scroll container used by every application (apps own their scrolling). */
export const AppScroll = forwardRef(function AppScroll({ className, children, ...rest }, ref) {
  return (
    <div ref={ref} className={cn('@container h-full overflow-y-auto overscroll-contain scrollbar-thin', className)} {...rest}>
      {children}
    </div>
  );
});

export function Eyebrow({ className, children }) {
  return <p className={cn('font-mono text-[10.5px] tracking-[0.2em] text-cyan/90 uppercase', className)}>{children}</p>;
}

export function SectionHeading({ eyebrow, title, className, children }) {
  return (
    <div className={cn('mb-4', className)}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h3 className="mt-1 text-lg font-semibold tracking-tight text-ink">{title}</h3>
      {children ? <p className="mt-1 text-sm text-muted">{children}</p> : null}
    </div>
  );
}

export function Chip({ className, children, active, onClick, title }) {
  const classes = cn(
    'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] whitespace-nowrap transition-colors',
    active ? 'border-electric/50 bg-primary/20 text-ink' : 'border-line bg-white/[0.04] text-ink/80',
    onClick && 'cursor-pointer hover:border-electric/40 hover:bg-primary/15 hover:text-ink',
    className,
  );
  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick} title={title} aria-pressed={active}>
        {children}
      </button>
    );
  }
  return (
    <span className={classes} title={title}>
      {children}
    </span>
  );
}

export function Card({ className, children, as: Cmp = 'div', ...rest }) {
  return (
    <Cmp className={cn('rounded-2xl border border-line bg-surface/60', className)} {...rest}>
      {children}
    </Cmp>
  );
}

/** Honest notices: illustrative content, pending details, simulated features. */
export function Notice({ icon: IconCmp = Info, tone = 'info', className, children }) {
  const tones = {
    info: 'border-electric/25 bg-primary/[0.08] text-ink/85',
    muted: 'border-line bg-white/[0.03] text-muted',
    warn: 'border-amber-400/25 bg-amber-400/[0.07] text-amber-100/90',
  };
  return (
    <div className={cn('flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed', tones[tone], className)}>
      <IconCmp size={14} className="mt-0.5 shrink-0 opacity-80" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Counts up to a verified value once it scrolls into view. */
export function Counter({ value, suffix = '', prefix = '', className }) {
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (!inView || reduced) {
      if (reduced) setDisplay(value);
      return undefined;
    }
    const controls = animate(0, value, {
      duration: 1.2,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, reduced, value]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

/** Monogram tile for a technology (no third-party logos are bundled). */
export function TechMonogram({ mono, color, size = 40, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid shrink-0 place-items-center rounded-xl border font-mono font-semibold', className)}
      style={{
        width: size,
        height: size,
        fontSize: size * (mono.length > 2 ? 0.27 : 0.34),
        color,
        borderColor: `${color}55`,
        background: `linear-gradient(145deg, ${color}26, ${color}0d)`,
      }}
    >
      {mono}
    </span>
  );
}

export function KeyValue({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/5 py-2 text-xs last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-ink/90">{children}</dd>
    </div>
  );
}
