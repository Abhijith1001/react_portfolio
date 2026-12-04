/**
 * Site-level configuration used for metadata, sitemap and robots.
 * Set NEXT_PUBLIC_SITE_URL in your environment for production.
 */
export const siteConfig = {
  name: 'SERVER ROOM OS',
  shortName: 'DEV OS',
  // The site name search engines show above the result (og:site_name and WebSite.name).
  siteName: 'Abhijith B',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  title: 'Abhijith B | Full Stack Developer, React & Node.js Engineer',
  // Keep under ~155 characters: Google truncates longer descriptions in results.
  description:
    'Abhijith B is a Full Stack Developer building React, Next.js and Node.js apps, SaaS platforms and AI integrations. Explore projects and experience.',
  // Sitemap <lastmod>. Update it when the portfolio content in src/data changes.
  lastUpdated: '2026-12-03',
  keywords: [
    'Abhijith B',
    'Full Stack Developer Portfolio',
    'Software Engineer Portfolio',
    'React.js Developer',
    'Next.js Developer',
    'Node.js Developer',
    'SaaS Developer',
    'MERN Stack Developer',
    'AI Integration Developer',
    'MongoDB',
    'Express.js',
    'Multi-tenant SaaS',
    'Three.js',
  ],
  version: '1.0.0',
};
