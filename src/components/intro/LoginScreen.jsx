'use client';

import { motion } from 'framer-motion';
import { ArrowRight, UserRound } from 'lucide-react';
import DevOSLogo from '../shared/DevOSLogo';
import { cn } from '@/lib/utils';

/**
 * Scene 5 — DEV OS login, shown on the workstation monitor (or as an overlay
 * card on mobile and reduced-motion).
 */
export default function LoginScreen({ onEnter, variant = 'monitor', reduced }) {
  const m = variant === 'monitor';
  const item = (i) => ({
    initial: { opacity: 0, y: reduced ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: reduced ? 0 : 0.1 + i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 1.02 }}
      transition={{ duration: 0.45 }}
    >
      <motion.div {...item(0)} className={cn('mb-4', m ? 'mb-7' : '')}>
        <DevOSLogo size={m ? 76 : 52} glow />
      </motion.div>
      <motion.h2 {...item(1)} className={cn('font-semibold tracking-[0.32em] text-ink', m ? 'text-[46px]' : 'text-2xl sm:text-3xl')}>
        DEV OS
      </motion.h2>
      <motion.p {...item(2)} className={cn('mt-1 text-muted', m ? 'text-[20px]' : 'text-sm')}>
        Developer Workspace
      </motion.p>

      <motion.div {...item(3)} className={cn('flex flex-col items-center', m ? 'mt-12' : 'mt-8')}>
        <div
          className={cn(
            'grid place-items-center rounded-full border border-electric/30 bg-gradient-to-b from-elevated to-navy shadow-[0_0_40px_-8px_rgb(59_130_246/0.6)]',
            m ? 'h-[92px] w-[92px]' : 'h-16 w-16',
          )}
        >
          <UserRound size={m ? 40 : 28} className="text-electric" strokeWidth={1.6} />
        </div>
        <p className={cn('font-medium text-ink', m ? 'mt-5 text-[24px]' : 'mt-3 text-base')}>Welcome, Visitor.</p>
      </motion.div>

      <motion.div {...item(4)} className={m ? 'mt-9' : 'mt-6'}>
        <button
          type="button"
          onClick={onEnter}
          className={cn(
            'group inline-flex items-center gap-3 rounded-2xl border border-electric/40 bg-primary/90 font-semibold tracking-[0.18em] text-white shadow-[0_12px_40px_-12px_rgb(59_130_246/0.9)] transition-all hover:bg-primary hover:shadow-[0_16px_50px_-10px_rgb(59_130_246/1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan',
            m ? 'h-[64px] px-10 text-[17px]' : 'h-12 px-6 text-xs',
          )}
        >
          ENTER WORKSPACE
          <ArrowRight size={m ? 20 : 16} className="transition-transform group-hover:translate-x-1" />
        </button>
        <p className={cn('font-mono text-muted/70', m ? 'mt-4 text-[13px]' : 'mt-3 text-[10px]')}>
          Press <kbd className="rounded border border-line px-1.5 py-0.5 text-muted">Enter ↵</kbd>
        </p>
      </motion.div>
    </motion.div>
  );
}
