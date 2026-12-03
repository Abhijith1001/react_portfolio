/**
 * Site-level configuration used for metadata, sitemap and robots.
 * Set NEXT_PUBLIC_SITE_URL in your environment for production.
 */
export const siteConfig = {
  name: 'SERVER ROOM OS',
  shortName: 'DEV OS',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  title: 'Abhijith B | Full Stack Developer, React & Node.js Engineer',
  description:
    'Abhijith B is a Full Stack Developer specializing in React, Next.js, Node.js, SaaS platforms, AI integrations, and scalable web applications. Explore projects, technical experience, and software engineering work.',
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
