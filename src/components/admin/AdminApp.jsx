'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, FolderKanban, History, LayoutDashboard, Loader2, LogOut, Newspaper, ShieldAlert, UserRound } from 'lucide-react';
import { CMS, LOCAL_PREVIEW, cmsEnabled } from '@/lib/cms/config';
import { cmsErrorMessage, getCms } from '@/lib/cms/client';
import { isAdmin } from '@/lib/cms/admin';
import { cn } from '@/lib/utils';
import DevOSLogo from '@/components/shared/DevOSLogo';
import { Badge, Text, inputClass } from './fields';
import OverviewSection from './OverviewSection';
import PostsSection from './PostsSection';
import ProjectsSection from './ProjectsSection';
import ExperienceSection from './ExperienceSection';
import ProfileSection from './ProfileSection';
import ResumeSection from './ResumeSection';

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, Component: OverviewSection },
  { id: 'posts', label: 'Blog posts', icon: Newspaper, Component: PostsSection },
  { id: 'projects', label: 'Projects', icon: FolderKanban, Component: ProjectsSection },
  { id: 'experience', label: 'Experience', icon: History, Component: ExperienceSection },
  { id: 'profile', label: 'Profile', icon: UserRound, Component: ProfileSection },
  { id: 'resume', label: 'Resume', icon: FileText, Component: ResumeSection },
];

function Frame({ children, narrow }) {
  return (
    <div className="fixed inset-0 overflow-y-auto bg-void text-ink scrollbar-thin">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgb(59_130_246/0.12),transparent_60%)]" aria-hidden="true" />
      <div className={cn('relative mx-auto px-4 py-8 sm:px-6', narrow ? 'max-w-md' : 'max-w-6xl')}>{children}</div>
    </div>
  );
}

function Brand() {
  return (
    <a href="/" className="inline-flex items-center gap-2.5" title="Back to the site">
      <DevOSLogo size={26} />
      <span className="font-mono text-xs tracking-[0.2em] text-muted uppercase">Dev OS · Admin</span>
    </a>
  );
}

function Centered({ children }) {
  return (
    <Frame narrow>
      <div className="mt-[10vh]">
        <Brand />
        <div className="mt-6 rounded-2xl border border-line bg-surface/70 p-6 shadow-window">{children}</div>
      </div>
    </Frame>
  );
}

function NotConfigured() {
  return (
    <Frame>
      <Brand />
      <div className="mt-8 max-w-2xl rounded-2xl border border-line bg-surface/70 p-6">
        <h1 className="text-xl font-semibold">Connect a Skapi project</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The admin panel stores blog posts, project and experience edits, your profile and your resume in{' '}
          <a href="https://www.skapi.com/" target="_blank" rel="noopener noreferrer" className="text-electric underline underline-offset-2">
            Skapi
          </a>
          . Until a project is connected, the site keeps running from the files in <code className="font-mono text-cyan">src/data/</code>.
        </p>
        <ol className="mt-5 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-ink/85 marker:text-electric">
          <li>Create a project in the Skapi dashboard and copy its <strong>Project ID</strong> (Settings → Information).</li>
          <li>
            In the project settings (Advanced) switch <strong>Freeze Database</strong> on (only admins can write), turn <strong>Allow Signup</strong> and{' '}
            <strong>Anonymous Login</strong> off, and turn <strong>Prevent Anonymous</strong> on.
          </li>
          <li>
            Under Users, create your own account and set its access group to <strong>99 (admin)</strong>.
          </li>
          <li>
            Add <code className="font-mono text-cyan">NEXT_PUBLIC_SKAPI_PROJECT_ID=&lt;your project id&gt;</code> to <code className="font-mono text-cyan">.env.local</code>{' '}
            (and to your host&apos;s environment variables), then restart or redeploy.
          </li>
        </ol>
        <p className="mt-5 text-xs leading-relaxed text-muted">
          To try the panel first, set <code className="font-mono text-cyan">NEXT_PUBLIC_SKAPI_PROJECT_ID=local</code> in development. Content is then kept in
          this browser only. The full guide is in the README under “Admin panel”.
        </p>
      </div>
    </Frame>
  );
}

