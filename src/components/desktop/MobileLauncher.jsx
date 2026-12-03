'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, FileText, FolderKanban, House, Send, SquareTerminal, Volume2, VolumeX, Wifi, WifiOff, RotateCcw, ArrowUpRight } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { APP_MAP } from '@/data/apps';
import { useProfile, useProjects } from '@/store/useContentStore';
import { useVisibleApps } from '@/hooks/useVisibleApps';
import { useWindowStore } from '@/store/useWindowStore';
import { useSystemStore } from '@/store/useSystemStore';
import { launchApp } from '@/hooks/useWindowManager';
import { AppWindowContext } from '@/context/DesktopContext';
import { APP_COMPONENTS } from '../applications/registry';
import AppLoading from '../applications/AppLoading';
import AppIcon from '../shared/AppIcon';
import DevOSLogo from '../shared/DevOSLogo';
import ErrorBoundary from '../shared/ErrorBoundary';
import DynamicWallpaper from './DynamicWallpaper';
import { cn } from '@/lib/utils';

const NAV = [
  { id: null, label: 'Home', icon: House },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'terminal', label: 'Terminal', icon: SquareTerminal },
  { id: 'resume', label: 'Resume', icon: FileText },
  { id: 'contact', label: 'Contact', icon: Send },
];

