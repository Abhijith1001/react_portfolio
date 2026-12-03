'use client';

import { useCallback } from 'react';
import { sound } from '@/lib/sound';

/** Returns a `play(name)` function. Silent unless the user enabled sound. */
export function useSound() {
  return useCallback((name) => sound?.play(name), []);
}
