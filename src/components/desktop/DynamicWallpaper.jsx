'use client';

import { memo, useEffect, useRef } from 'react';
import { createAisleRenderer } from '@/lib/serverAisle2d';
import { useSystemStore } from '@/store/useSystemStore';

/**
 * Dynamic desktop wallpaper: the server aisle rendered in 2D with slowly
 * blinking LEDs, drifting ambient light and very fine particles. Renders at a
 * low frame rate, pauses in background tabs and is static with reduced motion.
 */
function DynamicWallpaper({ dim = 0.62 }) {
  const canvasRef = useRef(null);
  const reduced = useSystemStore((s) => s.device.reducedMotion);

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = createAisleRenderer(canvas);
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    let raf = 0;
    let last = 0;
    let particles = [];

    const seedParticles = () => {
      const n = Math.round((canvas.width * canvas.height) / 60000);
      particles = Array.from({ length: Math.min(60, n) }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 0.6 + Math.random() * 1.2,
        vx: (Math.random() - 0.5) * 0.08,
        vy: -0.04 - Math.random() * 0.08,
        a: 0.08 + Math.random() * 0.18,
      }));
    };

    const draw = (now) => {
      renderer.render(now / 1000, Infinity, { brightness: 0.85, blink: !reduced });
      ctx.globalCompositeOperation = 'lighter';
      for (const p of particles) {
        if (!reduced) {
          p.x += p.vx * 16;
          p.y += p.vy * 16;
          if (p.y < -4) p.y = canvas.height + 4;
          if (p.x < -4) p.x = canvas.width + 4;
          if (p.x > canvas.width + 4) p.x = -4;
        }
        ctx.globalAlpha = p.a;
        ctx.fillStyle = '#a9c9ff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = (now) => {
      if (now - last > 90) {
        last = now;
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };

    const resize = () => {
      renderer.resize(canvas.clientWidth, canvas.clientHeight, dpr);
      seedParticles();
      draw(performance.now());
    };

    resize();
    if (!reduced) raf = requestAnimationFrame(loop);

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (document.hidden) return;
      // Repaint at once: the browser may have wiped the canvas while the tab was hidden.
      draw(performance.now());
      if (!reduced) raf = requestAnimationFrame(loop);
    };
    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    };
    // A restored canvas comes back blank; with reduced motion no frame loop would repaint it.
    const onRestored = () => draw(performance.now());
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('contextrestored', onRestored);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('contextrestored', onRestored);
    };
  }, [reduced]);

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full scale-[1.06]" />
      {/* Moving ambient light: a plain translucent layer moved by the compositor
          (no blend mode, which would force the whole screen to be re-blended). */}
      {!reduced ? (
        <div
          className="pointer-events-none absolute -inset-1/4 opacity-60"
          style={{
            background: 'radial-gradient(40% 35% at 30% 30%, rgb(59 130 246 / 0.12), transparent 70%), radial-gradient(35% 30% at 75% 65%, rgb(34 211 238 / 0.06), transparent 70%)',
            animation: 'wallpaper-drift 38s ease-in-out infinite alternate',
            willChange: 'transform',
          }}
        />
      ) : null}
      {/* Dark translucent overlay for icon legibility */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(90deg, rgb(5 8 15 / ${dim + 0.12}) 0%, rgb(5 8 15 / ${dim - 0.12}) 30%, rgb(5 8 15 / ${dim - 0.22}) 60%, rgb(5 8 15 / ${dim}) 100%)`,
        }}
      />
      <style>{`@keyframes wallpaper-drift{0%{transform:translate3d(-4%,-2%,0)}100%{transform:translate3d(5%,4%,0)}}`}</style>
    </div>
  );
}

export default memo(DynamicWallpaper);
