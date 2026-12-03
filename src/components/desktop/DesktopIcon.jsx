'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import AppIcon from '../shared/AppIcon';
import { launchApp } from '@/hooks/useWindowManager';
import { cn } from '@/lib/utils';

/** A desktop shortcut. Click (or Enter/Space) opens the application. */
function DesktopIcon({ app, index, reduced, running }) {
  return (
    <motion.button
      type="button"
      onClick={() => launchApp(app.id)}
      className="group flex w-[88px] flex-col items-center gap-1.5 rounded-xl px-1 py-2 outline-none focus-visible:bg-white/10"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.85 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: reduced ? 0 : 0.45 + index * 0.05, type: 'spring', stiffness: 260, damping: 22 }}
      whileHover={reduced ? undefined : { y: -3 }}
      whileTap={reduced ? undefined : { scale: 0.92 }}
      title={app.description}
    >
      <span className="relative transition-[filter] duration-200 group-hover:drop-shadow-[0_8px_18px_rgb(59_130_246/0.45)]">
        <AppIcon appId={app.id} size={54} />
        {running ? <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-void bg-cyan" aria-hidden="true" /> : null}
      </span>
      <span
        className={cn(
          'max-w-full truncate rounded-md px-1.5 py-0.5 text-[12px] font-medium text-ink/90 [text-shadow:0_1px_3px_rgb(0_0_0/0.9)] transition-colors',
          'group-hover:bg-primary/25 group-focus-visible:bg-primary/40',
        )}
      >
        {app.title}
      </span>
    </motion.button>
  );
}

export default memo(DesktopIcon);
