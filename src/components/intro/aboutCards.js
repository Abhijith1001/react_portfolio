import { profile, hasValue } from '@/data/profile';
import { experience, experienceSettings, formatMonth } from '@/data/experience';
import { skillCategories } from '@/data/skills';
import { hostname } from '@/lib/utils';

/*
 * "About me" panels shown along the intro walk (3D: holographic panels that
 * swing out of the racks; 2D phone intro: a card deck). Everything is derived
 * from src/data/, so editing your profile updates the intro too. Kept free of
 * three.js so the 2D intro can import it.
 */

const ACCENTS = ['#22D3EE', '#60A5FA', '#A78BFA', '#34D399', '#F472B6', '#FBBF24', '#38BDF8'];

const STACK_ROWS = [
  ['frontend', 'Frontend', 4],
  ['backend', 'Backend', 3],
  ['database', 'Data', 2],
  ['ai', 'AI', 2],
  ['integrations', 'Payments', 2],
  ['infrastructure', 'Cloud', 4],
];

function dateRange(start, end) {
  const a = formatMonth(start);
  const b = end ? formatMonth(end) : 'Present';
  return a ? `${a} – ${b}` : null;
}

export function buildAboutCards() {
  const cards = [];

  // 1 · Who I am
  cards.push({
    id: 'hello',
    layout: 'hello',
    kicker: 'WHO I AM',
    title: profile.name,
    subtitle: profile.role,
    body: 'Welcome to my server room. Every lit panel in this aisle holds a piece of my story — walk on and read along.',
    chips: (profile.tagline || '').split('|').map((s) => s.trim()).filter(Boolean),
    initials: profile.initials,
  });

  // 2 · Mission
  if (hasValue(profile.headline)) {
    cards.push({
      id: 'mission',
      layout: 'statement',
      kicker: 'MISSION',
      title: profile.headline,
      body: profile.subheading,
    });
  }

  // 3 · What I do
  if (profile.strengths?.length) {
    cards.push({
      id: 'strengths',
      layout: 'grid',
      kicker: 'WHAT I DO',
      title: 'Core strengths',
      items: profile.strengths.slice(0, 6).map((s) => s.title),
    });
  }

  // 4 · Experience (latest published role; pending roles are named in the footer)
  const role = experience.find((e) => !e.pending);
  const pending = experience.filter((e) => e.pending).map((e) => e.company);
  if (role) {
    cards.push({
      id: 'experience',
      layout: 'experience',
      kicker: 'EXPERIENCE',
      title: role.company,
      subtitle: [role.role, dateRange(role.start, role.end), role.location].filter(Boolean).join(' · '),
      body: role.summary,
      stats: experienceSettings.showReportedMetrics
        ? (role.achievements || []).slice(0, 3).map((a) => ({
            value: `${a.approx ? '~' : ''}${a.value}${a.unit || ''}`,
            label: a.label,
          }))
        : [],
      note: experienceSettings.showReportedMetrics && role.achievements?.length ? 'approx., self-reported' : null,
      footer: pending.length ? `ALSO · ${pending.join(' · ').toUpperCase()} — DETAILS SOON` : null,
    });
  }

  // 5 · Tech stack
  const rows = STACK_ROWS.map(([id, label, n]) => {
    const cat = skillCategories.find((c) => c.id === id);
    return cat ? { label, items: cat.items.slice(0, n).map((i) => i.name) } : null;
  }).filter((r) => r && r.items.length);
  if (rows.length) {
    cards.push({ id: 'stack', layout: 'stack', kicker: 'TECH STACK', title: 'What I ship with', rows });
  }

  // 6 · How I work
  if (profile.philosophy?.length) {
    cards.push({
      id: 'principles',
      layout: 'principles',
      kicker: 'HOW I WORK',
      title: 'Principles',
      items: profile.philosophy.slice(0, 3).map((p) => ({ title: p.title, text: p.text })),
    });
  }

  // 7 · Say hello
  const links = [
    profile.github?.url ? hostname(profile.github.url) + '/' + (profile.github.username || '') : null,
    hasValue(profile.email) ? profile.email : null,
    hasValue(profile.linkedin) ? 'LinkedIn' : null,
    hasValue(profile.location) ? profile.location : null,
  ].filter(Boolean);
  cards.push({
    id: 'contact',
    layout: 'contact',
    kicker: 'SAY HELLO',
    title: "Let's build something.",
    body: 'The workstation at the end of this aisle boots DEV OS — projects, case studies, a terminal, my resume and a contact form.',
    chips: links,
    cta: 'LOG IN AT THE WORKSTATION AHEAD',
  });

  return cards.map((c, i) => ({ ...c, accent: ACCENTS[i % ACCENTS.length], index: i, total: cards.length }));
}

/** Plain-text version of a card (screen readers, 2D fallback). */
export function cardText(card) {
  const parts = [card.title, card.subtitle, card.body];
  if (card.items) parts.push(card.items.map((i) => (typeof i === 'string' ? i : `${i.title}: ${i.text}`)).join('; '));
  if (card.rows) parts.push(card.rows.map((r) => `${r.label}: ${r.items.join(', ')}`).join('; '));
  if (card.stats?.length) parts.push(card.stats.map((s) => `${s.value} ${s.label}`).join(', '));
  if (card.chips?.length) parts.push(card.chips.join(', '));
  return parts.filter(Boolean).join('. ');
}
