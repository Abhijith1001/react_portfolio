'use client';

import { useEffect, useRef } from 'react';
import { createAisleRenderer } from '@/lib/serverAisle2d';

/**
 * Compact server-room intro (mobile, reduced motion and no-WebGL fallback):
 * the 2D aisle with racks powering on and a slow push-in.
 */
export default function CompactServerRoom({ startAt, reduced }) {
  const canvasRef = useRef(null);
  const startRef = useRef(startAt);
  startRef.current = startAt;

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = createAisleRenderer(canvas);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let raf = 0;
    let last = 0;

    const resize = () => {
      renderer.resize(canvas.clientWidth, canvas.clientHeight, dpr);
      draw(performance.now(), true);
    };

    const draw = (now, force = false) => {
      if (!force && now - last < 33) return;
      last = now;
      const start = startRef.current;
      const power = reduced ? Infinity : start == null ? 0 : (now - start) / 1000;
      renderer.render(now / 1000, power, { blink: !reduced });
    };

    const loop = (now) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    resize();
    if (!reduced) raf = requestAnimationFrame(loop);

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (document.hidden) return;
      // Repaint at once: the browser may have wiped the canvas while the tab was hidden.
      draw(performance.now(), true);
      if (!reduced) raf = requestAnimationFrame(loop);
    };
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reduced]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        style={{
          transform: !reduced && startAt != null ? 'scale(1.14)' : 'scale(1)',
          transition: reduced ? 'none' : 'transform 9s cubic-bezier(0.25, 0.1, 0.25, 1)',
          transformOrigin: '50% 47%',
        }}
        aria-hidden="true"
      />
    </div>
  );
}
