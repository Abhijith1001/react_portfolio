'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, ChevronDown, Clock3, MapPin, TrendingUp } from 'lucide-react';
import { experienceSettings, formatDuration, formatMonth, monthsBetween } from '@/data/experience';
import { allSkills } from '@/data/skills';
import { useExperience, useProfile } from '@/store/useContentStore';
import { useAppWindow } from '@/context/DesktopContext';
import { useSystemStore } from '@/store/useSystemStore';
import { launchApp } from '@/hooks/useWindowManager';
import { cn } from '@/lib/utils';
import { AppScroll, Chip, Counter, Eyebrow } from './ui';

const skillFor = (name) => allSkills.find((s) => s.name === name) || allSkills.find((s) => s.match?.includes(name)) || null;

function PendingEntry({ entry }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-white/[0.02] p-4">
      <div className="flex items-center gap-2">
        <Building2 size={15} className="text-electric" />
        <h3 className="text-[15px] font-semibold text-ink">{entry.company}</h3>
        <span className="ml-auto rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">details pending</span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">The role, dates and responsibilities for this position will be added here once they are published.</p>
    </div>
  );
}

function Entry({ entry, open, onToggle, reduced }) {
  const months = monthsBetween(entry.start, entry.end);
  const metrics = experienceSettings.showReportedMetrics ? entry.achievements : [];
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface/50">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-white/[0.02]"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-electric/25 bg-primary/10 text-sm font-semibold text-electric">
          {entry.company.charAt(0)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink">{entry.role}</span>
          <span className="block text-sm text-electric">{entry.company}</span>
          <span className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[11.5px] text-muted">
            {entry.start ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 size={12} /> {formatMonth(entry.start)} – {formatMonth(entry.end) || 'Present'}
                {months ? <span className="text-muted/70">· {formatDuration(months)}</span> : null}
              </span>
            ) : null}
            {entry.location ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={12} /> {entry.location}
              </span>
            ) : null}
          </span>
        </span>
        <ChevronDown size={17} className={cn('mt-1 shrink-0 text-muted transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="space-y-5 border-t border-line px-4 pt-4 pb-5">
              {entry.summary ? <p className="text-[13px] leading-relaxed text-ink/85">{entry.summary}</p> : null}

              {metrics.length ? (
                <div>
                  <Eyebrow>Reported outcomes</Eyebrow>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {metrics.map((m) => (
                      <div key={m.label} className="rounded-xl border border-line bg-void/40 p-3">
                        <span className="flex items-center gap-1 text-xl font-semibold text-ink @md:text-2xl">
                          {m.approx ? <span className="text-sm text-muted">~</span> : null}
                          <Counter value={m.value} suffix={m.unit} />
                        </span>
                        <span className="mt-0.5 flex items-start gap-1 text-[11px] leading-snug text-muted">
                          <TrendingUp size={11} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden="true" /> {m.label}
                        </span>
                      </div>
                    ))}
                  </div>
                  {entry.achievementsNote ? <p className="mt-1.5 text-[11px] text-muted/80">{entry.achievementsNote}</p> : null}
                </div>
              ) : null}

              {entry.responsibilities.length ? (
                <div>
                  <Eyebrow>Responsibilities</Eyebrow>
                  <ul className="mt-2 grid gap-1.5 @xl:grid-cols-2">
                    {entry.responsibilities.map((r, i) => (
                      <li key={r} className="flex gap-2 font-mono text-[11.5px] leading-relaxed text-ink/80">
                        <span className="shrink-0 text-cyan/70">[{String(i + 1).padStart(2, '0')}]</span>
                        <span className="font-sans text-[12.5px]">{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {entry.tech.length ? (
                <div>
                  <Eyebrow>Technology</Eyebrow>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {entry.tech.map((t) => {
                      const s = skillFor(t);
                      return s ? (
                        <Chip key={t} onClick={() => launchApp('techstack', { skill: s.id })} title={`Open ${s.name} in Tech Stack`}>
                          {t}
                        </Chip>
                      ) : (
                        <Chip key={t}>{t}</Chip>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default function ExperienceApp() {
  const { payload } = useAppWindow();
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const profile = useProfile();
  const experience = useExperience();
  const published = experience.filter((e) => !e.pending);
  const [openId, setOpenId] = useState(payload?.id || published[0]?.id || null);
  const refs = useRef({});

  useEffect(() => {
    if (payload?.id && refs.current[payload.id]) {
      setOpenId(payload.id);
      refs.current[payload.id].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }, [payload, reduced]);

  const sorted = [...experience].sort((a, b) => {
    if (a.pending !== b.pending) return a.pending ? -1 : 1;
    return (b.start || '').localeCompare(a.start || '');
  });

  return (
    <AppScroll>
      <div className="mx-auto max-w-3xl px-5 py-6 @2xl:px-8">
        <div className="rounded-xl border border-line bg-black/30 px-3 py-2 font-mono text-[11.5px] text-muted">
          <span className="text-emerald-400">visitor@devos</span>:<span className="text-electric">~</span>$ tail career.log
        </div>

        <div className="mt-5">
          <Eyebrow>Experience</Eyebrow>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Career timeline</h2>
          <p className="mt-1 text-sm text-muted">{profile.careerSummary}</p>
        </div>

        <ol className="relative mt-6 space-y-4 border-l border-line pl-6">
          {sorted.map((entry, i) => (
            <motion.li
              key={entry.id}
              ref={(el) => {
                refs.current[entry.id] = el;
              }}
              className="relative scroll-mt-4"
              initial={{ opacity: 0, x: reduced ? 0 : -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: reduced ? 0 : 0.08 + i * 0.08 }}
            >
              <span
                className={cn(
                  'absolute top-5 -left-[31px] h-3 w-3 rounded-full border-2',
                  entry.pending ? 'border-muted bg-void' : 'border-electric bg-primary shadow-[0_0_10px_#3b82f6]',
                )}
                aria-hidden="true"
              />
              <p className="mb-1.5 font-mono text-[10.5px] text-muted">
                {entry.pending ? '[ pending ]' : `[ ${entry.start} → ${entry.end || 'present'} ]`}{' '}
                <span className={entry.pending ? 'text-amber-300/80' : 'text-emerald-400/90'}>{entry.pending ? 'AWAITING DETAILS' : 'OK'}</span>
              </p>
              {entry.pending ? (
                <PendingEntry entry={entry} />
              ) : (
                <Entry entry={entry} open={openId === entry.id} onToggle={() => setOpenId(openId === entry.id ? null : entry.id)} reduced={reduced} />
              )}
            </motion.li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap gap-2">
          <button type="button" onClick={() => launchApp('resume')} className="rounded-xl border border-line px-4 py-2 text-sm text-ink transition-colors hover:border-electric/40">
            Open resume
          </button>
          <button type="button" onClick={() => launchApp('projects')} className="rounded-xl border border-line px-4 py-2 text-sm text-ink transition-colors hover:border-electric/40">
            See the projects
          </button>
        </div>
      </div>
    </AppScroll>
  );
}
