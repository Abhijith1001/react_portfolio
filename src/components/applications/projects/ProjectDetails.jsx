'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, CircleDashed, Code2, ExternalLink, Image as ImageIcon, Network } from 'lucide-react';
import { useProjects } from '@/store/useContentStore';
import { allSkills } from '@/data/skills';
import { launchApp } from '@/hooks/useWindowManager';
import { useSystemStore } from '@/store/useSystemStore';
import { cn, hostname } from '@/lib/utils';
import Button from '../../shared/Button';
import { Chip, Eyebrow, KeyValue, Notice } from '../ui';
import ProjectMockup from './ProjectMockup';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

export const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'problem', label: 'Problem' },
  { id: 'solution', label: 'Solution' },
  { id: 'role', label: 'My role' },
  { id: 'features', label: 'Features' },
  { id: 'stack', label: 'Tech stack' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'challenges', label: 'Challenges' },
  { id: 'visuals', label: 'Visuals' },
  { id: 'links', label: 'Links' },
];

/** Map a project technology name to a Tech Stack entry (if there is one). */
function skillForTech(name) {
  return allSkills.find((s) => s.name === name) || allSkills.find((s) => s.match?.includes(name)) || null;
}

/** Which sections have content (projects added from the admin panel may fill only some fields). */
function sectionVisibility(p) {
  return {
    overview: Boolean(p.overview),
    problem: Boolean(p.problem),
    solution: Boolean(p.solution),
    role: p.contributions.length > 0,
    features: p.features.length > 0,
    stack: p.tech.length > 0 || Boolean(p.techNote),
    architecture: Boolean(p.architecture?.summary) || p.architecture?.layers?.length > 0 || Boolean(p.architecture?.note),
    challenges: p.challenges.length > 0,
    visuals: true,
    links: true,
  };
}

function Section({ id, index, title, children }) {
  return (
    <section id={`cs-${id}`} data-section={id} className="scroll-mt-16 border-t border-line py-8 first:border-t-0 first:pt-2">
      <div data-reveal className="mb-4 flex items-baseline gap-3">
        <span className="font-mono text-[11px] text-cyan/80">{String(index + 1).padStart(2, '0')}</span>
        <h3 className="text-lg font-semibold tracking-tight text-ink">{title}</h3>
      </div>
      {children}
    </section>
  );
}

