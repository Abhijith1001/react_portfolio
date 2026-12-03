/**
 * Site-level configuration used for metadata, sitemap and robots.
 * Set NEXT_PUBLIC_SITE_URL in your environment for production.
 */
export const siteConfig = {
  name: 'SERVER ROOM OS',
  shortName: 'DEV OS',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  title: 'SERVER ROOM OS — Full Stack Developer Portfolio',
  description:
    'An immersive developer portfolio: a cinematic 3D server room that boots into DEV OS, a macOS-inspired workspace with projects, architecture case studies, a working terminal, resume and contact.',
  keywords: [
    'full stack developer',
    'software developer portfolio',
    'SaaS engineer',
    'Next.js',
    'React',
    'Node.js',
    'MongoDB',
    'AI integration',
    'multi-tenant SaaS',
    'Three.js',
  ],
  version: '1.0.0',
};
