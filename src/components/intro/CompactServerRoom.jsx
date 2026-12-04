'use client';

import { useEffect, useRef } from 'react';
import { createAisleRenderer } from '@/lib/serverAisle2d';

/**
 * Compact server-room intro (mobile, reduced motion and no-WebGL fallback):
 * the 2D aisle with racks powering on and a slow push-in. While `paused`
 * the power-up and the push-in hold where they are (the LEDs keep blinking).
 */
export default function CompactServerRoom({ startAt, reduced, paused = false }) {
  const canvasRef = useRef(null);
  const startRef = useRef(startAt);
  startRef.current = startAt;
  // Paused time since the power-up started, and when the current pause began.
  const hold = useRef({ total: 0, since: null });

  useEffect(() => {
    hold.current = { total: 0, since: hold.current.since == null ? null : performance.now() };
  }, [startAt]);

  useEffect(() => {
    const h = hold.current;
    const now = performance.now();
    if (paused && h.since == null) h.since = now;
    if (!paused && h.since != null) {
      h.total += now - h.since;
      h.since = null;
    }
    // The push-in is a CSS transition: hold it too.
    canvasRef.current?.getAnimations?.().forEach((a) => (paused ? a.pause() : a.play()));
  }, [paused]);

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
      const h = hold.current;
      const ran = (h.since ?? now) - (start ?? now) - h.total;
      const power = reduced ? Infinity : start == null ? 0 : Math.max(0, ran) / 1000;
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
