import { APP_MAP } from '@/data/apps';
import { ICONS } from './Icon';
import { cn } from '@/lib/utils';

/**
 * Custom DEV OS application icon: a squircle with a layered gradient, a faint
 * rack-unit texture and a glass highlight. `fluid` fills its parent (used by
 * the magnifying dock).
 */
export default function AppIcon({ appId, size = 56, fluid = false, className }) {
  const app = APP_MAP[appId];
  if (!app) return null;
  const Glyph = ICONS[app.icon];
  const [from, to] = app.gradient;

  return (
    <span
      className={cn('relative inline-grid shrink-0 place-items-center overflow-hidden', fluid && 'h-full w-full', className)}
      style={{
        ...(fluid ? { borderRadius: '27%' } : { width: size, height: size, borderRadius: Math.round(size * 0.27) }),
        background: `linear-gradient(150deg, ${from} 0%, ${to} 100%)`,
        boxShadow:
          'inset 0 1px 0 rgb(255 255 255 / 0.3), inset 0 -1px 0 rgb(0 0 0 / 0.35), 0 10px 22px -10px rgb(0 0 0 / 0.75)',
      }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-0"
        style={{ backgroundImage: 'repeating-linear-gradient(180deg, transparent 0 6px, rgb(255 255 255 / 0.05) 6px 7px)' }}
      />
      <span className="absolute inset-x-0 top-0 h-1/2" style={{ background: 'linear-gradient(180deg, rgb(255 255 255 / 0.22), transparent)' }} />
      {Glyph ? (
        <Glyph
          size={fluid ? '46%' : Math.round(size * 0.46)}
          color={app.glyph || '#ffffff'}
          strokeWidth={1.75}
          className="relative drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]"
        />
      ) : null}
    </span>
  );
}
