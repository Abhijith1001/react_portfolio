'use client';

import { createContext, useContext } from 'react';

/**
 * Per-window context given to every application component:
 *   appId, payload (data passed when the app was opened), isMobile,
 *   close() and the window's scroll container helpers.
 */
export const AppWindowContext = createContext({
  appId: null,
  payload: undefined,
  isMobile: false,
  close: () => {},
});

export const useAppWindow = () => useContext(AppWindowContext);
