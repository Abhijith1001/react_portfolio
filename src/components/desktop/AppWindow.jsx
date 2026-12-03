'use client';

import { memo, Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { APP_MAP } from '@/data/apps';
import { useWindowStore, clampBounds, maximizedBounds, MENU_BAR_HEIGHT } from '@/store/useWindowStore';
import { useSystemStore } from '@/store/useSystemStore';
import { closeWindow, minimizeWindow } from '@/hooks/useWindowManager';
import { AppWindowContext } from '@/context/DesktopContext';
import { APP_COMPONENTS } from '../applications/registry';
import AppLoading from '../applications/AppLoading';
import AppIcon from '../shared/AppIcon';
import ErrorBoundary from '../shared/ErrorBoundary';
import { cn } from '@/lib/utils';

const SPRING = { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 };

function WindowControls({ appId, maximized, focused }) {
  const toggleMaximize = useWindowStore((s) => s.toggleMaximize);
  const btn =
    'group/ctl grid h-[13px] w-[13px] place-items-center rounded-full border border-black/25 transition-[filter,background-color] duration-150';
  const dim = !focused ? 'bg-white/15' : null;
  return (
    <div className="flex items-center gap-2" data-no-drag>
      <button type="button" aria-label="Close window" onClick={() => closeWindow(appId)} className={cn(btn, dim || 'bg-[#f2716a]', 'hover:bg-[#f2716a]')}>
        <X size={8} strokeWidth={3} className="text-black/60 opacity-0 group-hover/ctl:opacity-100 group-focus-visible/ctl:opacity-100" />
      </button>
      <button type="button" aria-label="Minimize window" onClick={() => minimizeWindow(appId)} className={cn(btn, dim || 'bg-[#f3be4f]', 'hover:bg-[#f3be4f]')}>
        <Minus size={8} strokeWidth={3} className="text-black/60 opacity-0 group-hover/ctl:opacity-100 group-focus-visible/ctl:opacity-100" />
      </button>
      <button
        type="button"
        aria-label={maximized ? 'Restore window' : 'Maximize window'}
        onClick={() => toggleMaximize(appId)}
        className={cn(btn, dim || 'bg-[#46c779]', 'hover:bg-[#46c779]')}
      >
        {maximized ? (
          <Minimize2 size={7} strokeWidth={3} className="text-black/60 opacity-0 group-hover/ctl:opacity-100 group-focus-visible/ctl:opacity-100" />
        ) : (
          <Maximize2 size={7} strokeWidth={3} className="text-black/60 opacity-0 group-hover/ctl:opacity-100 group-focus-visible/ctl:opacity-100" />
        )}
      </button>
    </div>
  );
}

/**
 * The one reusable window used by every application: open/close/minimise/
 * maximise/restore, drag, resize, focus and stacking. Position and size are
 * motion values so dragging never re-renders the app inside.
 */
function AppWindow({ appId }) {
  const win = useWindowStore((s) => s.windows[appId]);
  const focused = useWindowStore((s) => s.focusedId === appId);
  const { focusApp, toggleMaximize, setBounds, restoreAt } = useWindowStore(
    useShallow((s) => ({ focusApp: s.focusApp, toggleMaximize: s.toggleMaximize, setBounds: s.setBounds, restoreAt: s.restoreAt })),
  );
  const { vw, vh, reduced, tier } = useSystemStore(
    useShallow((s) => ({ vw: s.device.width, vh: s.device.height, reduced: s.device.reducedMotion, tier: s.device.tier })),
  );
  const developerMode = useSystemStore((s) => s.developerMode);
  const app = APP_MAP[appId];
  const AppComponent = APP_COMPONENTS[appId];

  const target = useMemo(() => {
    if (!win) return null;
    return win.maximized ? maximizedBounds(vw, vh) : clampBounds(win, vw, vh, app.minSize);
  }, [win, vw, vh, app.minSize]);

  const x = useMotionValue(target?.x ?? 0);
  const y = useMotionValue(target?.y ?? 0);
  const w = useMotionValue(target?.width ?? 600);
  const h = useMotionValue(target?.height ?? 400);
  const interacting = useRef(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    if (!target || interacting.current) return undefined;
    const opts = reduced ? { duration: 0 } : SPRING;
    const controls = [animate(x, target.x, opts), animate(y, target.y, opts), animate(w, target.width, opts), animate(h, target.height, opts)];
    return () => controls.forEach((c) => c.stop());
  }, [target, reduced, x, y, w, h]);

  const commit = useCallback(() => {
    setBounds(appId, { x: x.get(), y: y.get(), width: w.get(), height: h.get() });
  }, [appId, setBounds, x, y, w, h]);

  const onTitlePointerDown = useCallback(
    (e) => {
      if (e.button !== 0 || e.target.closest('[data-no-drag]')) return;
      e.preventDefault();
      focusApp(appId);
      const startX = e.clientX;
      const startY = e.clientY;
      let originX = x.get();
      let originY = y.get();
      let wasMax = useWindowStore.getState().windows[appId]?.maximized;
      interacting.current = true;
      document.body.style.userSelect = 'none';
      document.body.dataset.windowDrag = '';
      // Composite the window on its own layer while it moves, so each drag
      // frame is a cheap GPU translate instead of a repaint.
      if (sectionRef.current) sectionRef.current.style.willChange = 'transform';

      const move = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (wasMax) {
          if (Math.hypot(dx, dy) < 6) return;
          // Pull a maximised window off the top edge: restore it under the cursor.
          const restored = useWindowStore.getState().windows[appId];
          const rw = Math.min(restored.width, vw - 40);
          const rh = Math.min(restored.height, vh - 120);
          const ratio = (startX - x.get()) / w.get();
          originX = startX - ratio * rw;
          originY = y.get();
          w.set(rw);
          h.set(rh);
          restoreAt(appId, { x: originX, y: originY, width: rw, height: rh });
          wasMax = false;
        }
        const nx = Math.min(Math.max(originX + dx, -w.get() + 140), window.innerWidth - 140);
        const ny = Math.min(Math.max(originY + dy, MENU_BAR_HEIGHT + 4), window.innerHeight - 64);
        x.set(nx);
        y.set(ny);
      };
      const up = () => {
        interacting.current = false;
        document.body.style.userSelect = '';
        delete document.body.dataset.windowDrag;
        if (sectionRef.current) sectionRef.current.style.willChange = '';
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!wasMax) commit();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    [appId, focusApp, restoreAt, commit, x, y, w, h, vw, vh],
  );

  const onResizePointerDown = useCallback(
    (dir) => (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const state = useWindowStore.getState().windows[appId];
      if (state?.maximized) restoreAt(appId, { x: x.get(), y: y.get(), width: w.get(), height: h.get() });
      focusApp(appId);
      const startX = e.clientX;
      const startY = e.clientY;
      const sw = w.get();
      const sh = h.get();
      interacting.current = true;
      document.body.style.userSelect = 'none';
      document.body.dataset.windowDrag = '';
      const [minW, minH] = app.minSize;
      const move = (ev) => {
        if (dir.includes('e')) w.set(Math.min(Math.max(minW, sw + ev.clientX - startX), window.innerWidth - x.get() - 8));
        if (dir.includes('s')) h.set(Math.min(Math.max(minH, sh + ev.clientY - startY), window.innerHeight - y.get() - 8));
      };
      const up = () => {
        interacting.current = false;
        document.body.style.userSelect = '';
        delete document.body.dataset.windowDrag;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        commit();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    [appId, app.minSize, commit, focusApp, restoreAt, x, y, w, h],
  );

  const ctx = useMemo(
    () => ({ appId, payload: win?.payload, isMobile: false, isTablet: tier === 'tablet', close: () => closeWindow(appId) }),
    [appId, win?.payload, tier],
  );

  if (!win || !target) return null;
  const minimized = win.minimized;

  return (
    <motion.section
      ref={sectionRef}
      role="dialog"
      aria-label={app.title}
      aria-hidden={minimized || undefined}
      inert={minimized ? true : undefined}
      className="absolute top-0 left-0"
      style={{ x, y, width: w, height: h, zIndex: win.z, pointerEvents: minimized ? 'none' : 'auto' }}
      initial={{ opacity: 0, scale: reduced ? 1 : 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.95, transition: { duration: 0.16 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      onPointerDownCapture={() => focusApp(appId)}
    >
      <motion.div
        className={cn(
          'relative flex h-full w-full flex-col overflow-hidden rounded-xl border transition-[border-color,box-shadow] duration-200',
          focused ? 'border-white/[0.14] shadow-window' : 'border-white/[0.08] shadow-float',
          win.maximized && 'rounded-lg',
        )}
        // No backdrop blur: over the animated wallpaper it was re-rendered every
        // frame and made dragging and scrolling stutter. Near-opaque instead.
        style={{
          background: 'linear-gradient(180deg, rgb(255 255 255 / 0.025), rgb(255 255 255 / 0) 120px), rgb(12 20 34 / 0.975)',
          transformOrigin: '50% 100%',
        }}
        animate={
          minimized
            ? { opacity: 0, scale: 0.18, y: Math.max(160, vh - y.get() - 40) }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 32 }}
      >
        {/* Title bar */}
        <header
          className={cn(
            'relative flex h-10 shrink-0 items-center border-b px-3.5 select-none',
            focused ? 'border-white/[0.08] bg-white/[0.035]' : 'border-white/[0.05] bg-transparent',
          )}
          onPointerDown={onTitlePointerDown}
          onDoubleClick={(e) => !e.target.closest('[data-no-drag]') && toggleMaximize(appId)}
          data-cursor="grab"
          style={{ touchAction: 'none' }}
        >
          <WindowControls appId={appId} maximized={win.maximized} focused={focused} />
          <div className="pointer-events-none absolute inset-x-24 flex items-center justify-center gap-2">
            <AppIcon appId={appId} size={16} />
            <h2 className={cn('truncate text-[13px] font-medium', focused ? 'text-ink' : 'text-muted')}>{app.title}</h2>
          </div>
          {developerMode ? (
            <span className="ml-auto hidden font-mono text-[10px] text-cyan/70 sm:block" data-no-drag>
              &lt;{appId.charAt(0).toUpperCase() + appId.slice(1)}App /&gt; z{win.z}
            </span>
          ) : null}
        </header>

        {/* Content */}
        <div className="relative min-h-0 flex-1">
          <AppWindowContext.Provider value={ctx}>
            <ErrorBoundary label={app.title}>
              <Suspense fallback={<AppLoading />}>
                <AppComponent />
              </Suspense>
            </ErrorBoundary>
          </AppWindowContext.Provider>
        </div>

        {/* Resize handles */}
        {!win.maximized ? (
          <>
            <div data-resize="e" className="absolute top-10 right-0 bottom-3 w-1.5 cursor-ew-resize" onPointerDown={onResizePointerDown('e')} />
            <div data-resize="s" className="absolute right-3 bottom-0 left-0 h-1.5 cursor-ns-resize" onPointerDown={onResizePointerDown('s')} />
            <div data-resize="se" className="absolute right-0 bottom-0 h-4 w-4 cursor-nwse-resize" onPointerDown={onResizePointerDown('se')} />
          </>
        ) : null}
      </motion.div>
    </motion.section>
  );
}

export default memo(AppWindow);
