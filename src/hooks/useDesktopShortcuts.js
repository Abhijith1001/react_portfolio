'use client';

import { useEffect } from 'react';
import { currentApps } from './useVisibleApps';
import { useWindowStore } from '@/store/useWindowStore';
import { launchApp, closeWindow, minimizeWindow } from './useWindowManager';

/**
 * Global desktop shortcuts (Alt-based to avoid browser conflicts):
 *   Alt+1…9 open apps · Alt+W close · Alt+M minimise · Alt+F maximise · Alt+D show desktop
 */
export function useDesktopShortcuts() {
  useEffect(() => {
    const onKey = (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target;
      const typing = target?.closest?.('input, textarea, [contenteditable="true"]');
      const { focusedId, toggleMaximize, minimizeAll } = useWindowStore.getState();
      const digit = e.code?.startsWith('Digit') ? Number(e.code.slice(5)) : NaN;

      const apps = currentApps();
      if (digit >= 1 && digit <= apps.length) {
        e.preventDefault();
        launchApp(apps[digit - 1].id);
        return;
      }
      if (typing) return;
      switch (e.code) {
        case 'KeyW':
          if (focusedId) {
            e.preventDefault();
            closeWindow(focusedId);
          }
          break;
        case 'KeyM':
          if (focusedId) {
            e.preventDefault();
            minimizeWindow(focusedId);
          }
          break;
        case 'KeyF':
          if (focusedId) {
            e.preventDefault();
            toggleMaximize(focusedId);
          }
          break;
        case 'KeyD':
          e.preventDefault();
          minimizeAll();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
