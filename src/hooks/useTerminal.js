'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { complete, createCommands, executeLine } from '@/data/terminalCommands';
import { siteConfig } from '@/data/site';
import { launchApp } from '@/hooks/useWindowManager';
import { useSystemStore } from '@/store/useSystemStore';
import { safeStorage } from '@/lib/utils';
import { sound } from '@/lib/sound';

const HISTORY_KEY = 'devos.terminal.history';
const MAX_HISTORY = 60;
const MAX_LINES = 400;

let lineId = 0;
const mk = (segments, kind = 'out') => ({ id: ++lineId, segments, kind });

export const PROMPT = [
  { t: 'visitor', c: 'text-emerald-400' },
  { t: '@', c: 'text-muted' },
  { t: 'devos', c: 'text-electric' },
  { t: ':~$ ', c: 'text-muted' },
];

function welcome() {
  return [
    mk([{ t: `DEV OS ${siteConfig.version} — devsh`, c: 'text-ink font-semibold' }, { t: '  (simulated shell)', c: 'text-muted' }], 'sys'),
    mk([{ t: 'Commands run in your browser and only read portfolio data — nothing here touches a real server.', c: 'text-muted' }], 'sys'),
    mk(['Type ', { t: 'help', c: 'text-electric', run: 'help' }, ' to get started, or try ', { t: 'neofetch', c: 'text-electric', run: 'neofetch' }, '.'], 'sys'),
    mk([''], 'sys'),
  ];
}

function loadHistory() {
  try {
    const raw = safeStorage('session')?.getItem(HISTORY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string').slice(-MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

/** State machine for the DEV OS terminal: output lines, input, history and completion. */
export function useTerminal({ onClose } = {}) {
  const [lines, setLines] = useState(welcome);
  const [input, setInput] = useState('');
  const [matrix, setMatrix] = useState(false);
  const history = useRef(null);
  if (history.current === null) history.current = typeof window === 'undefined' ? [] : loadHistory();
  const cursor = useRef(-1); // -1 = editing a new line
  const draft = useRef('');

  const push = useCallback((newLines) => {
    setLines((prev) => {
      const next = [...prev, ...newLines];
      return next.length > MAX_LINES ? next.slice(next.length - MAX_LINES) : next;
    });
  }, []);

  const commands = useMemo(
    () =>
      createCommands({
        open: (appId, payload) => launchApp(appId, payload),
        clear: () => setLines([]),
        close: () => onClose?.(),
        history: () => [...history.current],
        matrix: () => setMatrix(true),
        uptime: () => Date.now() - (useSystemStore.getState().bootedAt || Date.now()),
        viewport: () => ({ width: window.innerWidth, height: window.innerHeight }),
        developerMode: () => useSystemStore.getState().developerMode,
        toggleDeveloperMode: () => useSystemStore.getState().toggleDeveloperMode(),
        reducedMotion: () => useSystemStore.getState().device.reducedMotion,
      }),
    [onClose],
  );

  const run = useCallback(
    (raw) => {
      const value = raw.trim();
      const echo = mk([...PROMPT, { t: raw, c: 'text-ink' }], 'in');
      if (!value) {
        push([echo]);
        return;
      }
      const h = history.current;
      if (h[h.length - 1] !== value) h.push(value);
      if (h.length > MAX_HISTORY) h.shift();
      try {
        safeStorage('session')?.setItem(HISTORY_KEY, JSON.stringify(h));
      } catch {
        /* storage unavailable */
      }
      cursor.current = -1;
      draft.current = '';

      let out;
      try {
        out = executeLine(commands, value);
      } catch (err) {
        out = [[{ t: `devsh: ${err?.message || 'command failed'}`, c: 'text-rose-400' }]];
      }
      const isClear = value.split(/\s+/)[0].toLowerCase() === 'clear';
      const failed = out[0]?.[0]?.t?.startsWith?.('devsh: command not found');
      sound?.play(failed ? 'error' : 'type');
      if (isClear) return;
      push([echo, ...out.map((segs) => mk(segs, failed ? 'err' : 'out')), mk([''])]);
    },
    [commands, push],
  );

  const onKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        run(input);
        setInput('');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const h = history.current;
        if (!h.length) return;
        if (cursor.current === -1) {
          draft.current = input;
          cursor.current = h.length - 1;
        } else cursor.current = Math.max(0, cursor.current - 1);
        setInput(h[cursor.current]);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const h = history.current;
        if (cursor.current === -1) return;
        if (cursor.current >= h.length - 1) {
          cursor.current = -1;
          setInput(draft.current);
        } else {
          cursor.current += 1;
          setInput(h[cursor.current]);
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const { value, options } = complete(commands, input);
        setInput(value);
        if (options.length > 1) {
          push([mk([...PROMPT, { t: input, c: 'text-ink' }], 'in'), mk(options.map((o, i) => ({ t: (i ? '   ' : '') + o, c: 'text-electric' })))]);
        }
      } else if (e.key === 'l' && e.ctrlKey) {
        e.preventDefault();
        setLines([]);
      } else if (e.key === 'c' && e.ctrlKey && !window.getSelection()?.toString()) {
        e.preventDefault();
        push([mk([...PROMPT, { t: `${input}^C`, c: 'text-ink' }], 'in')]);
        setInput('');
      }
    },
    [commands, input, push, run],
  );

  /** Live hint: does the typed command exist? */
  const status = useMemo(() => {
    const name = input.trim().split(/\s+/)[0]?.toLowerCase();
    if (!name) return 'empty';
    if (commands[name]) return 'valid';
    return Object.keys(commands).some((n) => n.startsWith(name)) ? 'partial' : 'unknown';
  }, [commands, input]);

  const stopMatrix = useCallback(() => setMatrix(false), []);

  return { lines, input, setInput, run, onKeyDown, matrix, stopMatrix, status };
}