export default function ProjectDetails({ project, onBack, onOpenProject }) {
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const developerMode = useSystemStore((s) => s.developerMode);
  const projects = useProjects();
  const scrollerRef = useRef(null);
  const contentRef = useRef(null);
  const progressRef = useRef(null);
  const [active, setActive] = useState('overview');

  const index = projects.findIndex((p) => p.slug === project.slug);
  const prev = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];
  const p = project;
  const show = useMemo(() => sectionVisibility(p), [p]);
  const shown = useMemo(() => SECTIONS.filter((s) => show[s.id]), [show]);
  const sectionKey = shown.map((s) => s.id).join(',');
  const num = (id) => shown.findIndex((s) => s.id === id);

  // Reset to the top when switching between case studies.
  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
    setActive(shown[0]?.id || 'visuals');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.slug]);

  // GSAP ScrollTrigger: reading progress, active section and section reveals.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return undefined;

    const last = SECTIONS[SECTIONS.length - 1].id;
    const atBottom = () => scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        progressRef.current,
        { scaleX: 0 },
        { scaleX: 1, ease: 'none', scrollTrigger: { scroller, trigger: content, start: 'top top', end: 'bottom bottom', scrub: 0.2 } },
      );

      content.querySelectorAll('[data-section]').forEach((section) => {
        ScrollTrigger.create({
          scroller,
          trigger: section,
          start: 'top 45%',
          end: 'bottom 45%',
          onToggle: (self) => self.isActive && setActive(atBottom() ? last : section.dataset.section),
        });
        if (!reduced) {
          gsap.from(section.querySelectorAll('[data-reveal]'), {
            opacity: 0,
            y: 16,
            duration: 0.55,
            stagger: 0.06,
            ease: 'power2.out',
            // 'play' on every toggle: a section skipped by a jump (onLeave) is revealed too.
            scrollTrigger: { scroller, trigger: section, start: 'top 96%', toggleActions: 'play play play play' },
          });
        }
      });
    }, content);

    // The last section is short and may never reach the 45% line: mark it active at the bottom.
    const onScroll = () => {
      if (atBottom()) setActive(last);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });

    // Refreshing ScrollTrigger re-measures every trigger, so do it once the
    // window has stopped resizing rather than on every resize frame.
    let refreshTimer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 160);
    });
    ro.observe(scroller);
    return () => {
      clearTimeout(refreshTimer);
      scroller.removeEventListener('scroll', onScroll);
      ro.disconnect();
      ctx.revert();
    };
  }, [p.slug, reduced, sectionKey]);

  const jump = (id) => {
    const el = scrollerRef.current?.querySelector(`#cs-${id}`);
    if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const hasStack = p.tech.length > 0;

  return (
    <div className="flex h-full flex-col">
      {/* Sticky header with section navigation and reading progress */}
      <div className="relative z-10 shrink-0 border-b border-line bg-navy/[0.97]">
        <div className="flex items-center gap-2 px-3 py-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
          >
            <ArrowLeft size={15} /> All projects
          </button>
          <span className="truncate text-sm font-medium text-ink">{p.title}</span>
          <span className="ml-auto hidden font-mono text-[10.5px] text-muted @lg:inline">
            {index + 1} / {projects.length}
          </span>
        </div>
        <nav aria-label="Case study sections" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2">
          {shown.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => jump(s.id)}
              aria-current={active === s.id ? 'true' : undefined}
              className={cn(
                'shrink-0 rounded-md px-2 py-1 font-mono text-[10.5px] transition-colors',
                active === s.id ? 'bg-primary/20 text-ink' : 'text-muted hover:bg-white/[0.05] hover:text-ink',
              )}
            >
              <span className="text-cyan/70">{String(i + 1).padStart(2, '0')}</span> {s.label}
            </button>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 h-px bg-white/5">
          <div ref={progressRef} className="h-full origin-left bg-gradient-to-r from-primary to-cyan" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>

      <div ref={scrollerRef} className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-thin">
        <article ref={contentRef} className="mx-auto max-w-4xl px-5 pb-10 @2xl:px-8">
          {/* Hero */}
          <header className="grid gap-6 py-6 @3xl:grid-cols-[1fr_1.05fr] @3xl:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md px-2 py-0.5 font-mono text-[10.5px] text-ink" style={{ background: `${p.accent}33` }}>
                  {p.category}
                </span>
                {p.stage ? <span className="rounded-md border border-line px-2 py-0.5 font-mono text-[10.5px] text-muted">{p.stage}</span> : null}
              </div>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-ink">{p.title}</h2>
              <p className="mt-1 text-sm text-electric">{p.subtitle}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">{p.summary}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {p.links.live ? (
                  <Button variant="primary" size="sm" href={p.links.live}>
                    <ExternalLink size={14} /> Visit {hostname(p.links.live)}
                  </Button>
                ) : null}
                {p.links.github ? (
                  <Button size="sm" href={p.links.github}>
                    <Code2 size={14} /> Source code
                  </Button>
                ) : null}
                {p.architecture?.lab ? (
                  <Button size="sm" variant="outline" onClick={() => launchApp('architecture')}>
                    <Network size={14} /> Architecture Lab
                  </Button>
                ) : null}
              </div>
            </div>
            <div>
              {p.screenshots.length ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.screenshots[0].src} alt={p.screenshots[0].alt} className="w-full rounded-xl border border-line" />
              ) : (
                <ProjectMockup type={p.mockup} accent={p.accent} fontSize={14} />
              )}
            </div>
          </header>

          <dl className="mb-4 grid gap-x-8 rounded-2xl border border-line bg-surface/50 px-4 py-1 @2xl:grid-cols-2">
            <KeyValue label="Category">{p.category}</KeyValue>
            <KeyValue label="Stage">{p.stage || '—'}</KeyValue>
            <KeyValue label="Public link">{p.links.live ? hostname(p.links.live) : 'Not public'}</KeyValue>
            <KeyValue label="Source">{p.links.github ? 'Open source' : 'Private'}</KeyValue>
          </dl>

          <>
            {show.overview ? (
            <Section id="overview" index={num('overview')} title="Overview">
              <p data-reveal className="text-sm leading-relaxed text-ink/85">
                {p.overview}
              </p>
            </Section>
            ) : null}

            {show.problem ? (
            <Section id="problem" index={num('problem')} title="The problem">
              <p data-reveal className="text-sm leading-relaxed text-ink/85">
                {p.problem}
              </p>
            </Section>
            ) : null}

            {show.solution ? (
            <Section id="solution" index={num('solution')} title="The solution">
              <p data-reveal className="text-sm leading-relaxed text-ink/85">
                {p.solution}
              </p>
            </Section>
            ) : null}

            {show.role ? (
            <Section id="role" index={num('role')} title="My role and contributions">
              <ul className="space-y-2">
                {p.contributions.map((c) => (
                  <li key={c} data-reveal className="flex gap-2.5 text-sm leading-relaxed text-ink/85">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-electric" aria-hidden="true" /> {c}
                  </li>
                ))}
              </ul>
            </Section>
            ) : null}

            {show.features ? (
            <Section id="features" index={num('features')} title="Key features">
              <div className="grid gap-2.5 @xl:grid-cols-2">
                {p.features.map((f) => (
                  <div key={f.title} data-reveal className={cn('rounded-xl border p-3', f.planned ? 'border-dashed border-line-strong bg-transparent' : 'border-line bg-surface/50')}>
                    <div className="flex items-center gap-2">
                      {f.planned ? <CircleDashed size={14} className="text-muted" aria-hidden="true" /> : <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.accent }} />}
                      <h4 className="text-[13px] font-semibold text-ink">{f.title}</h4>
                      {f.planned ? <span className="ml-auto rounded border border-line px-1.5 font-mono text-[10px] text-muted">Planned</span> : null}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{f.detail}</p>
                  </div>
                ))}
              </div>
            </Section>
            ) : null}

            {show.stack ? (
            <Section id="stack" index={num('stack')} title="Technology stack">
              {hasStack ? (
                <div data-reveal className="flex flex-wrap gap-2">
                  {p.tech.map((t) => {
                    const skill = skillForTech(t);
                    return skill ? (
                      <Chip key={t} onClick={() => launchApp('techstack', { skill: skill.id })} title={`Open ${skill.name} in Tech Stack`}>
                        {t}
                      </Chip>
                    ) : (
                      <Chip key={t}>{t}</Chip>
                    );
                  })}
                </div>
              ) : null}
              {p.techNote ? (
                <div data-reveal className={hasStack ? 'mt-3' : ''}>
                  <Notice tone="muted">{p.techNote}</Notice>
                </div>
              ) : null}
            </Section>
            ) : null}

            {show.architecture ? (
            <Section id="architecture" index={num('architecture')} title="Architecture">
              <p data-reveal className="text-sm leading-relaxed text-ink/85">
                {p.architecture.summary}
              </p>
              <div className="mt-4 space-y-1.5">
                {p.architecture.layers.map((layer, i) => (
                  <div key={layer.name} data-reveal className="grid items-start gap-2 rounded-xl border border-line bg-surface/40 p-2.5 @xl:grid-cols-[150px_1fr]">
                    <span className="flex items-center gap-2 font-mono text-[11px] text-muted">
                      <span className="grid h-5 w-5 place-items-center rounded bg-white/5 text-[10px] text-cyan">{i + 1}</span>
                      {layer.name}
                    </span>
                    <span className="flex flex-wrap gap-1.5">
                      {layer.items.map((it) => (
                        <span key={it} className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11.5px] text-ink/85">
                          {it}
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
              {p.architecture.note ? (
                <div data-reveal className="mt-3">
                  <Notice>{p.architecture.note}</Notice>
                </div>
              ) : null}
              {p.architecture.lab ? (
                <div data-reveal className="mt-4">
                  <Button variant="outline" size="sm" onClick={() => launchApp('architecture')}>
                    <Network size={14} /> Explore the interactive model
                  </Button>
                </div>
              ) : null}
            </Section>
            ) : null}

            {show.challenges ? (
            <Section id="challenges" index={num('challenges')} title="Challenges and solutions">
              <div className="space-y-3">
                {p.challenges.map((c, i) => (
                  <div key={c.challenge} data-reveal className="overflow-hidden rounded-xl border border-line bg-surface/50">
                    <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
                      <span className="font-mono text-[10.5px] text-amber-300/90">ISSUE-{String(i + 1).padStart(2, '0')}</span>
                      <h4 className="text-[13px] font-semibold text-ink">{c.challenge}</h4>
                    </div>
                    <div className="grid gap-3 p-4 text-xs leading-relaxed @2xl:grid-cols-2">
                      <div>
                        <Eyebrow className="text-muted">Challenge</Eyebrow>
                        <p className="mt-1 text-ink/80">{c.detail}</p>
                      </div>
                      <div>
                        <Eyebrow className="text-emerald-300/90">Approach</Eyebrow>
                        <p className="mt-1 text-ink/80">{c.approach}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
            ) : null}

            <Section id="visuals" index={num('visuals')} title="Screenshots and visuals">
              {p.screenshots.length ? (
                <div className="grid gap-3 @2xl:grid-cols-2">
                  {p.screenshots.map((s) => (
                    <figure key={s.src} data-reveal>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.src} alt={s.alt} loading="lazy" className="w-full rounded-xl border border-line" />
                      {s.caption ? <figcaption className="mt-1.5 text-xs text-muted">{s.caption}</figcaption> : null}
                    </figure>
                  ))}
                </div>
              ) : (
                <div data-reveal className="space-y-3">
                  <div className="mx-auto max-w-xl">
                    <ProjectMockup type={p.mockup} accent={p.accent} fontSize={13} />
                  </div>
                  <Notice tone="muted" icon={ImageIcon}>
                    This is an illustrative mockup of the kind of interface {p.title} has. Real screenshots are not published here yet.
                  </Notice>
                </div>
              )}
            </Section>

            <Section id="links" index={num('links')} title="Links">
              {p.links.live || p.links.github ? (
                <div data-reveal className="grid gap-2 @xl:grid-cols-2">
                  {p.links.live ? (
                    <a
                      href={p.links.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between rounded-xl border border-line bg-surface/50 px-4 py-3 transition-colors hover:border-electric/40"
                    >
                      <span>
                        <span className="block text-[10.5px] tracking-wider text-muted uppercase">Live site</span>
                        <span className="text-sm text-ink">{hostname(p.links.live)}</span>
                      </span>
                      <ArrowUpRight size={17} className="text-electric transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  ) : null}
                  {p.links.github ? (
                    <a
                      href={p.links.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between rounded-xl border border-line bg-surface/50 px-4 py-3 transition-colors hover:border-electric/40"
                    >
                      <span>
                        <span className="block text-[10.5px] tracking-wider text-muted uppercase">Repository</span>
                        <span className="text-sm text-ink">{p.links.github.replace('https://github.com/', '')}</span>
                      </span>
                      <ArrowUpRight size={17} className="text-electric transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  ) : null}
                </div>
              ) : (
                <div data-reveal>
                  <Notice tone="muted">No public link is available for this project.</Notice>
                </div>
              )}

              <div data-reveal className="mt-6 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onOpenProject(prev.slug)}
                  className="group rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-electric/40"
                >
                  <span className="flex items-center gap-1 text-[10.5px] tracking-wider text-muted uppercase">
                    <ArrowLeft size={12} /> Previous
                  </span>
                  <span className="text-sm text-ink">{prev.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProject(next.slug)}
                  className="group rounded-xl border border-line px-4 py-3 text-right transition-colors hover:border-electric/40"
                >
                  <span className="flex items-center justify-end gap-1 text-[10.5px] tracking-wider text-muted uppercase">
                    Next <ArrowRight size={12} />
                  </span>
                  <span className="text-sm text-ink">{next.title}</span>
                </button>
              </div>
            </Section>
          </>

          {developerMode ? (
            <details className="mt-2 rounded-xl border border-cyan/20 bg-black/30 p-3">
              <summary className="cursor-pointer font-mono text-[11px] text-cyan">developer mode · src/data/projects.js → {p.slug}</summary>
              <pre className="mt-2 max-h-80 overflow-auto font-mono text-[10.5px] leading-relaxed text-ink/70 scrollbar-thin">{JSON.stringify(p, null, 2)}</pre>
            </details>
          ) : null}
        </article>
      </div>
    </div>
  );
}
