import { profile } from '@/data/profile';
import { projects } from '@/data/projects';
import { experience, formatMonth } from '@/data/experience';
import { skillCategories } from '@/data/skills';
import { siteConfig } from '@/data/site';

function Summary() {
  return (
    <>
      <h1>
        {profile.name ? `${profile.name} — ` : ''}
        {profile.role}
      </h1>
      <p>{profile.tagline}</p>
      <p>{profile.subheading}</p>
      {profile.intro.map((p) => (
        <p key={p}>{p}</p>
      ))}

      <h2>Projects</h2>
      {projects.map((p) => (
        <article key={p.slug}>
          <h3>{p.title}</h3>
          <p>
            {p.category}. {p.summary}
          </p>
          {p.tech.length ? <p>Technologies: {p.tech.join(', ')}</p> : null}
          {p.links.live ? (
            <p>
              Live: <a href={p.links.live}>{p.links.live}</a>
            </p>
          ) : null}
        </article>
      ))}

      <h2>Experience</h2>
      {experience
        .filter((e) => !e.pending)
        .map((e) => (
          <article key={e.id}>
            <h3>
              {e.role} — {e.company}
            </h3>
            <p>
              {formatMonth(e.start, true)} – {formatMonth(e.end, true)}
              {e.location ? `, ${e.location}` : ''}
            </p>
            {e.summary ? <p>{e.summary}</p> : null}
          </article>
        ))}

      <h2>Skills</h2>
      <ul>
        {skillCategories.map((c) => (
          <li key={c.id}>
            {c.label}: {c.items.map((i) => i.name).join(', ')}
          </li>
        ))}
      </ul>

      {profile.github?.url ? (
        <p>
          GitHub: <a href={profile.github.url}>{profile.github.url}</a>
        </p>
      ) : null}
    </>
  );
}

/**
 * Server-rendered, semantic summary of the portfolio for search engines and
 * assistive technology, plus a readable no-JavaScript fallback.
 */
export default function SeoContent() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        name: profile.name || undefined,
        jobTitle: profile.role,
        description: profile.subheading,
        url: siteConfig.url,
        sameAs: [profile.github?.url, profile.linkedin].filter(Boolean),
        knowsAbout: skillCategories.flatMap((c) => c.items.map((i) => i.name)),
      },
      {
        '@type': 'WebSite',
        name: siteConfig.name,
        url: siteConfig.url,
        description: siteConfig.description,
      },
    ],
  };

  return (
    <>
      <section className="sr-only" aria-label="Portfolio summary">
        <Summary />
      </section>
      <noscript>
        <div
          style={{
            position: 'fixed',
            inset: 0,
            overflow: 'auto',
            background: '#05080F',
            color: '#F8FAFC',
            padding: '40px 24px',
            fontFamily: 'system-ui, sans-serif',
            lineHeight: 1.6,
            zIndex: 99999,
          }}
        >
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <p style={{ color: '#94A3B8' }}>DEV OS needs JavaScript for the interactive workspace. Here is the portfolio in plain form.</p>
            <Summary />
          </div>
        </div>
      </noscript>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
