'use client';

import { useEffect } from 'react';
import { useSystemStore } from '@/store/useSystemStore';
import { sound } from '@/lib/sound';

/**
 * Keeps the audio engine in sync with the sound preference (on by default).
 * Browsers only allow audio after a click, tap or key press, so the first one
 * unlocks it; any ambience requested before then starts at that moment.
 */
export default function SoundManager() {
  const enabled = useSystemStore((s) => s.soundEnabled);

  useEffect(() => {
    sound?.setEnabled(enabled);
    if (!enabled || sound?.ready) return undefined;
    const events = ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'];
    const stop = () => events.forEach((e) => window.removeEventListener(e, unlock, true));
    // Capture phase, so audio is ready before the gesture's own handlers play anything.
    function unlock() {
      if (sound?.unlock()) stop();
    }
    events.forEach((e) => window.addEventListener(e, unlock, true));
    return stop;
  }, [enabled]);

  return null;
}
