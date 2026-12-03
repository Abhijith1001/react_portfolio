'use client';

import { useEffect, useRef } from 'react';

const INTERACTIVE = 'a,button,[role="button"],[role="menuitem"],[role="tab"],select,label,summary,[data-cursor="pointer"]';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea,[contenteditable="true"]';

/**
 * Desktop-only cursor accent: a soft ring that trails the pointer and grows
 * over interactive elements. The real system cursor stays visible — it is
 * drawn by the OS with zero lag, whereas a cursor drawn by the page stutters
 * whenever the page is busy. Hidden over text fields; never mounted on touch
 * devices or with reduced motion.
 */
export default function Cursor() {
  const ringRef = useRef(null);

  useEffect(() => {
    const ring = ringRef.current;
    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let running = false;
    let state = 'default';
    let pressed = false;
    let shown = false;
    let lastTarget = null;

    const render = () => {
      rx += (x - rx) * 0.3;
      ry += (y - ry) * 0.3;
      const scale = (state === 'pointer' ? 1.45 : state === 'grab' ? 1.2 : 1) * (pressed ? 0.82 : 1);
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) scale(${scale})`;
      if (Math.abs(x - rx) > 0.15 || Math.abs(y - ry) > 0.15) {
        raf = requestAnimationFrame(render);
      } else {
        running = false;
      }
    };

    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(render);
      }
    };

    const setState = (next) => {
      if (next === state) return;
      state = next;
      ring.dataset.state = next;
      ring.style.opacity = next === 'text' ? '0' : '1';
    };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (x < -50) {
        rx = e.clientX;
        ry = e.clientY;
      }
      x = e.clientX;
      y = e.clientY;
      if (!shown) {
        shown = true;
        ring.style.opacity = state === 'text' ? '0' : '1';
      }
      // Classify only when the element under the pointer changes.
      const t = e.target;
      if (t !== lastTarget && t?.closest) {
        lastTarget = t;
        if (t.closest(TEXT)) setState('text');
        else if (t.closest('[data-cursor="grab"]')) setState('grab');
        else if (t.closest('[data-resize]')) setState('text');
        else if (t.closest(INTERACTIVE)) setState('pointer');
        else setState('default');
      }
      kick();
    };
    const onDown = () => {
      pressed = true;
      kick();
    };
    const onUp = () => {
      pressed = false;
      kick();
    };
    const onLeave = () => {
      shown = false;
      ring.style.opacity = '0';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[10000]">
      <div
        ref={ringRef}
        className="absolute -left-[16px] -top-[16px] h-[32px] w-[32px] rounded-full border border-electric/45 opacity-0 transition-[opacity,border-color,background-color] duration-200 data-[state=grab]:border-cyan/60 data-[state=pointer]:border-electric/75 data-[state=pointer]:bg-electric/10"
        style={{ willChange: 'transform' }}
      />
    </div>
  );
}
