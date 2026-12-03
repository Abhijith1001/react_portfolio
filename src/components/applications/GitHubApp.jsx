'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, CloudDownload, FolderGit2, GitFork, LoaderCircle, RefreshCw, Star } from 'lucide-react';
import { useProfile, useProjects } from '@/store/useContentStore';
import { launchApp } from '@/hooks/useWindowManager';
import { safeStorage } from '@/lib/utils';
import { GitHubMark } from '../shared/BrandIcons';
import Button from '../shared/Button';
import { AppScroll, Eyebrow, Notice } from './ui';

const CACHE_KEY = 'devos.github.repos';
const LANG_COLORS = { JavaScript: '#E9C84A', TypeScript: '#3178C6', HTML: '#E8734A', CSS: '#5B8DEF', Python: '#3776AB', Java: '#B07219', PHP: '#777BB4', Dart: '#00B4AB', Kotlin: '#A97BFF' };

function RepoCard({ repo }) {
  return (
    <a
      href={repo.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col rounded-xl border border-line bg-surface/50 p-3.5 transition-colors hover:border-electric/40"
    >
      <span className="flex items-center gap-2">
        <FolderGit2 size={15} className="shrink-0 text-electric" />
        <span className="truncate text-sm font-medium text-ink">{repo.name}</span>
        <ArrowUpRight size={14} className="ml-auto shrink-0 text-muted transition-colors group-hover:text-electric" />
      </span>
      <span className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{repo.description || 'No description provided.'}</span>
      <span className="mt-auto flex items-center gap-3 pt-3 font-mono text-[10.5px] text-muted">
        {repo.language ? (
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: LANG_COLORS[repo.language] || '#94a3b8' }} />
            {repo.language}
          </span>
        ) : null}
        {typeof repo.stars === 'number' ? (
          <span className="flex items-center gap-1">
            <Star size={11} /> {repo.stars}
          </span>
        ) : null}
        {typeof repo.forks === 'number' && repo.forks > 0 ? (
          <span className="flex items-center gap-1">
            <GitFork size={11} /> {repo.forks}
          </span>
        ) : null}
        {repo.updated ? <span className="ml-auto">updated {new Date(repo.updated).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span> : null}
      </span>
    </a>
  );
}

function readCache() {
  try {
    const raw = safeStorage('session')?.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function GitHubApp() {
  const profile = useProfile();
  const projects = useProjects();
  const gh = profile.github;
  const featured = projects.filter((p) => p.links.github);
  const [live, setLive] = useState(readCache);
  const [state, setState] = useState('idle'); // idle | loading | error
  const [error, setError] = useState(null);

  // Visitor-initiated only: nothing is requested from GitHub until the button is pressed.
  const load = async () => {
    if (!gh?.username) return;
    setState('loading');
    setError(null);
    try {
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(gh.username)}/repos?sort=updated&per_page=12&type=owner`, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (res.status === 403 || res.status === 429) throw new Error('GitHub’s public API rate limit was reached. Please try again later.');
      if (!res.ok) throw new Error(`GitHub responded with ${res.status}.`);
      const data = await res.json();
      const repos = data
        .filter((r) => !r.fork)
        .map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          url: r.html_url,
          language: r.language,
          stars: r.stargazers_count,
          forks: r.forks_count,
          updated: r.pushed_at || r.updated_at,
        }));
      const payload = { at: Date.now(), repos };
      setLive(payload);
      try {
        safeStorage('session')?.setItem(CACHE_KEY, JSON.stringify(payload));
      } catch {
        /* storage unavailable */
      }
      setState('idle');
    } catch (err) {
      setError(err?.message === 'Failed to fetch' ? 'Could not reach GitHub. Check your connection.' : err?.message || 'Could not load repositories.');
      setState('error');
    }
  };

  if (!gh?.url) {
    return (
      <div className="grid h-full place-items-center p-6">
        <Notice tone="muted">No GitHub profile is configured. Add it in the admin panel or in src/data/profile.js.</Notice>
      </div>
    );
  }

  return (
    <AppScroll>
      <div className="mx-auto max-w-3xl px-5 py-6 @2xl:px-8">
        <motion.header className="flex flex-wrap items-center gap-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-gradient-to-br from-[#3a4558] to-[#0b1220]">
            <GitHubMark size={28} className="text-ink" />
          </span>
          <div className="min-w-0 flex-1">
            <Eyebrow>GitHub</Eyebrow>
            <h2 className="mt-0.5 text-xl font-semibold text-ink">@{gh.username}</h2>
            <p className="text-xs text-muted">Public repositories and open-source work</p>
          </div>
          <Button variant="primary" size="sm" href={gh.url}>
            Open profile <ArrowUpRight size={14} />
          </Button>
        </motion.header>

        <section className="mt-8">
          <h3 className="mb-3 font-mono text-[11px] tracking-[0.18em] text-muted uppercase">Featured repositories</h3>
          <div className="grid gap-3 @xl:grid-cols-2">
            {featured.map((p) => (
              <div key={p.slug} className="flex flex-col rounded-xl border border-line bg-surface/50 p-3.5">
                <span className="flex items-center gap-2">
                  <FolderGit2 size={15} className="text-electric" />
                  <span className="truncate text-sm font-medium text-ink">{p.links.github.split('/').pop()}</span>
                </span>
                <span className="mt-0.5 text-[11px] text-muted">{p.title}</span>
                <span className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink/75">{p.summary}</span>
                <span className="mt-2 flex flex-wrap gap-1">
                  {p.tech.slice(0, 4).map((t) => (
                    <span key={t} className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-px font-mono text-[10px] text-ink/75">
                      {t}
                    </span>
                  ))}
                </span>
                <span className="mt-3 flex gap-2">
                  <Button size="sm" href={p.links.github}>
                    Repository <ArrowUpRight size={13} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => launchApp('projects', { slug: p.slug })}>
                    Case study
                  </Button>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h3 className="font-mono text-[11px] tracking-[0.18em] text-muted uppercase">Latest public repositories</h3>
            {live ? (
              <span className="font-mono text-[10.5px] text-muted/70">fetched {new Date(live.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            ) : null}
            {live ? (
              <button type="button" onClick={load} disabled={state === 'loading'} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted hover:bg-white/[0.06] hover:text-ink disabled:opacity-50">
                <RefreshCw size={13} className={state === 'loading' ? 'animate-spin' : ''} /> Refresh
              </button>
            ) : null}
          </div>

          {live?.repos?.length ? (
            <div className="grid gap-3 @xl:grid-cols-2">
              {live.repos.map((r) => (
                <RepoCard key={r.id} repo={r} />
              ))}
            </div>
          ) : live ? (
            <Notice tone="muted">No public repositories were returned.</Notice>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong p-5 text-center">
              <p className="text-sm text-ink/85">Load the latest public repositories straight from GitHub.</p>
              <p className="mt-1 text-xs text-muted">This sends one request from your browser to api.github.com.</p>
              <Button className="mt-4" size="sm" onClick={load} disabled={state === 'loading'}>
                {state === 'loading' ? <LoaderCircle size={14} className="animate-spin" /> : <CloudDownload size={14} />}
                {state === 'loading' ? 'Loading…' : 'Load live repositories'}
              </Button>
            </div>
          )}
          {state === 'error' ? (
            <Notice tone="warn" className="mt-3">
              {error}
            </Notice>
          ) : null}
        </section>
      </div>
    </AppScroll>
  );
}
