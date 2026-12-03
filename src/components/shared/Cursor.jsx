'use client';

import { useEffect, useRef } from 'react';

const INTERACTIVE = 'a,button,[role="button"],[role="menuitem"],[role="tab"],select,label,summary,[data-cursor="pointer"]';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea,[contenteditable="true"]';

/**
 * Desktop-only custom cursor: an exact dot plus a trailing ring that grows over
 * interactive elements. Hidden over text fields (native caret is shown) and
 * never mounted on touch devices or with reduced motion.
 */
export default function Cursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('custom-cursor');

    const dot = dotRef.current;
    const ring = ringRef.current;
    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    let running = false;
    let state = 'default';
    let pressed = false;

    const render = () => {
      rx += (x - rx) * 0.24;
      ry += (y - ry) * 0.24;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const scale = (state === 'pointer' ? 1.55 : state === 'grab' ? 1.25 : 1) * (pressed ? 0.82 : 1);
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${scale})`;
      if (Math.abs(x - rx) > 0.1 || Math.abs(y - ry) > 0.1) {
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
      dot.dataset.state = next;
    };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (x < -50) {
        rx = e.clientX;
        ry = e.clientY;
      }
      x = e.clientX;
      y = e.clientY;
      const t = e.target;
      if (t && t.closest) {
        if (t.closest(TEXT)) setState('text');
        else if (t.closest('[data-cursor="grab"]')) setState('grab');
        else if (t.closest('[data-resize]')) setState('text');
        else if (t.closest(INTERACTIVE)) setState('pointer');
        else setState('default');
      }
      dot.style.opacity = state === 'text' ? '0' : '1';
      ring.style.opacity = state === 'text' ? '0' : '1';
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
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove('custom-cursor');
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
        className="absolute -left-[15px] -top-[15px] h-[30px] w-[30px] rounded-full border border-electric/55 opacity-0 transition-[opacity,border-color,background-color] duration-200 data-[state=grab]:border-cyan/70 data-[state=pointer]:border-electric/80 data-[state=pointer]:bg-electric/10"
        style={{ willChange: 'transform' }}
      />
      <div
        ref={dotRef}
        className="absolute -left-[3px] -top-[3px] h-[6px] w-[6px] rounded-full bg-ink opacity-0 shadow-[0_0_8px_rgb(96_165_250/0.8)] transition-opacity duration-150"
        style={{ willChange: 'transform' }}
      />
    </div>
  );
}
