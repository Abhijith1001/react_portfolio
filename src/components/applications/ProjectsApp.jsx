'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, LayoutGrid, List, Search, X } from 'lucide-react';
import { findProject, useProjectGroups, useProjects } from '@/store/useContentStore';
import { useAppWindow } from '@/context/DesktopContext';
import { useSystemStore } from '@/store/useSystemStore';
import { cn, hostname } from '@/lib/utils';
import { sound } from '@/lib/sound';
import ProjectMockup from './projects/ProjectMockup';
import ProjectDetails from './projects/ProjectDetails';

function matches(p, q) {
  if (!q) return true;
  const hay = [p.title, p.subtitle, p.category, p.summary, p.group, ...p.tech, ...p.features.map((f) => f.title)].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

function TechPreview({ tech, max = 3 }) {
  if (!tech.length) return <span className="font-mono text-[10.5px] text-muted">Stack to be confirmed</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {tech.slice(0, max).map((t) => (
        <span key={t} className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-px font-mono text-[10px] text-ink/75">
          {t}
        </span>
      ))}
      {tech.length > max ? <span className="px-1 font-mono text-[10px] text-muted">+{tech.length - max}</span> : null}
    </span>
  );
}

function ProjectCard({ project: p, view, onOpen, index, reduced }) {
  const common = {
    initial: { opacity: 0, y: reduced ? 0 : 12 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: reduced ? 0 : index * 0.04, duration: 0.4 },
  };
  if (view === 'list') {
    return (
      <motion.li {...common}>
        <button
          type="button"
          onClick={() => onOpen(p.slug)}
          className="group flex w-full items-center gap-4 rounded-xl border border-line bg-surface/40 p-3 text-left transition-colors hover:border-electric/40 hover:bg-surface/80"
        >
          <span className="w-28 shrink-0 @xl:w-36">
            <ProjectMockup type={p.mockup} accent={p.accent} fontSize={5} label={false} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-ink">{p.title}</span>
              {p.links.live ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" title="Public link available" /> : null}
            </span>
            <span className="block truncate text-xs text-muted">{p.category}</span>
            <span className="mt-1.5 hidden @2xl:block">
              <TechPreview tech={p.tech} max={5} />
            </span>
          </span>
          <ArrowUpRight size={16} className="shrink-0 text-muted transition-colors group-hover:text-electric" />
        </button>
      </motion.li>
    );
  }
  return (
    <motion.li {...common}>
      <button
        type="button"
        onClick={() => onOpen(p.slug)}
        className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface/40 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-electric/40 hover:bg-surface/80 hover:shadow-[0_20px_40px_-24px_rgb(59_130_246/0.6)]"
      >
        <span className="relative block border-b border-line bg-gradient-to-b from-white/[0.03] to-transparent p-3">
          <ProjectMockup type={p.mockup} accent={p.accent} fontSize={7.5} label={false} />
          <span className="absolute top-5 left-5 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[9.5px] text-white/80 backdrop-blur-sm">
            0{p.order}
          </span>
        </span>
        <span className="flex flex-1 flex-col p-4">
          <span className="flex items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold text-ink">{p.title}</span>
              <span className="block truncate text-xs text-electric/90">{p.category}</span>
            </span>
            {p.stage ? <span className="shrink-0 rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">{p.stage}</span> : null}
          </span>
          <span className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{p.summary}</span>
          <span className="mt-auto flex items-end justify-between gap-2 pt-3">
            <TechPreview tech={p.tech} />
            {p.links.live ? (
              <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-emerald-300/90">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {hostname(p.links.live).split('/')[0]}
              </span>
            ) : null}
          </span>
        </span>
      </button>
    </motion.li>
  );
}

export default function ProjectsApp() {
  const { payload } = useAppWindow();
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const projects = useProjects();
  const projectGroups = useProjectGroups();
  const getProject = (slug) => findProject(projects, slug);
  // A slug that is not found yet stays selected: it may belong to a project that is still loading.
  const [selected, setSelected] = useState(() => payload?.slug || null);
  const [group, setGroup] = useState('All');
  const [query, setQuery] = useState('');
  const [view, setView] = useState('grid');
  const listScroll = useRef(0);
  const listRef = useRef(null);

  // Opening the app again with a project (from the terminal, dock widget…) jumps to it.
  useEffect(() => {
    if (payload?.slug) setSelected(payload.slug);
  }, [payload]);

  const filtered = useMemo(
    () => projects.filter((p) => (group === 'All' || p.group === group) && matches(p, query)),
    [projects, group, query],
  );

  const open = (slug) => {
    if (listRef.current) listScroll.current = listRef.current.scrollTop;
    sound?.play('click');
    setSelected(slug);
  };
  const back = () => setSelected(null);

  useEffect(() => {
    if (!selected && listRef.current) listRef.current.scrollTop = listScroll.current;
  }, [selected]);

  const project = selected ? getProject(selected) : null;

  return (
    <div className="@container relative h-full overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {project ? (
          <motion.div
            key="details"
            className="absolute inset-0"
            initial={{ opacity: 0, x: reduced ? 0 : 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reduced ? 0 : 24 }}
            transition={{ duration: 0.25 }}
          >
            <ProjectDetails project={project} onBack={back} onOpenProject={setSelected} />
          </motion.div>
        ) : (
          <motion.div
            key="list"
            ref={listRef}
            className="absolute inset-0 overflow-y-auto overscroll-contain scrollbar-thin"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="sticky top-0 z-10 border-b border-line bg-navy/95 px-4 py-3 backdrop-blur @2xl:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <div className="mr-auto">
                  <h2 className="text-base font-semibold text-ink">Projects</h2>
                  <p className="text-[11px] text-muted">
                    {filtered.length} of {projects.length} case studies
                  </p>
                </div>
                <label className="relative flex min-w-0 flex-1 items-center @xl:max-w-64">
                  <Search size={14} className="pointer-events-none absolute left-2.5 text-muted" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search projects, tech, features…"
                    aria-label="Search projects"
                    className="h-8 w-full rounded-lg border border-line bg-white/[0.04] pr-7 pl-8 text-xs text-ink placeholder:text-muted/70 focus:border-electric/50 focus:outline-none"
                  />
                  {query ? (
                    <button type="button" onClick={() => setQuery('')} className="absolute right-1.5 grid h-5 w-5 place-items-center rounded text-muted hover:text-ink" aria-label="Clear search">
                      <X size={12} />
                    </button>
                  ) : null}
                </label>
                <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label="Layout">
                  {[
                    ['grid', LayoutGrid, 'Grid view'],
                    ['list', List, 'List view'],
                  ].map(([id, I, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setView(id)}
                      aria-label={label}
                      aria-pressed={view === id}
                      className={cn('grid h-7 w-7 place-items-center rounded-md transition-colors', view === id ? 'bg-white/10 text-ink' : 'text-muted hover:text-ink')}
                    >
                      <I size={14} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto" role="group" aria-label="Filter by type">
                {projectGroups.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGroup(g)}
                    aria-pressed={group === g}
                    className={cn(
                      'shrink-0 rounded-full border px-3 py-1 text-[11.5px] transition-colors',
                      group === g ? 'border-electric/50 bg-primary/20 text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink',
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-4 py-4 @2xl:px-6">
              {filtered.length ? (
                <ul className={view === 'grid' ? 'grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3' : 'space-y-2'}>
                  {filtered.map((p, i) => (
                    <ProjectCard key={p.slug} project={p} view={view} onOpen={open} index={i} reduced={reduced} />
                  ))}
                </ul>
              ) : (
                <div className="grid place-items-center py-16 text-center">
                  <p className="font-mono text-xs text-muted">No projects match “{query}”.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setGroup('All');
                    }}
                    className="mt-3 text-xs text-electric hover:text-ink"
                  >
                    Clear filters
                  </button>
                </div>
              )}
              <p className="mt-6 text-center font-mono text-[10.5px] text-muted/80">
                Thumbnails are illustrative mockups, not product screenshots.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
