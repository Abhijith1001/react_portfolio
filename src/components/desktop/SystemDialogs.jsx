'use client';

import { useShallow } from 'zustand/react/shallow';
import { useSystemStore } from '@/store/useSystemStore';
import { useVisibleApps } from '@/hooks/useVisibleApps';
import { siteConfig } from '@/data/site';
import Modal from '../shared/Modal';
import DevOSLogo from '../shared/DevOSLogo';

const SHORTCUTS = [
  ['Alt + 1 … 9', 'Open an application (in dock order)'],
  ['Alt + W', 'Close the focused window'],
  ['Alt + M', 'Minimize the focused window'],
  ['Alt + F', 'Maximize / restore the focused window'],
  ['Alt + D', 'Show desktop (minimize all)'],
  ['Double-click title bar', 'Maximize / restore'],
  ['↑ / ↓ in Terminal', 'Command history'],
  ['Tab in Terminal', 'Complete a command'],
  ['Esc during intro', 'Skip the intro'],
];

/** "About DEV OS" and "Keyboard Shortcuts" system dialogs. */
export default function SystemDialogs() {
  const apps = useVisibleApps();
  const { dialog, setDialog } = useSystemStore(useShallow((s) => ({ dialog: s.dialog, setDialog: s.setDialog })));
  const close = () => setDialog(null);

  return (
    <>
      <Modal open={dialog === 'about'} onClose={close} title="About DEV OS">
        <div className="flex flex-col items-center text-center">
          <DevOSLogo size={52} glow />
          <p className="mt-3 text-lg font-semibold tracking-[0.25em] text-ink">DEV OS</p>
          <p className="text-xs text-muted">Version {siteConfig.version} · SERVER ROOM OS</p>
        </div>
        <dl className="mt-5 space-y-2 text-xs">
          {[
            ['Interface', 'Next.js · React · Tailwind CSS'],
            ['3D', 'Three.js · React Three Fiber · Drei'],
            ['Motion', 'GSAP · Framer Motion'],
            ['State', 'Zustand'],
            ['Applications', `${apps.length}`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-white/5 pb-2">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right text-ink/90">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          DEV OS is a portfolio interface that runs entirely in your browser. The terminal, status panels and boot logs are
          simulations — no command reaches a real server.
        </p>
      </Modal>

      <Modal open={dialog === 'shortcuts'} onClose={close} title="Keyboard Shortcuts" width={480}>
        <ul className="space-y-1.5">
          {SHORTCUTS.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between gap-4 rounded-lg px-2 py-1.5 text-xs odd:bg-white/[0.03]">
              <kbd className="rounded-md border border-line bg-white/5 px-2 py-0.5 font-mono text-[11px] text-ink">{k}</kbd>
              <span className="text-right text-muted">{v}</span>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
