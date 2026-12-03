'use client';

import { hasValue } from '@/data/profile';
import { experienceSettings, formatMonth } from '@/data/experience';
import { useExperience, useProfile, useProjects } from '@/store/useContentStore';
import { skillCategories } from '@/data/skills';
import { siteConfig } from '@/data/site';
import { hostname } from '@/lib/utils';

function H({ children }) {
  return <h2 className="mt-5 mb-2 border-b border-slate-300 pb-1 text-[10.5px] font-bold tracking-[0.16em] text-slate-700 uppercase">{children}</h2>;
}

/**
 * The resume, generated from the same data files as the rest of DEV OS.
 * Rendered on a white "paper" for preview and into #print-root for printing.
 * Entries without confirmed details (pending) are left out.
 */
export default function ResumeDocument({ className = '' }) {
  const profile = useProfile();
  const experience = useExperience();
  const projects = useProjects();
  const roles = experience.filter((e) => !e.pending);
  const publicSite = siteConfig.url && !/localhost|127\.0\.0\.1/.test(siteConfig.url) ? siteConfig.url : null;
  const contacts = [
    hasValue(profile.email) ? { label: profile.email, href: `mailto:${profile.email}` } : null,
    profile.github?.url ? { label: hostname(profile.github.url) + profile.github.url.replace(/^https?:\/\/[^/]+/, ''), href: profile.github.url } : null,
    hasValue(profile.linkedin) ? { label: hostname(profile.linkedin) + profile.linkedin.replace(/^https?:\/\/[^/]+/, ''), href: profile.linkedin } : null,
    publicSite ? { label: hostname(publicSite), href: publicSite } : null,
    hasValue(profile.location) ? { label: profile.location } : null,
  ].filter(Boolean);

  return (
    <article className={`resume-doc bg-white font-sans text-[11.5px] leading-[1.5] text-slate-800 ${className}`}>
      <header>
        <h1 className="text-[26px] leading-tight font-bold tracking-tight text-slate-900">{profile.name || 'Full Stack Developer'}</h1>
        <p className="mt-0.5 text-[13px] font-medium text-blue-700">{profile.role}</p>
        <p className="text-[11px] text-slate-500">{profile.tagline}</p>
        {contacts.length ? (
          <p className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px] text-slate-600">
            {contacts.map((c, i) => (
              <span key={c.label}>
                {i ? <span className="mr-3 text-slate-300">|</span> : null}
                {c.href ? (
                  <a href={c.href} className="text-slate-700 underline decoration-slate-300 underline-offset-2">
                    {c.label}
                  </a>
                ) : (
                  c.label
                )}
              </span>
            ))}
          </p>
        ) : null}
      </header>

      <H>Summary</H>
      <p>
        {profile.subheading} {profile.careerSummary}
      </p>

      <H>Skills</H>
      <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1">
        {skillCategories.map((c) => (
          <div key={c.id} className="contents">
            <dt className="font-semibold text-slate-700">{c.label}</dt>
            <dd>{c.items.map((s) => s.name).join(', ')}</dd>
          </div>
        ))}
      </dl>

      {roles.length ? (
        <>
          <H>Experience</H>
          {roles.map((r) => (
            <section key={r.id} className="mb-3 break-inside-avoid">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="text-[12.5px] font-bold text-slate-900">
                  {r.role} <span className="font-medium text-slate-600">— {r.company}</span>
                </h3>
                <span className="text-[10.5px] text-slate-500">
                  {[r.location, r.start && `${formatMonth(r.start)} – ${formatMonth(r.end) || 'Present'}`].filter(Boolean).join(' · ')}
                </span>
              </div>
              {r.summary ? <p className="mt-0.5">{r.summary}</p> : null}
              {r.responsibilities.length ? (
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {r.responsibilities.map((x) => (
                    <li key={x}>{x.replace(/\.$/, '')}</li>
                  ))}
                </ul>
              ) : null}
              {experienceSettings.showReportedMetrics && r.achievements.length ? (
                <p className="mt-1">
                  <span className="font-semibold">Outcomes (approx., self-reported): </span>
                  {r.achievements.map((a) => `${a.value}${a.unit} ${a.label}`).join(' · ')}
                </p>
              ) : null}
            </section>
          ))}
        </>
      ) : null}

      <H>Selected projects</H>
      {projects.map((p) => (
        <section key={p.slug} className="mb-2.5 break-inside-avoid">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="text-[12px] font-bold text-slate-900">
              {p.title} <span className="font-medium text-slate-600">— {p.category}</span>
            </h3>
            {p.links.live ? (
              <a href={p.links.live} className="text-[10.5px] text-blue-700 underline decoration-blue-200 underline-offset-2">
                {hostname(p.links.live)}
              </a>
            ) : null}
          </div>
          <p>{p.summary}</p>
          {p.tech.length ? <p className="text-[10.5px] text-slate-500">{p.tech.join(' · ')}</p> : null}
        </section>
      ))}

      <H>Core strengths</H>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-0.5">
        {profile.strengths.map((s) => (
          <li key={s.id}>
            <span className="font-semibold">{s.title}</span> — {s.text.replace(/\.$/, '')}
          </li>
        ))}
      </ul>
    </article>
  );
}
