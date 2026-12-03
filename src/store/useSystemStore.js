'use client';

import { create } from 'zustand';
import { safeStorage } from '@/lib/utils';

const SOUND_KEY = 'devos.sound';
const DEV_KEY = 'devos.developerMode';
export const INTRO_SEEN_KEY = 'devos.introSeen';

/**
 * System-level state: device capabilities, preferences and the boot stage
 * (intro overlay vs. desktop).
 */
export const useSystemStore = create((set, get) => ({
  device: {
    ready: false,
    tier: 'desktop', // 'mobile' | 'tablet' | 'desktop'
    width: 1280,
    height: 800,
    isTouch: false,
    finePointer: true,
    reducedMotion: false,
    webgl: true,
    online: true,
  },
  setDevice: (patch) => set((s) => ({ device: { ...s.device, ...patch } })),

  soundEnabled: false,
  setSoundEnabled: (value) => {
    safeStorage()?.setItem(SOUND_KEY, value ? '1' : '0');
    set({ soundEnabled: value });
  },
  toggleSound: () => get().setSoundEnabled(!get().soundEnabled),

  developerMode: false,
  setDeveloperMode: (value) => {
    safeStorage()?.setItem(DEV_KEY, value ? '1' : '0');
    set({ developerMode: value });
  },
  toggleDeveloperMode: () => get().setDeveloperMode(!get().developerMode),

  hydratePreferences: () => {
    const ls = safeStorage();
    set({
      // On unless the visitor switched it off before.
      soundEnabled: ls?.getItem(SOUND_KEY) !== '0',
      developerMode: ls?.getItem(DEV_KEY) === '1',
    });
  },

  // Boot stages. The intro overlay and the desktop can be mounted at the same
  // time during the hand-off animation.
  booted: false,
  introMounted: false,
  desktopMounted: false,
  entrance: 'intro', // 'intro' | 'skip' | 'resume'
  bootedAt: 0,

  boot: () => {
    const seen = safeStorage('session')?.getItem(INTRO_SEEN_KEY) === '1';
    set({
      booted: true,
      bootedAt: Date.now(),
      introMounted: !seen,
      desktopMounted: seen,
      entrance: seen ? 'resume' : 'intro',
    });
  },

  /** Called by the intro when the workspace should appear on top of it. */
  enterDesktop: (entrance = 'intro') => {
    safeStorage('session')?.setItem(INTRO_SEEN_KEY, '1');
    set({ desktopMounted: true, entrance });
  },

  /** Called once the hand-off animation has finished. */
  unmountIntro: () => set({ introMounted: false }),

  replayIntro: () => {
    safeStorage('session')?.removeItem(INTRO_SEEN_KEY);
    set({ introMounted: true, desktopMounted: false, entrance: 'intro', dialog: null });
  },

  // System dialogs: 'about' | 'shortcuts' | null
  dialog: null,
  setDialog: (dialog) => set({ dialog }),
}));
