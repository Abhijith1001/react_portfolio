'use client';

import { useEffect } from 'react';
import { useSystemStore } from '@/store/useSystemStore';
import { sound } from '@/lib/sound';

/** Keeps the audio engine in sync with the sound preference (off by default). */
export default function SoundManager() {
  const enabled = useSystemStore((s) => s.soundEnabled);

  useEffect(() => {
    sound?.setEnabled(enabled);
    if (!enabled) return undefined;
    // Browsers only allow audio after a user gesture.
    const unlock = () => sound?.ensure();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [enabled]);

  return null;
}
