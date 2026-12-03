'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Check, Volume2, VolumeX, Wifi, WifiOff, UserRound, ExternalLink } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { APP_MAP } from '@/data/apps';
import { useProfile } from '@/store/useContentStore';
import { useVisibleApps } from '@/hooks/useVisibleApps';
import { useWindowStore } from '@/store/useWindowStore';
import { useSystemStore } from '@/store/useSystemStore';
import { launchApp, closeWindow, minimizeWindow } from '@/hooks/useWindowManager';
import DevOSLogo from '../shared/DevOSLogo';
import { cn, formatUptime } from '@/lib/utils';

function useNow(interval = 15000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}

function Dropdown({ items, onClose, align = 'left', labelledBy, width = 230 }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const first = el?.querySelector('[role="menuitem"]:not([disabled]), [role="menuitemcheckbox"]:not([disabled])');
    first?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (e) => {
    const nodes = Array.from(ref.current.querySelectorAll('[role^="menuitem"]:not([disabled])'));
    const i = nodes.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      nodes[(i + 1) % nodes.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nodes[(i - 1 + nodes.length) % nodes.length]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose(true);
    }
  };

  return (
    <motion.div
      ref={ref}
      role="menu"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      className={cn('glass-strong absolute top-full mt-1.5 rounded-xl p-1.5 shadow-window', align === 'right' ? 'right-0' : 'left-0')}
      style={{ width }}
      initial={{ opacity: 0, y: -4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.1 } }}
      transition={{ duration: 0.14 }}
    >
      {items.map((item, i) => {
        if (item.separator) return <div key={`sep-${i}`} className="my-1 h-px bg-white/10" role="separator" />;
        if (item.heading) {
          return (
            <div key={`h-${i}`} className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold tracking-[0.14em] text-muted/70 uppercase">
              {item.heading}
            </div>
          );
        }
        const isCheck = typeof item.checked === 'boolean';
        return (
          <button
            key={item.label}
            type="button"
            role={isCheck ? 'menuitemcheckbox' : 'menuitem'}
            aria-checked={isCheck ? item.checked : undefined}
            disabled={item.disabled}
            onClick={() => {
              item.onSelect?.();
              onClose(false);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-ink/90 outline-none hover:bg-primary/80 hover:text-white focus-visible:bg-primary/80 focus-visible:text-white disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <span className="grid w-3.5 place-items-center">{item.checked ? <Check size={13} /> : null}</span>
            <span className="flex-1 truncate">{item.label}</span>
            {item.shortcut ? <span className="font-mono text-[10px] text-muted">{item.shortcut}</span> : null}
            {item.external ? <ExternalLink size={12} className="text-muted" /> : null}
          </button>
        );
      })}
    </motion.div>
  );
}

function StatusPanel() {
  const { device, soundEnabled, bootedAt } = useSystemStore(
    useShallow((s) => ({ device: s.device, soundEnabled: s.soundEnabled, bootedAt: s.bootedAt })),
  );
  const openCount = useWindowStore((s) => s.order.length);
  const now = useNow(1000);
  const rows = [
    ['Network', device.online ? 'Online' : 'Offline', device.online],
    ['Graphics', device.webgl ? 'WebGL available' : '2D fallback', device.webgl],
    ['Display', `${device.width} × ${device.height} · ${device.tier}`, true],
    ['Motion', device.reducedMotion ? 'Reduced' : 'Full', true],
    ['Sound', soundEnabled ? 'On' : 'Off', true],
    ['Open windows', String(openCount), true],
    ['Session uptime', formatUptime(now.getTime() - bootedAt), true],
  ];
  return (
    <div className="glass-strong absolute top-full right-0 mt-1.5 w-72 rounded-xl p-3 shadow-window" role="dialog" aria-label="System status">
      <div className="mb-2 flex items-center gap-2">
        <span className={cn('h-2 w-2 rounded-full', device.online ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400')} />
        <p className="text-sm font-semibold text-ink">{device.online ? 'All systems normal' : 'Working offline'}</p>
      </div>
      <dl className="space-y-1.5 text-xs">
        {rows.map(([k, v, ok]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="text-muted">{k}</dt>
            <dd className={cn('font-mono', ok ? 'text-ink/90' : 'text-amber-300')}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 border-t border-white/10 pt-2 text-[11px] leading-relaxed text-muted/80">
        Values describe your browser session. DEV OS is a front-end experience, not live server infrastructure.
      </p>
    </div>
  );
}

function ProfilePanel({ onClose }) {
  const profile = useProfile();
  const open = (id) => {
    launchApp(id);
    onClose();
  };
  return (
    <div className="glass-strong absolute top-full right-0 mt-1.5 w-72 rounded-xl p-4 shadow-window" role="dialog" aria-label="Developer profile">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-primary to-[#1e3a8a] text-sm font-semibold text-white">
          {profile.initials || <UserRound size={18} />}
        </div>
        <div className="min-w-0">
          {profile.name ? <p className="truncate text-sm font-semibold text-ink">{profile.name}</p> : null}
          <p className="truncate text-xs text-muted">{profile.role}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {['about', 'resume', 'contact'].map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => open(id)}
            className="rounded-lg border border-line bg-white/[0.04] px-2 py-2 text-xs text-ink/90 transition-colors hover:border-electric/40 hover:bg-primary/20"
          >
            {APP_MAP[id].short}
          </button>
        ))}
      </div>
      {profile.github?.url ? (
        <a
          href={profile.github.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-2 text-xs text-muted transition-colors hover:text-ink"
        >
          GitHub profile <ExternalLink size={12} />
        </a>
      ) : null}
    </div>
  );
}

/** Top menu bar: system menus, active app, status, sound, clock and profile. */
function MenuBar() {
  const profile = useProfile();
  const apps = useVisibleApps();
  const shortcutFor = (id) => {
    const i = apps.findIndex((a) => a.id === id);
    return i >= 0 && i < 9 ? `Alt ${i + 1}` : undefined;
  };
  const [open, setOpen] = useState(null);
  const barRef = useRef(null);
  const triggerRefs = useRef({});
  const now = useNow();

  const { windows, order, focusedId } = useWindowStore(useShallow((s) => ({ windows: s.windows, order: s.order, focusedId: s.focusedId })));
  const toggleMaximize = useWindowStore((s) => s.toggleMaximize);
  const minimizeAll = useWindowStore((s) => s.minimizeAll);
  const focusApp = useWindowStore((s) => s.focusApp);
  const { device, soundEnabled, developerMode, reduced } = useSystemStore(
    useShallow((s) => ({ device: s.device, soundEnabled: s.soundEnabled, developerMode: s.developerMode, reduced: s.device.reducedMotion })),
  );
  const { toggleSound, toggleDeveloperMode, replayIntro, setDialog } = useSystemStore(
    useShallow((s) => ({ toggleSound: s.toggleSound, toggleDeveloperMode: s.toggleDeveloperMode, replayIntro: s.replayIntro, setDialog: s.setDialog })),
  );

  const active = focusedId ? APP_MAP[focusedId] : null;

  const close = useCallback((refocus) => {
    setOpen((current) => {
      if (refocus && current) triggerRefs.current[current]?.focus();
      return null;
    });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!barRef.current?.contains(e.target)) setOpen(null);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const menus = [
    {
      id: 'logo',
      label: <DevOSLogo size={16} />,
      aria: 'DEV OS menu',
      items: [
        { label: 'About DEV OS', onSelect: () => setDialog('about') },
        { label: 'Keyboard Shortcuts', onSelect: () => setDialog('shortcuts') },
        { separator: true },
        { label: 'Developer Mode', checked: developerMode, onSelect: toggleDeveloperMode },
        { label: 'Replay Intro', onSelect: replayIntro },
      ],
    },
    {
      id: 'app',
      label: <span className="font-semibold">{active ? active.title : 'Workspace'}</span>,
      aria: `${active ? active.title : 'Workspace'} menu`,
      items: active
        ? [
            { heading: active.description },
            { label: `Minimize ${active.short}`, shortcut: 'Alt M', onSelect: () => minimizeWindow(active.id) },
            { label: `Close ${active.short}`, shortcut: 'Alt W', onSelect: () => closeWindow(active.id) },
          ]
        : [
            { heading: 'No window focused' },
            { label: 'Open Projects', onSelect: () => launchApp('projects') },
            { label: 'Open About Me', onSelect: () => launchApp('about') },
          ],
    },
    {
      id: 'file',
      label: 'File',
      items: [
        { label: 'Open Projects', shortcut: shortcutFor('projects'), onSelect: () => launchApp('projects') },
        { label: 'Open Terminal', shortcut: shortcutFor('terminal'), onSelect: () => launchApp('terminal') },
        { separator: true },
        { label: 'View Resume', onSelect: () => launchApp('resume') },
        { label: 'Download Resume', onSelect: () => launchApp('resume', { action: 'download' }) },
        { label: 'Print Resume', onSelect: () => launchApp('resume', { action: 'print' }) },
        { separator: true },
        { label: 'Close Window', shortcut: 'Alt W', disabled: !active, onSelect: () => active && closeWindow(active.id) },
      ],
    },
    {
      id: 'view',
      label: 'View',
      items: [
        { label: 'Developer Mode', checked: developerMode, onSelect: toggleDeveloperMode },
        { label: 'Sound Effects', checked: soundEnabled, onSelect: toggleSound },
        { separator: true },
        { label: 'Show Desktop', shortcut: 'Alt D', disabled: !order.length, onSelect: minimizeAll },
        { label: 'Replay Intro', onSelect: replayIntro },
      ],
    },
    {
      id: 'window',
      label: 'Window',
      items: [
        { label: 'Minimize', shortcut: 'Alt M', disabled: !active, onSelect: () => active && minimizeWindow(active.id) },
        {
          label: active && windows[active.id]?.maximized ? 'Restore Size' : 'Maximize',
          shortcut: 'Alt F',
          disabled: !active,
          onSelect: () => active && toggleMaximize(active.id),
        },
        { label: 'Close', shortcut: 'Alt W', disabled: !active, onSelect: () => active && closeWindow(active.id) },
        { separator: true },
        ...(order.length
          ? order.map((id) => ({
              label: `${APP_MAP[id].title}${windows[id]?.minimized ? ' (minimized)' : ''}`,
              checked: focusedId === id,
              onSelect: () => focusApp(id),
            }))
          : [{ heading: 'No open windows' }]),
      ],
    },
    {
      id: 'help',
      label: 'Help',
      items: [
        { label: 'Keyboard Shortcuts', onSelect: () => setDialog('shortcuts') },
        { label: 'Terminal Commands', onSelect: () => launchApp('terminal', { command: 'help' }) },
        { label: 'Contact the Developer', onSelect: () => launchApp('contact') },
        { separator: true },
        { label: 'About DEV OS', onSelect: () => setDialog('about') },
      ],
    },
  ];

  const onTriggerKey = (e, index) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = menus[(index + (e.key === 'ArrowRight' ? 1 : -1) + menus.length) % menus.length];
      triggerRefs.current[next.id]?.focus();
      if (open) setOpen(next.id);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(menus[index].id);
    }
  };

  const dateLabel = now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <motion.header
      ref={barRef}
      className="glass-strong absolute inset-x-0 top-0 z-[60] flex h-8 items-center justify-between border-x-0 border-t-0 px-2 text-[13px] text-ink/90"
      initial={{ y: reduced ? 0 : -36, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: reduced ? 0 : 0.35, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <nav className="flex min-w-0 items-center" aria-label="Menu bar">
        {menus.map((menu, i) => (
          <div key={menu.id} className={cn('relative', menu.id !== 'logo' && menu.id !== 'app' && 'hidden sm:block')}>
            <button
              ref={(el) => {
                triggerRefs.current[menu.id] = el;
              }}
              id={`menu-${menu.id}`}
              type="button"
              aria-haspopup="menu"
              aria-expanded={open === menu.id}
              aria-label={typeof menu.label === 'string' ? undefined : menu.aria}
              onClick={() => setOpen((o) => (o === menu.id ? null : menu.id))}
              onPointerEnter={() => open && open !== menu.id && setOpen(menu.id)}
              onKeyDown={(e) => onTriggerKey(e, i)}
              className={cn(
                'flex h-6 items-center rounded-md px-2.5 transition-colors outline-none focus-visible:bg-white/15',
                open === menu.id ? 'bg-white/15' : 'hover:bg-white/10',
              )}
            >
              {menu.label}
            </button>
            <AnimatePresence>
              {open === menu.id ? <Dropdown items={menu.items} onClose={close} labelledBy={`menu-${menu.id}`} /> : null}
            </AnimatePresence>
          </div>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-0.5">
        {developerMode ? (
          <span className="mr-1 rounded border border-cyan/40 px-1.5 py-px font-mono text-[10px] tracking-wider text-cyan">DEV MODE</span>
        ) : null}
        <span className="grid h-6 w-7 place-items-center text-muted" title={device.online ? 'Network: online' : 'Network: offline'}>
          {device.online ? <Wifi size={14} aria-label="Network online" /> : <WifiOff size={14} className="text-amber-400" aria-label="Network offline" />}
        </span>
        <div className="relative">
          <button
            type="button"
            aria-label="System status"
            aria-expanded={open === 'status'}
            onClick={() => setOpen((o) => (o === 'status' ? null : 'status'))}
            className={cn('relative grid h-6 w-7 place-items-center rounded-md text-muted transition-colors hover:bg-white/10 hover:text-ink', open === 'status' && 'bg-white/15 text-ink')}
          >
            <Activity size={14} />
            <span className={cn('absolute top-1 right-1 h-1.5 w-1.5 rounded-full', device.online ? 'bg-emerald-400' : 'bg-amber-400')} />
          </button>
          <AnimatePresence>{open === 'status' ? <StatusPanel /> : null}</AnimatePresence>
        </div>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Turn sound off' : 'Turn sound on'}
          className="grid h-6 w-7 place-items-center rounded-md text-muted transition-colors hover:bg-white/10 hover:text-ink"
        >
          {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>
        <time className="px-2 text-[12.5px] whitespace-nowrap tabular-nums" dateTime={now.toISOString()}>
          <span className="hidden text-muted md:inline">{dateLabel}&nbsp;&nbsp;</span>
          {timeLabel}
        </time>
        <div className="relative">
          <button
            type="button"
            aria-label="Developer profile"
            aria-expanded={open === 'profile'}
            onClick={() => setOpen((o) => (o === 'profile' ? null : 'profile'))}
            className="ml-0.5 grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-primary to-[#1e3a8a] text-[9px] font-semibold text-white ring-1 ring-white/20 transition hover:ring-electric/60"
          >
            {profile.initials || <UserRound size={12} />}
          </button>
          <AnimatePresence>{open === 'profile' ? <ProfilePanel onClose={() => setOpen(null)} /> : null}</AnimatePresence>
        </div>
      </div>
    </motion.header>
  );
}

export default memo(MenuBar);
