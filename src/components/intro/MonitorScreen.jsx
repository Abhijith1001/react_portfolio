'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Power, SkipForward } from 'lucide-react';
import LoginScreen from './LoginScreen';
import { useProfile } from '@/store/useContentStore';
import { cn, formatClock } from '@/lib/utils';

function Clock({ className }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  return <span className={className}>{now ? formatClock(now) : '--:--'}</span>;
}

function HelloView({ m, reduced, onInitialize, onSkip }) {
  const profile = useProfile();
  const item = (i) => ({
    initial: { opacity: 0, y: reduced ? 0 : 16, filter: reduced ? 'none' : 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { delay: reduced ? 0 : 0.15 + i * 0.16, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  });
  const tags = (profile.tagline || '').split('|').filter((t) => t.trim()).map((t) => t.trim());
  const name = profile.name?.trim().toUpperCase();
  const headingSize = m ? 'text-[58px] leading-[1.06]' : 'text-[26px] leading-tight sm:text-[44px] sm:leading-[1.06]';

  return (
    <motion.div
      className={cn('absolute inset-0 flex flex-col justify-center', m ? 'px-[110px]' : 'px-6 sm:px-12')}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: reduced ? 0 : -10 }}
      transition={{ duration: 0.4 }}
    >
      <motion.p {...item(0)} className={cn('flex items-center gap-2 font-mono tracking-[0.28em] text-cyan', m ? 'text-[14px]' : 'text-[10px]')}>
        <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_10px_#22D3EE]" /> WORKSTATION ONLINE
      </motion.p>
      <motion.h1 {...item(1)} className={cn('font-semibold tracking-tight text-ink', headingSize, m ? 'mt-7' : 'mt-4')}>
        {name ? (
          <>
            HELLO, I&apos;M{' '}
            <span className="bg-gradient-to-r from-electric via-[#7cc4ff] to-cyan bg-clip-text text-transparent">{name}.</span>
            <span className="block">A SOFTWARE DEVELOPER.</span>
          </>
        ) : (
          <>HELLO, I&apos;M A SOFTWARE DEVELOPER.</>
        )}
      </motion.h1>
      <motion.h2 {...item(2)} className={cn('font-semibold tracking-tight text-[#9fb6d9]', headingSize, m ? 'mt-3' : 'mt-2')}>
        I BUILD DIGITAL PRODUCTS.
      </motion.h2>
      <motion.p {...item(3)} className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-muted', m ? 'mt-8 text-[19px]' : 'mt-5 text-xs sm:text-sm')}>
        {tags.map((t, i) => (
          <span key={t} className="flex items-center gap-3">
            {i > 0 ? <span className="text-electric/50">|</span> : null}
            {t}
          </span>
        ))}
      </motion.p>
      <motion.div {...item(4)} className={cn('flex flex-wrap gap-3', m ? 'mt-12 gap-4' : 'mt-8')}>
        <button
          type="button"
          onClick={onInitialize}
          className={cn(
            'inline-flex items-center gap-3 rounded-xl border border-electric/40 bg-primary/90 font-semibold tracking-[0.16em] text-white shadow-[0_12px_40px_-14px_rgb(59_130_246/0.9)] transition-colors hover:bg-primary',
            m ? 'h-[60px] px-8 text-[16px]' : 'h-11 px-5 text-[11px]',
          )}
        >
          <Power size={m ? 20 : 15} /> INITIALIZE WORKSTATION
        </button>
        <button
          type="button"
          onClick={onSkip}
          className={cn(
            'inline-flex items-center gap-3 rounded-xl border border-line-strong bg-white/[0.04] font-semibold tracking-[0.16em] text-ink/90 transition-colors hover:bg-white/[0.09]',
            m ? 'h-[60px] px-8 text-[16px]' : 'h-11 px-5 text-[11px]',
          )}
        >
          <SkipForward size={m ? 20 : 15} /> SKIP INTRO
        </button>
      </motion.div>
    </motion.div>
  );
}

function EnteringView({ m }) {
  return (
    <motion.div className="absolute inset-0 grid place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
      <div className="flex flex-col items-center gap-4">
        <div className={cn('overflow-hidden rounded-full bg-white/10', m ? 'h-[4px] w-[260px]' : 'h-[3px] w-40')}>
          <motion.div className="h-full bg-gradient-to-r from-primary to-cyan" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 1.0, ease: 'easeInOut' }} />
        </div>
        <p className={cn('font-mono tracking-[0.25em] text-muted', m ? 'text-[15px]' : 'text-[10px]')}>STARTING WORKSPACE</p>
      </div>
    </motion.div>
  );
}

/**
 * The workstation's screen. `variant="monitor"` renders at the fixed 1280×720
 * design size used inside the 3D scene; `variant="overlay"` is fluid.
 */
export default function MonitorScreen({ phase, variant = 'monitor', reduced, onInitialize, onSkip, onEnter }) {
  const m = variant === 'monitor';
  if (phase === 'off') return m ? <div style={{ width: 1280, height: 720 }} /> : null;

  return (
    <motion.div
      className={cn('relative overflow-hidden select-none', m ? 'h-[720px] w-[1280px]' : 'h-full w-full rounded-2xl')}
      style={{
        background:
          'radial-gradient(120% 90% at 50% 0%, #13284a 0%, #0a1220 48%, #05080f 100%)',
      }}
      initial={m && !reduced ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(rgb(148 163 184 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(148 163 184 / 0.06) 1px, transparent 1px)',
          backgroundSize: m ? '48px 48px' : '32px 32px',
          maskImage: 'radial-gradient(ellipse at 50% 40%, black 30%, transparent 75%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-30 mix-blend-overlay"
        style={{ backgroundImage: 'repeating-linear-gradient(180deg, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 3px)' }}
      />

      <div className={cn('absolute inset-x-0 top-0 flex items-center justify-between font-mono text-muted/80', m ? 'px-8 py-5 text-[13px]' : 'px-4 py-3 text-[10px]')}>
        <span className="tracking-[0.2em]">WORKSTATION-01</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> online
          </span>
          <Clock />
        </span>
      </div>

      <AnimatePresence mode="wait">
        {phase === 'hello' ? <HelloView key="hello" m={m} reduced={reduced} onInitialize={onInitialize} onSkip={onSkip} /> : null}
        {phase === 'login' ? <LoginScreen key="login" variant={variant} reduced={reduced} onEnter={onEnter} /> : null}
        {phase === 'entering' ? <EnteringView key="entering" m={m} /> : null}
      </AnimatePresence>
    </motion.div>
  );
}
