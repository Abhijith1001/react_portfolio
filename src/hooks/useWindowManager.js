'use client';

import { useShallow } from 'zustand/react/shallow';
import { useWindowStore } from '@/store/useWindowStore';
import { sound } from '@/lib/sound';

/** Stable window-manager actions with sound feedback. */
export function useWindowManager() {
  const actions = useWindowStore(
    useShallow((s) => ({
      openApp: s.openApp,
      closeApp: s.closeApp,
      focusApp: s.focusApp,
      minimizeApp: s.minimizeApp,
      toggleMaximize: s.toggleMaximize,
      setBounds: s.setBounds,
      restoreAt: s.restoreAt,
      minimizeAll: s.minimizeAll,
      closeAll: s.closeAll,
    })),
  );
  return actions;
}

/** Open an app from anywhere (terminal, links, menus) with the open sound. */
export function launchApp(appId, payload) {
  const { windows, openApp } = useWindowStore.getState();
  if (!windows[appId] || windows[appId].minimized) sound?.play('open');
  openApp(appId, payload);
}

export function closeWindow(appId) {
  sound?.play('close');
  useWindowStore.getState().closeApp(appId);
}

export function minimizeWindow(appId) {
  sound?.play('minimize');
  useWindowStore.getState().minimizeApp(appId);
}

/** Dock behaviour: open, restore, focus — or minimise the focused window. */
export function activateFromDock(appId) {
  const { windows, focusedId, focusApp } = useWindowStore.getState();
  const w = windows[appId];
  if (!w) return launchApp(appId);
  if (w.minimized) {
    sound?.play('open');
    return focusApp(appId);
  }
  if (focusedId === appId) return minimizeWindow(appId);
  sound?.play('click');
  return focusApp(appId);
}
