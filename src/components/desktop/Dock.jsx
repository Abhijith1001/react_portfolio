'use client';

import { memo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';
import { APP_MAP } from '@/data/apps';
import { useVisibleApps } from '@/hooks/useVisibleApps';
import { useWindowStore } from '@/store/useWindowStore';
import { useSystemStore } from '@/store/useSystemStore';
import { activateFromDock } from '@/hooks/useWindowManager';
import AppIcon from '../shared/AppIcon';
import { cn } from '@/lib/utils';

const BASE = 48;
const MAX = 74;
const RANGE = 150;

function DockItem({ app, mouseX, magnify, running, active }) {
  const ref = useRef(null);
  const centre = useRef(null);
  const [hover, setHover] = useState(false);
  // Measure each icon once per hover of the dock (at rest size) instead of on
  // every pointer move, which forced a synchronous layout per icon per event.
  const distance = useTransform(mouseX, (val) => {
    if (val === Infinity) {
      centre.current = null;
      return RANGE;
    }
    if (centre.current === null) {
      const b = ref.current?.getBoundingClientRect();
      if (!b) return RANGE;
      centre.current = b.left + b.width / 2;
    }
    return val - centre.current;
  });
  const sizeRaw = useTransform(distance, [-RANGE, 0, RANGE], [BASE, MAX, BASE]);
  const size = useSpring(sizeRaw, { stiffness: 380, damping: 26, mass: 0.2 });

  return (
    <div className="relative flex flex-col items-center">
      <AnimatePresence>
        {hover ? (
          <motion.span
            className="glass-strong pointer-events-none absolute -top-11 rounded-lg px-2.5 py-1 text-xs whitespace-nowrap text-ink shadow-float"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
          >
            {app.title}
          </motion.span>
        ) : null}
      </AnimatePresence>
      <motion.button
        ref={ref}
        type="button"
        aria-label={`${app.title}${running ? ' (running)' : ''}`}
        onClick={() => activateFromDock(app.id)}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className="grid place-items-end rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-electric"
        style={magnify ? { width: size, height: size } : { width: BASE, height: BASE }}
        whileTap={{ scale: 0.88 }}
      >
        <AppIcon appId={app.id} fluid />
      </motion.button>
      <span
        className={cn(
          'mt-1 h-1 rounded-full transition-all duration-300',
          running ? (active ? 'w-3.5 bg-cyan shadow-[0_0_6px_#22D3EE]' : 'w-1 bg-ink/70') : 'w-1 bg-transparent',
        )}
        aria-hidden="true"
      />
    </div>
  );
}

function MinimizedTile({ appId, onRestore }) {
  const app = APP_MAP[appId];
  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6 }}
      onClick={() => onRestore(appId)}
      aria-label={`Restore ${app.title}`}
      title={`Restore ${app.title}`}
      className="group relative h-12 w-[68px] overflow-hidden rounded-lg border border-white/10 bg-navy/90 text-left shadow-float outline-none hover:border-electric/40 focus-visible:ring-2 focus-visible:ring-electric"
    >
      <span className="flex h-3 items-center gap-0.5 border-b border-white/10 bg-white/[0.05] px-1">
        <span className="h-1 w-1 rounded-full bg-[#f2716a]" />
        <span className="h-1 w-1 rounded-full bg-[#f3be4f]" />
        <span className="h-1 w-1 rounded-full bg-[#46c779]" />
      </span>
      <span className="flex items-center gap-1 px-1.5 pt-1">
        <AppIcon appId={appId} size={14} />
        <span className="truncate text-[8px] font-medium text-ink/80">{app.short}</span>
      </span>
      <span className="mx-1.5 mt-1 block h-[3px] rounded bg-white/10" />
      <span className="mx-1.5 mt-0.5 block h-[3px] w-2/3 rounded bg-white/10" />
    </motion.button>
  );
}

/** macOS-inspired dock with magnification, running/active indicators and minimised previews. */
function Dock() {
  const mouseX = useMotionValue(Infinity);
  const apps = useVisibleApps();
  const { windows, focusedId } = useWindowStore(useShallow((s) => ({ windows: s.windows, focusedId: s.focusedId })));
  const { finePointer, reduced } = useSystemStore(useShallow((s) => ({ finePointer: s.device.finePointer, reduced: s.device.reducedMotion })));
  const focusApp = useWindowStore((s) => s.focusApp);
  const magnify = finePointer && !reduced;
  const minimized = Object.values(windows)
    .filter((w) => w.minimized)
    .sort((a, b) => a.openedAt - b.openedAt)
    .map((w) => w.appId);

  return (
    <motion.nav
      aria-label="Dock"
      className="absolute bottom-3 left-1/2 z-[30] max-w-[calc(100vw-24px)] -translate-x-1/2"
      initial={{ y: reduced ? 0 : 110, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: reduced ? 0 : 0.55, type: 'spring', stiffness: 200, damping: 24 }}
    >
      <div
        className="glass flex items-end gap-2 overflow-x-auto rounded-2xl px-3 pt-2.5 pb-1.5 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.8)] no-scrollbar"
        onPointerMove={(e) => e.pointerType === 'mouse' && mouseX.set(e.clientX)}
        onPointerLeave={() => mouseX.set(Infinity)}
      >
        {apps.map((app) => (
          <DockItem
            key={app.id}
            app={app}
            mouseX={mouseX}
            magnify={magnify}
            running={Boolean(windows[app.id])}
            active={focusedId === app.id}
          />
        ))}
        <AnimatePresence>
          {minimized.length ? (
            <motion.span
              key="sep"
              className="mx-1 mb-3 h-10 w-px self-center bg-white/15"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          ) : null}
          {minimized.map((id) => (
            <div key={id} className="mb-2.5">
              <MinimizedTile appId={id} onRestore={focusApp} />
            </div>
          ))}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}

export default memo(Dock);
