import { profile, hasValue } from '@/data/profile';
import { projects } from '@/data/projects';
import { experience, experienceSettings, formatMonth } from '@/data/experience';
import { skillCategories } from '@/data/skills';
import { siteConfig } from '@/data/site';

const NOSCRIPT_CSS = `
.devos-loading{display:none!important}
.seo-summary{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;margin:0!important;padding:40px 20px!important;overflow:auto!important;clip:auto!important;clip-path:none!important;white-space:normal!important;border-width:0!important;background:#05080F;color:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;line-height:1.65;z-index:99999}
.seo-summary-inner{max-width:820px;margin:0 auto}
.seo-summary a{color:#60A5FA}
.seo-summary h1,.seo-summary h2,.seo-summary h3,.seo-summary h4{margin-top:1.5em;margin-bottom:0.5em;line-height:1.25}
.seo-summary ul{padding-left:1.25rem}
`;

function Summary() {
  const publishedExperience = experience.filter((e) => !e.pending);

  return (
    <div className="seo-summary-inner">
      <header>
        <h1>
          {profile.name ? `${profile.name} — ` : ''}
          {profile.role}
        </h1>
        <p>{profile.tagline}</p>
        <p>{profile.headline}</p>
        <p>{profile.subheading}</p>
        {profile.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        {profile.careerSummary ? <p>{profile.careerSummary}</p> : null}
      </header>

      <section aria-labelledby="seo-strengths-heading">
        <h2 id="seo-strengths-heading">Core Engineering Strengths</h2>
        <ul>
          {profile.strengths.map((s) => (
            <li key={s.id}>
              <strong>{s.title}:</strong> {s.text}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="seo-projects-heading">
        <h2 id="seo-projects-heading">Projects &amp; Case Studies</h2>
        {projects.map((p) => (
          <article key={p.slug}>
            <h3>
              {p.title}
              {p.subtitle ? ` — ${p.subtitle}` : ''}
            </h3>
            <p>
              <strong>Category:</strong> {p.category}
              {p.stage ? ` · Status: ${p.stage}` : ''}
            </p>
            <p>{p.summary}</p>
            {p.overview ? <p>{p.overview}</p> : null}
            {p.problem ? (
              <p>
                <strong>Problem:</strong> {p.problem}
              </p>
            ) : null}
            {p.solution ? (
              <p>
                <strong>Solution:</strong> {p.solution}
              </p>
            ) : null}

            {p.contributions?.length ? (
              <>
                <h4>Key Contributions</h4>
                <ul>
                  {p.contributions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : null}

            {p.features?.length ? (
              <>
                <h4>Features &amp; Workflows</h4>
                <ul>
                  {p.features.map((f) => (
                    <li key={f.title}>
                      <strong>{f.title}:</strong> {f.detail}
                      {f.planned ? ' (Planned)' : ''}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {p.architecture?.summary ? (
              <>
                <h4>Architecture</h4>
                <p>{p.architecture.summary}</p>
                {p.architecture.layers?.length ? (
                  <ul>
                    {p.architecture.layers.map((layer) => (
                      <li key={layer.name}>
                        <strong>{layer.name}:</strong> {layer.items.join(', ')}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : null}

            {p.challenges?.length ? (
              <>
                <h4>Engineering Challenges</h4>
                <ul>
                  {p.challenges.map((c) => (
                    <li key={c.challenge}>
                      <strong>{c.challenge}:</strong> {c.detail} Approach: {c.approach}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {p.tech.length ? (
              <p>
                <strong>Technologies:</strong> {p.tech.join(', ')}
              </p>
            ) : p.techNote ? (
              <p>
                <strong>Technologies:</strong> {p.techNote}
              </p>
            ) : null}

            {p.links.live || p.links.github ? (
              <p>
                {p.links.live ? (
                  <>
                    Live site: <a href={p.links.live}>{p.links.live}</a>
                  </>
                ) : null}
                {p.links.live && p.links.github ? ' · ' : null}
                {p.links.github ? (
                  <>
                    Source code: <a href={p.links.github}>{p.links.github}</a>
                  </>
                ) : null}
              </p>
            ) : null}
          </article>
        ))}
      </section>

      <section aria-labelledby="seo-experience-heading">
        <h2 id="seo-experience-heading">Experience &amp; Measurable Achievements</h2>
        {publishedExperience.map((e) => (
          <article key={e.id}>
            <h3>
              {e.role} — {e.company}
            </h3>
            <p>
              {formatMonth(e.start, true)} – {formatMonth(e.end, true) || 'Present'}
              {e.location ? ` · ${e.location}` : ''}
            </p>
            {e.summary ? <p>{e.summary}</p> : null}

            {experienceSettings.showReportedMetrics && e.achievements?.length ? (
              <>
                <h4>Measurable Outcomes</h4>
                <ul>
                  {e.achievements.map((a) => (
                    <li key={a.label}>
                      {a.approx ? '~' : ''}
                      {a.value}
                      {a.unit} {a.label}
                    </li>
                  ))}
                </ul>
                {e.achievementsNote ? <p>{e.achievementsNote}</p> : null}
              </>
            ) : null}

            {e.responsibilities?.length ? (
              <>
                <h4>Responsibilities</h4>
                <ul>
                  {e.responsibilities.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </>
            ) : null}

            {e.tech?.length ? (
              <p>
                <strong>Technologies:</strong> {e.tech.join(', ')}
              </p>
            ) : null}
          </article>
        ))}
      </section>

      <section aria-labelledby="seo-skills-heading">
        <h2 id="seo-skills-heading">Technical Skills</h2>
        <ul>
          {skillCategories.map((c) => (
            <li key={c.id}>
              <strong>{c.label}:</strong> {c.items.map((i) => i.name).join(', ')}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="seo-contact-heading">
        <h2 id="seo-contact-heading">Contact</h2>
        <p>
          Open to Full Stack Developer, React.js, Next.js, Node.js, SaaS engineering, and AI integration opportunities. Reach out via the interactive Contact app in DEV OS or the verified links below.
        </p>
        <ul>
          {hasValue(profile.email) ? (
            <li>
              Email: <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </li>
          ) : null}
          {hasValue(profile.linkedin) ? (
            <li>
              LinkedIn: <a href={profile.linkedin}>{profile.linkedin}</a>
            </li>
          ) : null}
          {profile.github?.url ? (
            <li>
              GitHub: <a href={profile.github.url}>{profile.github.url}</a>
            </li>
          ) : null}
          {hasValue(profile.location) ? <li>Location: {profile.location}</li> : null}
          {hasValue(profile.availability) ? <li>Availability: {profile.availability}</li> : null}
        </ul>
      </section>
    </div>
  );
}

/**
 * Server-rendered, semantic summary of the portfolio rendered once in the initial
 * HTML for search engines, assistive technology, and no-JavaScript visitors.
 */
export default function SeoContent() {
  const personId = `${siteConfig.url}/#person`;
  const websiteId = `${siteConfig.url}/#website`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': websiteId,
        name: siteConfig.siteName,
        alternateName: [`${siteConfig.siteName} Portfolio`, siteConfig.name, siteConfig.shortName],
        url: siteConfig.url,
        description: siteConfig.description,
        publisher: { '@id': personId },
      },
      {
        '@type': 'ProfilePage',
        '@id': `${siteConfig.url}/#profilepage`,
        url: siteConfig.url,
        name: siteConfig.title,
        description: siteConfig.description,
        isPartOf: { '@id': websiteId },
        mainEntity: { '@id': personId },
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: profile.name || undefined,
        jobTitle: profile.role,
        description: siteConfig.description,
        url: siteConfig.url,
        email: hasValue(profile.email) ? profile.email : undefined,
        sameAs: [profile.github?.url, profile.linkedin].filter(Boolean),
        homeLocation: profile.address
          ? {
              '@type': 'Place',
              name: profile.location || undefined,
              address: {
                '@type': 'PostalAddress',
                addressLocality: profile.address.locality,
                addressRegion: profile.address.region,
                addressCountry: profile.address.country,
              },
            }
          : undefined,
        knowsAbout: [
          ...new Set([
            ...skillCategories.flatMap((c) => c.items.map((i) => i.name)),
            'Full Stack Development',
            'Multi-tenant SaaS Architecture',
            'MERN Stack',
            'AI Integration',
          ]),
        ],
      },
      {
        '@type': 'ItemList',
        name: 'Featured Software Engineering Projects',
        itemListElement: projects.map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'CreativeWork',
            name: p.title,
            description: p.overview || p.summary,
            url: p.links.live || p.links.github || `${siteConfig.url}/#${p.slug}`,
            creator: { '@id': personId },
            keywords: p.tech.length ? p.tech.join(', ') : p.category,
          },
        })),
      },
    ],
  };

  return (
    <>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: NOSCRIPT_CSS }} />
      </noscript>
      <section className="sr-only seo-summary" aria-label="Full Stack Developer Portfolio — Abhijith B">
        <Summary />
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
