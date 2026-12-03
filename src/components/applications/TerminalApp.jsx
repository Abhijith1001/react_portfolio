'use client';

import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import { CornerDownLeft } from 'lucide-react';
import { useAppWindow } from '@/context/DesktopContext';
import { useTerminal, PROMPT } from '@/hooks/useTerminal';
import { launchApp } from '@/hooks/useWindowManager';
import { cn } from '@/lib/utils';

const QUICK = ['help', 'about', 'projects', 'skills', 'neofetch', 'sudo hire-me'];

function Segment({ seg, onRun }) {
  if (typeof seg === 'string') return seg;
  if (seg.run) {
    return (
      <button type="button" onClick={() => onRun(seg.run)} className={cn('cursor-pointer underline decoration-dotted underline-offset-2 hover:decoration-solid', seg.c)}>
        {seg.t}
      </button>
    );
  }
  if (seg.open) {
    return (
      <button type="button" onClick={() => launchApp(seg.open, seg.payload)} className={cn('cursor-pointer underline decoration-dotted underline-offset-2 hover:decoration-solid', seg.c)}>
        {seg.t}
      </button>
    );
  }
  if (seg.href) {
    return (
      <a href={seg.href} target="_blank" rel="noopener noreferrer" className={cn('underline decoration-dotted underline-offset-2 hover:decoration-solid', seg.c)}>
        {seg.t}
      </a>
    );
  }
  return <span className={seg.c}>{seg.t}</span>;
}

const Line = memo(function Line({ line, onRun }) {
  return (
    <div className={cn('min-h-[1.5em] break-words whitespace-pre-wrap', line.kind === 'err' && 'text-rose-300')}>
      {line.segments.map((seg, i) => (
        <Segment key={i} seg={seg} onRun={onRun} />
      ))}
    </div>
  );
});

/** Falling-glyph overlay; stops on any key, click or after a few seconds. */
function Matrix({ onDone }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const glyphs = 'アイウエオカキクケコサシスセソ0123456789<>{}[]/=+*DEVOS'.split('');
    let raf = 0;
    let cols = [];
    const size = 14;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = r.width * dpr;
      canvas.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Array.from({ length: Math.ceil(r.width / size) }, () => Math.random() * -40);
    };
    resize();
    let last = 0;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 45) return;
      last = now;
      const { width, height } = canvas.getBoundingClientRect();
      ctx.fillStyle = 'rgba(5, 8, 15, 0.16)';
      ctx.fillRect(0, 0, width, height);
      ctx.font = `${size}px var(--font-jetbrains), monospace`;
      cols.forEach((y, i) => {
        const ch = glyphs[(Math.random() * glyphs.length) | 0];
        ctx.fillStyle = Math.random() > 0.96 ? '#e0f2fe' : i % 7 === 0 ? '#22d3ee' : '#3b82f6';
        ctx.fillText(ch, i * size, y * size);
        cols[i] = y * size > height && Math.random() > 0.975 ? 0 : y + 1;
      });
    };
    raf = requestAnimationFrame(draw);
    const stop = () => onDone();
    const timer = setTimeout(stop, 7000);
    window.addEventListener('keydown', stop);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener('keydown', stop);
      window.removeEventListener('resize', resize);
    };
  }, [onDone]);
  return <canvas ref={ref} onClick={onDone} className="absolute inset-0 z-20 h-full w-full cursor-pointer bg-void" aria-label="Matrix animation. Press any key to exit." />;
}

export default function TerminalApp() {
  const { payload, isMobile, close } = useAppWindow();
  const { lines, input, setInput, run, onKeyDown, matrix, stopMatrix, status } = useTerminal({ onClose: close });
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const ranPayload = useRef(null);

  // Keep the newest output in view.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  // Focus the prompt when the window opens (not on touch devices: avoids popping the keyboard).
  useEffect(() => {
    if (!isMobile) inputRef.current?.focus({ preventScroll: true });
  }, [isMobile]);

  // Opened with a command, e.g. launchApp('terminal', { command: 'neofetch' }).
  useEffect(() => {
    if (payload?.command && ranPayload.current !== payload._ts) {
      ranPayload.current = payload._ts;
      run(payload.command);
    }
  }, [payload, run]);

  const focusInput = () => {
    if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
  };

  const runFromClick = (cmd) => {
    run(cmd);
    if (!isMobile) inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="relative flex h-full flex-col bg-[#060a12] font-mono text-[12.5px] leading-[1.5] text-ink/85">
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-2 scrollbar-thin"
        onClick={focusInput}
        role="log"
        aria-live="polite"
        aria-label="Terminal output"
      >
        {lines.map((l) => (
          <Line key={l.id} line={l} onRun={runFromClick} />
        ))}

        {/* Prompt */}
        <form
          className="flex items-center"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <span className="shrink-0 whitespace-pre">
            {PROMPT.map((s) => (
              <span key={s.t} className={s.c}>
                {s.t}
              </span>
            ))}
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            className={cn(
              'min-w-0 flex-1 bg-transparent caret-cyan outline-none',
              status === 'valid' ? 'text-emerald-300' : status === 'unknown' ? 'text-rose-300' : 'text-ink',
            )}
            aria-label="Terminal command"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
        </form>
      </div>

      {isMobile ? (
        <div className="shrink-0 border-t border-line bg-navy/95 p-2">
          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => run(q)} className="shrink-0 rounded-full border border-line px-3 py-1 text-[11px] text-ink/85 active:bg-white/10">
                {q}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              run(input);
              setInput('');
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-white"
          >
            <CornerDownLeft size={15} /> Run command
          </button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center justify-between border-t border-white/5 px-4 py-1 text-[10.5px] text-muted">
          <span>devsh · simulated · Tab to complete · ↑↓ history</span>
          <span className={cn(status === 'valid' ? 'text-emerald-400' : status === 'unknown' ? 'text-rose-400' : '')}>
            {status === 'valid' ? 'command found' : status === 'unknown' ? 'unknown command' : status === 'partial' ? 'press Tab' : ''}
          </span>
        </div>
      )}

      {matrix ? <Matrix onDone={stopMatrix} /> : null}
    </div>
  );
}
