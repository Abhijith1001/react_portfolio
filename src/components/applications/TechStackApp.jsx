'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Briefcase, Search, X } from 'lucide-react';
import { allSkills, getSkillUsage, skillCategories } from '@/data/skills';
import { formatMonth } from '@/data/experience';
import { useAppWindow } from '@/context/DesktopContext';
import { useSystemStore } from '@/store/useSystemStore';
import { launchApp } from '@/hooks/useWindowManager';
import { cn } from '@/lib/utils';
import Icon from '../shared/Icon';
import { Eyebrow, Notice, TechMonogram } from './ui';

function SkillDetail({ skill, onClose }) {
  const usage = useMemo(() => getSkillUsage(skill), [skill]);
  const used = usage.projects.length + usage.roles.length > 0;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-3 border-b border-line p-4">
        <TechMonogram mono={skill.mono} color={skill.color} size={46} />
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-ink">{skill.name}</h3>
          <p className="text-xs text-muted">{skill.categoryLabel}</p>
        </div>
        <button type="button" onClick={onClose} className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-white/[0.06] hover:text-ink" aria-label="Close details">
          <X size={15} />
        </button>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 scrollbar-thin">
        <p className="text-[13px] leading-relaxed text-ink/85">{skill.description}</p>

        {usage.projects.length ? (
          <div>
            <Eyebrow>Used in projects</Eyebrow>
            <ul className="mt-2 space-y-1.5">
              {usage.projects.map((p) => (
                <li key={p.slug}>
                  <button
                    type="button"
                    onClick={() => launchApp('projects', { slug: p.slug })}
                    className="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2 text-left transition-colors hover:border-electric/40"
                  >
                    <span className="h-8 w-1 rounded-full" style={{ background: p.accent }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{p.title}</span>
                      <span className="block truncate text-[11px] text-muted">{p.category}</span>
                    </span>
                    <ArrowUpRight size={15} className="text-muted group-hover:text-electric" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {usage.roles.length ? (
          <div>
            <Eyebrow>Used at work</Eyebrow>
            <ul className="mt-2 space-y-1.5">
              {usage.roles.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => launchApp('experience', { id: r.id })}
                    className="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface/50 px-3 py-2 text-left transition-colors hover:border-electric/40"
                  >
                    <Briefcase size={15} className="text-electric" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{r.company}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {[r.role, r.start && `${formatMonth(r.start)} – ${formatMonth(r.end) || 'Present'}`].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <ArrowUpRight size={15} className="text-muted group-hover:text-electric" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {!used ? (
          <Notice tone="muted">
            {skill.category === 'tools'
              ? 'An everyday tool in my workflow rather than a feature of one specific project.'
              : 'Not linked to one of the featured case studies yet.'}
          </Notice>
        ) : null}
      </div>
    </div>
  );
}

export default function TechStackApp() {
  const { payload, isMobile } = useAppWindow();
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(() => (payload?.skill && allSkills.some((s) => s.id === payload.skill) ? payload.skill : null));

  useEffect(() => {
    if (payload?.skill && allSkills.some((s) => s.id === payload.skill)) {
      setSelectedId(payload.skill);
      setCategory('all');
      setQuery('');
    }
  }, [payload]);

  const usageCount = useMemo(() => Object.fromEntries(allSkills.map((s) => [s.id, getSkillUsage(s).projects.length])), []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skillCategories
      .filter((c) => category === 'all' || c.id === category)
      .map((c) => ({
        ...c,
        items: c.items.filter((s) => !q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)),
      }))
      .filter((c) => c.items.length);
  }, [category, query]);

  const selected = selectedId ? allSkills.find((s) => s.id === selectedId) : null;

  return (
    <div className="@container relative flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-line bg-navy/90 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="mr-auto">
              <h2 className="text-base font-semibold text-ink">Tech Stack</h2>
              <p className="text-[11px] text-muted">
                {allSkills.length} technologies · select one to see where it was used
              </p>
            </div>
            <label className="relative flex min-w-0 flex-1 items-center @xl:max-w-56">
              <Search size={14} className="pointer-events-none absolute left-2.5 text-muted" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter technologies…"
                aria-label="Filter technologies"
                className="h-8 w-full rounded-lg border border-line bg-white/[0.04] pr-2 pl-8 text-xs text-ink placeholder:text-muted/70 focus:border-electric/50 focus:outline-none"
              />
            </label>
          </div>
          <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Categories">
            {[{ id: 'all', label: 'All', icon: 'Layers' }, ...skillCategories].map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={category === c.id}
                onClick={() => setCategory(c.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] transition-colors',
                  category === c.id ? 'border-electric/50 bg-primary/20 text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink',
                )}
              >
                <Icon name={c.icon} size={12} /> {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 scrollbar-thin">
          {visible.length ? (
            visible.map((c) => (
              <section key={c.id} className="mb-6 last:mb-0" aria-labelledby={`cat-${c.id}`}>
                <h3 id={`cat-${c.id}`} className="mb-2.5 flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-muted uppercase">
                  <Icon name={c.icon} size={13} className="text-electric" /> {c.label}
                  <span className="h-px flex-1 bg-line" />
                </h3>
                <ul className="grid grid-cols-2 gap-2 @xl:grid-cols-3 @3xl:grid-cols-4">
                  {c.items.map((s, i) => (
                    <motion.li
                      key={s.id}
                      initial={{ opacity: 0, scale: reduced ? 1 : 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: reduced ? 0 : i * 0.025 }}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}
                        aria-pressed={s.id === selectedId}
                        className={cn(
                          'group flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-all',
                          s.id === selectedId ? 'border-electric/60 bg-primary/15' : 'border-line bg-surface/40 hover:border-line-strong hover:bg-surface/80',
                        )}
                      >
                        <TechMonogram mono={s.mono} color={s.color} size={36} className="transition-transform group-hover:scale-105" />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-ink">{s.name}</span>
                          <span className="block font-mono text-[10px] text-muted">
                            {usageCount[s.id] ? `${usageCount[s.id]} project${usageCount[s.id] > 1 ? 's' : ''}` : c.id === 'tools' ? 'workflow' : '—'}
                          </span>
                        </span>
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <p className="py-16 text-center font-mono text-xs text-muted">No technologies match “{query}”.</p>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selected ? (
          <motion.aside
            key="detail"
            className={cn(
              'z-20 border-line bg-navy',
              isMobile ? 'absolute inset-x-0 bottom-0 h-[72%] rounded-t-2xl border-t shadow-window' : 'absolute inset-y-0 right-0 w-[min(320px,100%)] border-l shadow-window @4xl:relative @4xl:shadow-none',
            )}
            initial={isMobile ? { y: '100%' } : { x: 30, opacity: 0 }}
            animate={isMobile ? { y: 0 } : { x: 0, opacity: 1 }}
            exit={isMobile ? { y: '100%' } : { x: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            aria-label={`${selected.name} details`}
          >
            <SkillDetail skill={selected} onClose={() => setSelectedId(null)} />
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
