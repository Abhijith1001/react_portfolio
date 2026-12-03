'use client';

import dynamic from 'next/dynamic';
import AppLoading from './AppLoading';

const load = (importer) => dynamic(importer, { ssr: false, loading: () => <AppLoading /> });

/** Each application is code-split and only loaded when first opened. */
export const APP_COMPONENTS = {
  about: load(() => import('./AboutApp')),
  projects: load(() => import('./ProjectsApp')),
  architecture: load(() => import('./ArchitectureApp')),
  techstack: load(() => import('./TechStackApp')),
  experience: load(() => import('./ExperienceApp')),
  blog: load(() => import('./BlogApp')),
  resume: load(() => import('./ResumeApp')),
  terminal: load(() => import('./TerminalApp')),
  contact: load(() => import('./ContactApp')),
  github: load(() => import('./GitHubApp')),
};
