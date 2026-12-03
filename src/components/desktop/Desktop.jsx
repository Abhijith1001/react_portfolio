'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';
import { useVisibleApps } from '@/hooks/useVisibleApps';
import { useSystemStore } from '@/store/useSystemStore';
import { useWindowStore } from '@/store/useWindowStore';
import { useDesktopShortcuts } from '@/hooks/useDesktopShortcuts';
import { launchApp } from '@/hooks/useWindowManager';
import DynamicWallpaper from './DynamicWallpaper';
import MenuBar from './MenuBar';
import Dock from './Dock';
import DesktopIcon from './DesktopIcon';
import WindowManager from './WindowManager';
import WelcomeWidget from './WelcomeWidget';
import SystemDialogs from './SystemDialogs';

const CLIP_FROM = {
  intro: 'inset(1.2% 1.2% 1.2% 1.2% round 14px)',
  skip: 'inset(16% 20% 20% 20% round 28px)',
  resume: 'inset(0% 0% 0% 0% round 0px)',
};

function ContextMenu({ at, onClose }) {
  const { toggleDeveloperMode, replayIntro, developerMode } = useSystemStore(
    useShallow((s) => ({ toggleDeveloperMode: s.toggleDeveloperMode, replayIntro: s.replayIntro, developerMode: s.developerMode })),
  );
  const minimizeAll = useWindowStore((s) => s.minimizeAll);
  const items = [
    ['Open Terminal', () => launchApp('terminal')],
    ['Open Projects', () => launchApp('projects')],
    ['Show Desktop', minimizeAll],
    [developerMode ? 'Switch to Visitor Mode' : 'Switch to Developer Mode', toggleDeveloperMode],
    ['Replay Intro', replayIntro],
  ];
  useEffect(() => {
    const close = () => onClose();
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [onClose]);
  return (
    <motion.div
      role="menu"
      className="glass-strong fixed z-[70] w-56 rounded-xl p-1.5 shadow-window"
      style={{ left: Math.min(at.x, window.innerWidth - 232), top: Math.min(at.y, window.innerHeight - 200) }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.12 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {items.map(([label, fn]) => (
        <button
          key={label}
          role="menuitem"
          type="button"
          onClick={() => {
            fn();
            onClose();
          }}
          className="block w-full rounded-lg px-3 py-1.5 text-left text-[13px] text-ink/90 hover:bg-primary/80 hover:text-white"
        >
          {label}
        </button>
      ))}
    </motion.div>
  );
}

/**
 * The DEV OS desktop. When it follows the intro it expands from the
 * workstation monitor (clip-path), then icons, menu bar and dock animate in.
 */
export default function Desktop() {
  useDesktopShortcuts();
  const apps = useVisibleApps();
  const { entrance, reduced } = useSystemStore(useShallow((s) => ({ entrance: s.entrance, reduced: s.device.reducedMotion })));
  const windows = useWindowStore((s) => s.windows);
  const [menu, setMenu] = useState(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  const from = CLIP_FROM[entrance] || CLIP_FROM.resume;

  return (
    <motion.main
      className="fixed inset-0 z-50 overflow-hidden bg-void"
      initial={{ clipPath: from, opacity: entrance === 'skip' ? 0.4 : entrance === 'resume' ? 0 : 1 }}
      animate={{ clipPath: 'inset(0% 0% 0% 0% round 0px)', opacity: 1 }}
      transition={{ duration: reduced ? 0.2 : entrance === 'resume' ? 0.5 : 0.95, ease: [0.65, 0, 0.35, 1] }}
      onContextMenu={(e) => {
        if (e.target.closest('section, header, nav, aside, [role="dialog"]')) return;
        e.preventDefault();
        setMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      <h2 className="sr-only">DEV OS — developer workspace</h2>
      <DynamicWallpaper />
      <MenuBar />

      <div className="absolute top-12 bottom-28 left-4 z-10 flex flex-col flex-wrap content-start gap-1">
        {apps.map((app, i) => (
          <DesktopIcon key={app.id} app={app} index={i} reduced={reduced} running={Boolean(windows[app.id])} />
        ))}
      </div>

      <WelcomeWidget reduced={reduced} />
      <WindowManager />
      <Dock />
      <SystemDialogs />
      <AnimatePresence>{menu ? <ContextMenu at={menu} onClose={closeMenu} /> : null}</AnimatePresence>
    </motion.main>
  );
}
