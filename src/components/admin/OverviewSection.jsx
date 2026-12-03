'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Copy, Loader2 } from 'lucide-react';
import { CMS, LOCAL_PREVIEW } from '@/lib/cms/config';
import { cmsErrorMessage } from '@/lib/cms/client';
import { normalizePost } from '@/lib/cms/content';
import { loadSingleton, loadTable } from '@/lib/cms/admin';
import { cn } from '@/lib/utils';
import { Badge, Panel } from './fields';

const CHECKS = [
  {
    key: 'freeze_database',
    want: true,
    label: 'Freeze Database is on',
    why: 'Only admin accounts (access group 90+) can create, edit or delete records. Without it, any signed-in or anonymous visitor could write to your public tables.',
  },
  {
    key: 'prevent_signup',
    want: true,
    label: 'Sign-ups are disabled',
    why: 'Nobody else needs an account on this project.',
  },
  {
    key: 'prevent_anonymous',
    want: true,
    label: 'Anonymous posts are disabled',
    why: 'Extra protection in case the database is ever unfrozen.',
  },
];

function CheckRow({ ok, unknown, label, why }) {
  const Icon = ok ? CheckCircle2 : CircleAlert;
  return (
    <li className="flex gap-3 border-b border-white/5 py-3 last:border-0">
      <Icon size={17} className={cn('mt-0.5 shrink-0', unknown ? 'text-muted' : ok ? 'text-emerald-400' : 'text-amber-300')} aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-sm text-ink">
          {label} <span className="sr-only">{unknown ? '(unknown)' : ok ? '(ok)' : '(needs attention)'}</span>
        </p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{why}</p>
      </div>
    </li>
  );
}

export default function OverviewSection({ cms, user, go }) {
  const [conf, setConf] = useState(null);
  const [counts, setCounts] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [info, posts, projects, experience, profile, resume] = await Promise.all([
          // refresh: the SDK otherwise reuses settings cached in this tab, so a change made in the dashboard would not show.
          cms.getConnectionInfo({ refresh: true }),
          loadTable(cms, 'posts'),
          loadTable(cms, 'projects'),
          loadTable(cms, 'experience'),
          loadSingleton(cms, 'profile'),
          loadSingleton(cms, 'resume'),
        ]);
        if (!alive) return;
        const normalized = posts.map(normalizePost).filter(Boolean);
        setConf(info?.conf || {});
        setCounts({
          published: normalized.filter((p) => p.status === 'published').length,
          drafts: normalized.filter((p) => p.status !== 'published').length,
          projects: projects.length,
          experience: experience.length,
          profile: Boolean(profile),
          resume: Boolean(resume?.bin?.file?.length),
        });
      } catch (err) {
        if (alive) setError(cmsErrorMessage(err));
      }
    })();
    return () => {
      alive = false;
    };
  }, [cms]);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(user.user_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the ID is selectable */
    }
  };

  const adminIdsSet = CMS.adminIds.length > 0;
  const listed = CMS.adminIds.includes(user.user_id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-muted">
          Changes are saved to {LOCAL_PREVIEW ? 'this browser (local preview)' : 'Skapi'} and show up on the site the next time it is opened.
        </p>
      </div>

      {error ? <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Published posts', value: counts?.published, sub: counts ? `${counts.drafts} draft${counts.drafts === 1 ? '' : 's'}` : '', to: 'posts' },
          { label: 'Project records', value: counts?.projects, sub: 'edits and new projects', to: 'projects' },
          { label: 'Experience records', value: counts?.experience, sub: 'edits and new roles', to: 'experience' },
          { label: 'Resume PDF', value: counts ? (counts.resume ? 'Uploaded' : 'None') : undefined, sub: counts?.profile ? 'Profile edited' : 'Profile: built-in', to: 'resume' },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => go(card.to)}
            className="rounded-2xl border border-line bg-surface/50 p-4 text-left transition-colors hover:border-electric/40"
          >
            <p className="text-xs text-muted">{card.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{card.value ?? <Loader2 size={18} className="mt-1.5 animate-spin text-muted" />}</p>
            <p className="mt-0.5 text-[11.5px] text-muted">{card.sub}</p>
          </button>
        ))}
      </div>

      <Panel
        title="Project security"
        description={LOCAL_PREVIEW ? 'Shown as a real Skapi project would report it. Local preview has no server to secure.' : 'Read from your Skapi project settings.'}
      >
        {conf ? (
          <ul>
            {CHECKS.map((c) => {
              const unknown = typeof conf[c.key] !== 'boolean';
              return <CheckRow key={c.key} unknown={unknown} ok={!unknown && conf[c.key] === c.want} label={c.label} why={c.why} />;
            })}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Loader2 size={14} className="animate-spin" /> Checking…
          </p>
        )}
      </Panel>

      <Panel title="Your admin account" description="Pin the site to your account so content written by anyone else is ignored.">
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded-lg border border-line bg-void/60 px-2.5 py-1.5 font-mono text-xs text-cyan select-all">{user.user_id}</code>
          <button
            type="button"
            onClick={copyId}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs text-ink hover:bg-white/[0.06]"
          >
            <Copy size={12} /> {copied ? 'Copied' : 'Copy'}
          </button>
          {adminIdsSet ? (
            listed ? (
              <Badge tone="green">Listed in NEXT_PUBLIC_SKAPI_ADMIN_IDS</Badge>
            ) : (
              <Badge tone="red">Not listed: the site ignores your edits</Badge>
            )
          ) : (
            <Badge tone="amber">NEXT_PUBLIC_SKAPI_ADMIN_IDS not set</Badge>
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Add <code className="font-mono text-ink/80">NEXT_PUBLIC_SKAPI_ADMIN_IDS={'<this id>'}</code> to your environment variables. It is a second safety net on top of Freeze
          Database.
        </p>
      </Panel>

      <Panel title="Good to know">
        <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted marker:text-electric/70">
          <li>Built-in content from src/data/ stays as the fallback. Records saved here are layered on top, and deleting a record restores the built-in version.</li>
          <li>Drafts are hidden on the site, but they live in a public table, so anyone who knows the project ID could read them through the Skapi API. Keep secrets out of drafts.</li>
          <li>Search engines and link previews read the built-in content. Live edits appear for visitors once the page has loaded.</li>
          <li>Uploaded files (resume, images) are public.</li>
        </ul>
      </Panel>
    </div>
  );
}
