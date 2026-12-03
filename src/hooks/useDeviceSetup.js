'use client';

import { useEffect } from 'react';
import { useSystemStore } from '@/store/useSystemStore';
import { detectWebGL } from '@/lib/utils';

function classify(w, h, coarse, fine) {
  if (w < 768 || (coarse && !fine && Math.min(w, h) < 520)) return 'mobile';
  if (w < 1180 || (coarse && !fine)) return 'tablet';
  return 'desktop';
}

/** Detects device capabilities once and keeps them in the system store. */
export function useDeviceSetup() {
  const setDevice = useSystemStore((s) => s.setDevice);

  useEffect(() => {
    const mqCoarse = window.matchMedia('(pointer: coarse)');
    const mqFine = window.matchMedia('(pointer: fine)');
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const webgl = detectWebGL();

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        setDevice({
          ready: true,
          width: w,
          height: h,
          tier: classify(w, h, mqCoarse.matches, mqFine.matches),
          isTouch: mqCoarse.matches || navigator.maxTouchPoints > 0,
          finePointer: mqFine.matches,
          reducedMotion: mqReduced.matches,
          webgl,
          online: navigator.onLine,
        });
      });
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    mqReduced.addEventListener?.('change', update);
    mqCoarse.addEventListener?.('change', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      mqReduced.removeEventListener?.('change', update);
      mqCoarse.removeEventListener?.('change', update);
    };
  }, [setDevice]);
}
