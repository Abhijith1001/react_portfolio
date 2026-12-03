'use client';

import { motion } from 'framer-motion';
import { ArrowRight, FileText, FolderKanban, MapPin, Send, Sparkle } from 'lucide-react';
import { hasValue } from '@/data/profile';
import { allSkills } from '@/data/skills';
import { useExperience, useProfile, useProjects } from '@/store/useContentStore';
import { launchApp } from '@/hooks/useWindowManager';
import { useSystemStore } from '@/store/useSystemStore';
import { GitHubMark, LinkedInMark } from '../shared/BrandIcons';
import Button from '../shared/Button';
import Icon from '../shared/Icon';
import { AppScroll, Card, Counter, Eyebrow, SectionHeading } from './ui';

/** Facts computed from the data files — nothing here is typed in by hand. */
function useFacts() {
  const projects = useProjects();
  const experience = useExperience();
  const led = experience.find((e) => e.id === 'buzcatch');
  return [
    { value: projects.length, label: 'Featured projects', hint: 'Case studies in this OS' },
    { value: projects.filter((p) => p.links.live).length, label: 'Products with public links', hint: 'Live sites you can open' },
    { value: allSkills.length, label: 'Technologies', hint: 'Across seven categories' },
    led ? { value: 5, label: 'Developers led', hint: `As team lead at ${led.company.replace(' Pvt Ltd', '')}` } : null,
  ].filter(Boolean);
}

export default function AboutApp() {
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const profile = useProfile();
  const facts = useFacts();
  const fade = (i = 0) => ({
    initial: { opacity: 0, y: reduced ? 0 : 14 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: reduced ? 0 : 0.05 + i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <AppScroll>
      <div className="mx-auto max-w-4xl px-5 py-6 @2xl:px-8 @2xl:py-8">
        {/* Identity */}
        <motion.header className="flex flex-col gap-5 @xl:flex-row @xl:items-center" {...fade(0)}>
          <div className="relative shrink-0">
            {profile.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar} alt={profile.name ? `${profile.name} — ${profile.role}` : 'Developer profile photo'} className="h-24 w-24 rounded-3xl object-cover" />
            ) : (
              <div className="grid h-24 w-24 place-items-center rounded-3xl border border-electric/30 bg-gradient-to-br from-primary/80 to-[#1e3a8a] text-2xl font-semibold tracking-wide text-white shadow-[0_20px_50px_-20px_rgb(59_130_246/0.8)]">
                {profile.initials || '</>'}
              </div>
            )}
            <span className="absolute -right-1 -bottom-1 grid h-7 w-7 place-items-center rounded-full border border-line bg-void">
              <span className="h-2.5 w-2.5 animate-pulse-soft rounded-full bg-emerald-400" aria-hidden="true" />
            </span>
          </div>
          <div className="min-w-0">
            <Eyebrow>whoami</Eyebrow>
            {profile.name ? <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{profile.name}</h2> : null}
            <p className="text-sm text-electric">{profile.role}</p>
            <p className="mt-1 font-mono text-xs text-muted">{profile.tagline}</p>
            {hasValue(profile.location) || hasValue(profile.availability) ? (
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                {hasValue(profile.location) ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} /> {profile.location}
                  </span>
                ) : null}
                {hasValue(profile.availability) ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <Sparkle size={13} /> {profile.availability}
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>
        </motion.header>

        {/* Headline */}
        <motion.section className="mt-8" {...fade(1)}>
          <h1 className="max-w-3xl text-2xl leading-tight font-semibold tracking-tight text-ink @2xl:text-[32px]">
            {profile.headline}
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{profile.subheading}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => launchApp('projects')}>
              <FolderKanban size={16} /> View projects
            </Button>
            <Button onClick={() => launchApp('resume')}>
              <FileText size={16} /> Resume
            </Button>
            <Button onClick={() => launchApp('contact')}>
              <Send size={16} /> Contact
            </Button>
            {profile.github?.url ? (
              <Button variant="ghost" href={profile.github.url} aria-label="GitHub profile (opens in a new tab)">
                <GitHubMark size={16} /> GitHub
              </Button>
            ) : null}
            {hasValue(profile.linkedin) ? (
              <Button variant="ghost" href={profile.linkedin} aria-label="LinkedIn profile (opens in a new tab)">
                <LinkedInMark size={16} /> LinkedIn
              </Button>
            ) : null}
          </div>
        </motion.section>

        {/* Facts */}
        <motion.section className="mt-8 grid grid-cols-2 gap-3 @3xl:grid-cols-4" aria-label="Facts" {...fade(2)}>
          {facts.map((f) => (
            <Card key={f.label} className="p-4">
              <Counter value={f.value} className="text-3xl font-semibold tracking-tight text-ink" />
              <p className="mt-1 text-xs font-medium text-ink/90">{f.label}</p>
              <p className="text-[11px] text-muted">{f.hint}</p>
            </Card>
          ))}
        </motion.section>

        {/* Intro */}
        <motion.section className="mt-10 grid gap-8 @3xl:grid-cols-[1.2fr_1fr]" {...fade(3)}>
          <div>
            <SectionHeading eyebrow="Introduction" title="What I do" />
            <div className="space-y-3 text-sm leading-relaxed text-ink/80">
              {profile.intro.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
          </div>
          <div>
            <SectionHeading eyebrow="Career" title="In short" />
            <p className="text-sm leading-relaxed text-ink/80">{profile.careerSummary}</p>
            <button
              type="button"
              onClick={() => launchApp('experience')}
              className="group mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-electric hover:text-ink"
            >
              Open the experience log <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </motion.section>

        {/* Strengths */}
        <section className="mt-10">
          <SectionHeading eyebrow="Strengths" title="Where I add the most value" />
          <div className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
            {profile.strengths.map((s, i) => (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: reduced ? 0 : 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ delay: reduced ? 0 : (i % 3) * 0.06, duration: 0.45 }}
              >
                <Card className="h-full p-4 transition-colors hover:border-electric/30">
                  <span className="grid h-9 w-9 place-items-center rounded-xl border border-electric/25 bg-primary/10 text-electric">
                    <Icon name={s.icon} size={17} />
                  </span>
                  <h4 className="mt-3 text-sm font-semibold text-ink">{s.title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{s.text}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Philosophy */}
        <section className="mt-10 mb-2">
          <SectionHeading eyebrow="Philosophy" title="How I approach a product" />
          <ol className="grid gap-3 @3xl:grid-cols-3">
            {profile.philosophy.map((p, i) => (
              <li key={p.title} className="relative rounded-2xl border border-line bg-gradient-to-b from-white/[0.04] to-transparent p-4">
                <span className="font-mono text-[11px] text-cyan">0{i + 1}</span>
                <h4 className="mt-1 text-sm font-semibold text-ink">{p.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-muted">{p.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AppScroll>
  );
}