function SignIn({ cms, onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // skapi-js treats a value that is not an e-mail address as a username.
      await cms.login({ email: email.trim(), password });
      onSignedIn(await cms.getProfile());
    } catch (err) {
      const code = err?.code || err?.name;
      const missing = code === 'NOT_EXISTS' || code === 'UserNotFoundException' || /not exist/i.test(err?.message || '');
      setError(
        missing && !LOCAL_PREVIEW
          ? 'No account in this Skapi project signs in with that. If the account was created with a username, sign in with the username: its e-mail only works once it is verified.'
          : cmsErrorMessage(err),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Centered>
      <h1 className="text-lg font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted">
        {LOCAL_PREVIEW ? 'Local preview: any email and a password of 6+ characters works. Nothing leaves this browser.' : 'Use your Skapi admin account.'}
      </p>
      <form onSubmit={submit} className="mt-5 space-y-3.5">
        <Text
          label={LOCAL_PREVIEW ? 'Email' : 'Email or username'}
          type="text"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="username"
          required
          value={email}
          onChange={setEmail}
        />
        <div>
          <label htmlFor="admin-password" className="mb-1.5 block text-xs font-medium text-ink/85">
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>
        {error ? (
          <p role="alert" className="text-xs text-rose-300">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-white transition-colors hover:bg-[#4b8ff8] disabled:opacity-50"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : null} Sign in
        </button>
      </form>
      {!LOCAL_PREVIEW ? (
        <p className="mt-4 text-[11.5px] leading-relaxed text-muted">Forgot the password? Reset it from the Users page of your Skapi dashboard.</p>
      ) : null}
    </Centered>
  );
}

function NotAdmin({ user, onSignOut }) {
  return (
    <Centered>
      <ShieldAlert size={22} className="text-amber-300" />
      <h1 className="mt-3 text-lg font-semibold">This account is not an admin</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        You are signed in as <span className="text-ink">{user.email || user.user_id}</span> (access group {String(user.access_group ?? 1)}). Only accounts in
        access group 90 or above can edit content. In the Skapi dashboard, open Users, select this account and set its access group to 99, then sign in again.
      </p>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-ink hover:bg-white/[0.06]"
      >
        <LogOut size={14} /> Sign out
      </button>
    </Centered>
  );
}

const initialSection = () => {
  if (typeof window === 'undefined') return 'overview';
  const hash = window.location.hash.replace('#', '');
  return SECTIONS.some((s) => s.id === hash) ? hash : 'overview';
};

function Shell({ cms, user, onSignOut }) {
  const [section, setSection] = useState(initialSection);
  const dirty = useRef(false);
  const setDirty = useCallback((value) => {
    dirty.current = value;
  }, []);

  const go = (id) => {
    if (id === section) return;
    if (dirty.current && !window.confirm('You have unsaved changes. Leave this section and discard them?')) return;
    dirty.current = false;
    setSection(id);
    window.history.replaceState(null, '', `#${id}`);
  };

  const signOut = () => {
    if (dirty.current && !window.confirm('You have unsaved changes. Sign out anyway?')) return;
    onSignOut();
  };

  const Active = SECTIONS.find((s) => s.id === section).Component;

  return (
    <Frame>
      <header className="flex flex-wrap items-center gap-3">
        <Brand />
        {LOCAL_PREVIEW ? <Badge tone="amber">Local preview · this browser only</Badge> : null}
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden max-w-[220px] truncate text-xs text-muted sm:inline">{user.email || user.user_id}</span>
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-ink hover:bg-white/[0.06]"
          >
            <ExternalLink size={13} /> View site
          </a>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-ink hover:bg-white/[0.06]"
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Admin sections" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:sticky lg:top-6 lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => go(id)}
              aria-current={section === id ? 'page' : undefined}
              className={cn(
                'flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                section === id ? 'bg-primary/20 text-ink' : 'text-muted hover:bg-white/[0.05] hover:text-ink',
              )}
            >
              <Icon size={15} className={section === id ? 'text-electric' : ''} /> {label}
            </button>
          ))}
        </nav>
        <main className="min-w-0 pb-16">
          <Active key={section} cms={cms} user={user} setDirty={setDirty} go={go} />
        </main>
      </div>
    </Frame>
  );
}

export default function AdminApp() {
  const [phase, setPhase] = useState(cmsEnabled ? 'connecting' : 'unconfigured');
  const [cms, setCms] = useState(null);
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!cmsEnabled) return undefined;
    let alive = true;
    (async () => {
      try {
        const client = await getCms();
        const profile = await client.getProfile();
        if (!alive) return;
        setCms(client);
        setUser(profile);
        setPhase(profile ? 'ready' : 'signedOut');
      } catch (err) {
        if (!alive) return;
        setError(cmsErrorMessage(err));
        setPhase('failed');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const signOut = async () => {
    try {
      await cms.logout();
    } finally {
      setUser(null);
      setPhase('signedOut');
    }
  };

  if (phase === 'unconfigured') return <NotConfigured />;
  if (phase === 'connecting')
    return (
      <Centered>
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={15} className="animate-spin" /> Connecting to {LOCAL_PREVIEW ? 'the local preview' : 'Skapi'}…
        </p>
      </Centered>
    );
  if (phase === 'failed')
    return (
      <Centered>
        <h1 className="text-lg font-semibold">Could not connect</h1>
        <p className="mt-2 text-sm text-rose-300">{error}</p>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Check that <code className="font-mono text-cyan">NEXT_PUBLIC_SKAPI_PROJECT_ID</code> ({CMS.projectId.slice(0, 6)}…) is correct and that this site&apos;s domain is allowed in the
          project&apos;s CORS settings.
        </p>
      </Centered>
    );
  if (phase === 'signedOut' || !user)
    return (
      <SignIn
        cms={cms}
        onSignedIn={(profile) => {
          setUser(profile);
          setPhase('ready');
        }}
      />
    );
  if (!isAdmin(user)) return <NotAdmin user={user} onSignOut={signOut} />;
  return <Shell cms={cms} user={user} onSignOut={signOut} />;
}