function StatusBar() {
  const { online, soundEnabled } = useSystemStore(useShallow((s) => ({ online: s.device.online, soundEnabled: s.soundEnabled })));
  const toggleSound = useSystemStore((s) => s.toggleSound);
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative z-20 flex h-9 shrink-0 items-center justify-between px-4 text-xs text-ink/90">
      <span className="flex items-center gap-1.5 font-semibold tracking-[0.2em]">
        <DevOSLogo size={14} /> DEV OS
      </span>
      <span className="flex items-center gap-2.5">
        {online ? <Wifi size={13} aria-label="Online" /> : <WifiOff size={13} className="text-amber-400" aria-label="Offline" />}
        <button type="button" onClick={toggleSound} aria-label={soundEnabled ? 'Turn sound off' : 'Turn sound on'} className="grid h-7 w-7 place-items-center">
          {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
        <time className="tabular-nums">{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
      </span>
    </div>
  );
}

function Home({ reduced }) {
  const replayIntro = useSystemStore((s) => s.replayIntro);
  const profile = useProfile();
  const apps = useVisibleApps();
  const featured = useProjects()[0];
  return (
    <div className="h-full overflow-y-auto px-4 pb-28 scrollbar-thin">
      <motion.section
        className="glass mt-2 rounded-3xl p-5"
        initial={{ opacity: 0, y: reduced ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-[#1e3a8a] font-semibold text-white">
            {profile.initials || 'DEV'}
          </div>
          <div className="min-w-0">
            {profile.name ? <p className="truncate font-semibold text-ink">{profile.name}</p> : null}
            <p className="truncate text-xs text-muted">{profile.role}</p>
          </div>
        </div>
        <h2 className="mt-4 text-xl leading-tight font-semibold tracking-tight text-ink">{profile.headline}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{profile.subheading}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => launchApp('resume')} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-white">
            <FileText size={16} /> Resume
          </button>
          <button type="button" onClick={() => launchApp('contact')} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white/5 text-sm font-medium text-ink">
            <Send size={16} /> Contact
          </button>
        </div>
      </motion.section>

      <h2 className="mt-6 mb-3 px-1 text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">Applications</h2>
      <div className="grid grid-cols-3 gap-3">
        {apps.map((app, i) => (
          <motion.button
            key={app.id}
            type="button"
            onClick={() => launchApp(app.id)}
            className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white/[0.03] p-3 active:bg-white/10"
            initial={{ opacity: 0, y: reduced ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: reduced ? 0 : 0.1 + i * 0.035 }}
          >
            <AppIcon appId={app.id} size={48} />
            <span className="w-full truncate text-center text-[11.5px] font-medium text-ink/90">{app.title}</span>
          </motion.button>
        ))}
      </div>

      {featured ? (
      <button
        type="button"
        onClick={() => launchApp('projects', { slug: featured.slug })}
        className="glass mt-6 flex w-full items-center justify-between rounded-2xl p-4 text-left"
      >
        <span>
          <span className="block text-[10px] tracking-[0.18em] text-muted uppercase">Featured case study</span>
          <span className="mt-1 block font-semibold text-ink">{featured.title}</span>
          <span className="block text-xs text-muted">{featured.category}</span>
        </span>
        <ArrowUpRight size={18} className="text-electric" />
      </button>
      ) : null}

      <button type="button" onClick={replayIntro} className="mx-auto mt-6 flex items-center gap-2 rounded-full px-4 py-2 text-xs text-muted">
        <RotateCcw size={13} /> Replay intro
      </button>
    </div>
  );
}

/**
 * Dedicated mobile DEV OS: a launcher home screen, full-screen app pages with
 * a back button (and the device back gesture), and bottom navigation.
 */
export default function MobileLauncher() {
  const { windows, order } = useWindowStore(useShallow((s) => ({ windows: s.windows, order: s.order })));
  const closeApp = useWindowStore((s) => s.closeApp);
  const closeAll = useWindowStore((s) => s.closeAll);
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const pushed = useRef([]);

  const current = useMemo(() => {
    let top = null;
    for (const id of order) {
      const w = windows[id];
      if (w && !w.minimized && (!top || w.z > windows[top].z)) top = id;
    }
    return top;
  }, [windows, order]);

  // Integrate with the browser/device back button.
  useEffect(() => {
    if (current && !pushed.current.includes(current)) {
      pushed.current.push(current);
      window.history.pushState({ devos: current }, '');
    }
  }, [current]);

  useEffect(() => {
    const onPop = () => {
      const id = pushed.current.pop();
      if (id) closeApp(id);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [closeApp]);

  const back = useCallback(() => {
    if (pushed.current.length) window.history.back();
    else if (current) closeApp(current);
  }, [current, closeApp]);

  const goHome = useCallback(() => {
    const n = pushed.current.length;
    pushed.current = [];
    closeAll();
    if (n) window.history.go(-n);
  }, [closeAll]);

  const ctx = useMemo(
    () => ({ appId: current, payload: current ? windows[current]?.payload : undefined, isMobile: true, isTablet: false, close: back }),
    [current, windows, back],
  );

  const AppComponent = current ? APP_COMPONENTS[current] : null;

  return (
    <motion.main
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-void"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduced ? 0.15 : 0.5 }}
    >
      <DynamicWallpaper dim={0.78} />
      <StatusBar />

      <div className="relative min-h-0 flex-1">
        <Home reduced={reduced} />
        <AnimatePresence>
          {current ? (
            <motion.section
              key={current}
              role="dialog"
              aria-label={APP_MAP[current].title}
              className="absolute inset-0 z-10 flex flex-col bg-navy"
              initial={reduced ? { opacity: 0 } : { x: '100%' }}
              animate={reduced ? { opacity: 1 } : { x: 0 }}
              exit={reduced ? { opacity: 0 } : { x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 38 }}
            >
              <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-2">
                <button type="button" onClick={back} className="flex h-10 items-center gap-0.5 rounded-lg pr-3 pl-1 text-sm text-electric active:bg-white/10" aria-label="Back">
                  <ChevronLeft size={20} /> Back
                </button>
                <span className="flex min-w-0 flex-1 items-center justify-center gap-2 pr-16">
                  <AppIcon appId={current} size={20} />
                  <h2 className="truncate text-sm font-semibold text-ink">{APP_MAP[current].title}</h2>
                </span>
              </header>
              <div className="relative min-h-0 flex-1 pb-[calc(64px+env(safe-area-inset-bottom))]">
                <AppWindowContext.Provider value={ctx}>
                  <ErrorBoundary label={APP_MAP[current].title}>
                    <Suspense fallback={<AppLoading />}>
                      <AppComponent />
                    </Suspense>
                  </ErrorBoundary>
                </AppWindowContext.Provider>
              </div>
            </motion.section>
          ) : null}
        </AnimatePresence>
      </div>

      <nav
        aria-label="Primary"
        className="glass-strong absolute inset-x-0 bottom-0 z-30 grid grid-cols-5 border-x-0 border-b-0"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {NAV.map(({ id, label, icon: Icon }) => {
          const activeTab = id === current || (!id && !current);
          return (
            <button
              key={label}
              type="button"
              onClick={() => (id ? launchApp(id) : goHome())}
              aria-current={activeTab ? 'page' : undefined}
              className={cn('flex h-16 flex-col items-center justify-center gap-1 text-[10.5px]', activeTab ? 'text-electric' : 'text-muted')}
            >
              <Icon size={19} />
              {label}
            </button>
          );
        })}
      </nav>
    </motion.main>
  );
}
