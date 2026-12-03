'use client';

import { create } from 'zustand';
import { APP_MAP } from '@/data/apps';
import { clamp } from '@/lib/utils';
import { useSystemStore } from './useSystemStore';

export const MENU_BAR_HEIGHT = 32;
export const DOCK_SPACE = 92;
const EDGE = 12;

/** The area windows may occupy (between menu bar and dock). */
export function workArea(vw, vh) {
  const top = MENU_BAR_HEIGHT + 8;
  return { x: EDGE, y: top, width: vw - EDGE * 2, height: vh - top - DOCK_SPACE };
}

export function maximizedBounds(vw, vh) {
  const a = workArea(vw, vh);
  return { x: a.x, y: a.y, width: a.width, height: a.height };
}

/** Keep a window usable: never larger than the screen, title bar always reachable. */
export function clampBounds(b, vw, vh, minSize = [320, 240]) {
  const a = workArea(vw, vh);
  const width = clamp(b.width, Math.min(minSize[0], a.width), a.width);
  const height = clamp(b.height, Math.min(minSize[1], a.height), vh - MENU_BAR_HEIGHT - 16);
  const x = clamp(b.x, -width + 140, vw - 140);
  const y = clamp(b.y, MENU_BAR_HEIGHT + 4, vh - 64);
  return { x, y, width, height };
}

function initialBounds(appId, openCount) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const app = APP_MAP[appId];
  const a = workArea(vw, vh);
  const width = Math.min(app.size[0], a.width);
  const height = Math.min(app.size[1], a.height);
  const cascade = (openCount % 6) * 26;
  const x = a.x + (a.width - width) / 2 + cascade - 52;
  const y = a.y + Math.max(0, (a.height - height) / 2) * 0.55 + cascade;
  return clampBounds({ x, y, width, height }, vw, vh, app.minSize);
}

function topVisible(windows, exclude) {
  let best = null;
  for (const w of Object.values(windows)) {
    if (w.appId === exclude || w.minimized) continue;
    if (!best || w.z > best.z) best = w;
  }
  return best ? best.appId : null;
}

/**
 * Window manager state. One window per application; every app shares the
 * same AppWindow component and these actions.
 */
export const useWindowStore = create((set, get) => ({
  windows: {},
  order: [],
  focusedId: null,
  zTop: 10,

  openApp: (appId, payload) => {
    if (!APP_MAP[appId]) return;
    const { windows, zTop, order } = get();
    const z = zTop + 1;
    const stamped = payload ? { ...payload, _ts: Date.now() } : undefined;
    const existing = windows[appId];
    if (existing) {
      set({
        windows: {
          ...windows,
          [appId]: { ...existing, minimized: false, z, payload: stamped ?? existing.payload },
        },
        zTop: z,
        focusedId: appId,
      });
      return;
    }
    const tier = useSystemStore.getState().device.tier;
    const bounds = initialBounds(appId, order.length);
    set({
      windows: {
        ...windows,
        [appId]: {
          appId,
          ...bounds,
          z,
          minimized: false,
          maximized: tier === 'tablet',
          prevBounds: null,
          payload: stamped,
          openedAt: Date.now(),
        },
      },
      order: [...order, appId],
      zTop: z,
      focusedId: appId,
    });
  },

  closeApp: (appId) => {
    const { windows, order, focusedId } = get();
    if (!windows[appId]) return;
    const rest = { ...windows };
    delete rest[appId];
    set({
      windows: rest,
      order: order.filter((id) => id !== appId),
      focusedId: focusedId === appId ? topVisible(rest, null) : focusedId,
    });
  },

  focusApp: (appId) => {
    const { windows, zTop, focusedId } = get();
    const w = windows[appId];
    if (!w) return;
    if (focusedId === appId && w.z === zTop && !w.minimized) return;
    const z = zTop + 1;
    set({ windows: { ...windows, [appId]: { ...w, z, minimized: false } }, zTop: z, focusedId: appId });
  },

  minimizeApp: (appId) => {
    const { windows } = get();
    const w = windows[appId];
    if (!w) return;
    const next = { ...windows, [appId]: { ...w, minimized: true } };
    set({ windows: next, focusedId: topVisible(next, appId) });
  },

  toggleMaximize: (appId) => {
    const { windows, zTop } = get();
    const w = windows[appId];
    if (!w) return;
    const z = zTop + 1;
    set({
      windows: { ...windows, [appId]: { ...w, maximized: !w.maximized, minimized: false, z } },
      zTop: z,
      focusedId: appId,
    });
  },

  /** Used when dragging a maximised window: restore it under the cursor. */
  restoreAt: (appId, bounds) => {
    const { windows } = get();
    const w = windows[appId];
    if (!w) return;
    set({ windows: { ...windows, [appId]: { ...w, ...bounds, maximized: false } } });
  },

  setBounds: (appId, bounds) => {
    const { windows } = get();
    const w = windows[appId];
    if (!w) return;
    set({ windows: { ...windows, [appId]: { ...w, ...bounds } } });
  },

  minimizeAll: () => {
    const { windows } = get();
    const next = Object.fromEntries(Object.entries(windows).map(([k, w]) => [k, { ...w, minimized: true }]));
    set({ windows: next, focusedId: null });
  },

  closeAll: () => set({ windows: {}, order: [], focusedId: null }),
}));
