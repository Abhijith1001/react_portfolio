'use client';

import { create } from 'zustand';
import { profile as baseProfile } from '@/data/profile';
import { projects as baseProjects } from '@/data/projects';
import { experience as baseExperience } from '@/data/experience';
import { cmsEnabled } from '@/lib/cms/config';
import { getCms } from '@/lib/cms/client';
import { fetchPublicContent, mergeExperience, mergeProjects } from '@/lib/cms/content';

/**
 * Portfolio content as the apps see it.
 *
 * Starts as the static data in src/data/* (so the site renders instantly and
 * works with no backend at all), then — when a Skapi project is configured —
 * overlays whatever was published from the admin panel.
 */

const groupsOf = (list) => ['All', ...Array.from(new Set(list.map((p) => p.group)))];

const staticResume = baseProfile.resume?.pdf
  ? { url: baseProfile.resume.pdf, fileName: baseProfile.resume.fileName || 'resume.pdf', size: null, updated: null, source: 'static' }
  : null;

function buildProfile(overrides, resume) {
  return {
    ...baseProfile,
    ...(overrides || {}),
    resume: { pdf: resume?.url ?? null, fileName: resume?.fileName || baseProfile.resume?.fileName || 'resume.pdf' },
  };
}

export const useContentStore = create((set, get) => ({
  /** 'static' (no backend) | 'idle' | 'loading' | 'live' | 'error' */
  status: cmsEnabled ? 'idle' : 'static',
  error: null,
  profile: buildProfile(null, staticResume),
  projects: baseProjects,
  projectGroups: groupsOf(baseProjects),
  experience: baseExperience,
  posts: [],
  resume: staticResume,

  load: async ({ force = false } = {}) => {
    const { status } = get();
    if (!cmsEnabled || status === 'loading' || (!force && status === 'live')) return;
    set({ status: 'loading', error: null });
    try {
      const cms = await getCms();
      if (!cms) {
        set({ status: 'static' });
        return;
      }
      const live = await fetchPublicContent(cms);
      const resume = live.resume || staticResume;
      const projects = mergeProjects(baseProjects, live.projects);
      set({
        status: live.errors.length ? 'error' : 'live',
        error: live.errors[0]?.message || null,
        profile: buildProfile(live.profile, resume),
        projects,
        projectGroups: groupsOf(projects),
        experience: mergeExperience(baseExperience, live.experience),
        posts: live.posts,
        resume,
      });
      if (live.errors.length && process.env.NODE_ENV !== 'production') {
        console.warn('[content] Some live content could not be loaded:', live.errors);
      }
    } catch (error) {
      // Keep showing the static content — a backend hiccup should never blank the site.
      set({ status: 'error', error: error?.message || String(error) });
      if (process.env.NODE_ENV !== 'production') console.warn('[content] Live content unavailable:', error);
    }
  },
}));

/* Selector hooks (each returns a stable reference from the store). */
export const useProfile = () => useContentStore((s) => s.profile);
export const useProjects = () => useContentStore((s) => s.projects);
export const useProjectGroups = () => useContentStore((s) => s.projectGroups);
export const useExperience = () => useContentStore((s) => s.experience);
export const usePosts = () => useContentStore((s) => s.posts);
export const useResumeFile = () => useContentStore((s) => s.resume);
export const useContentStatus = () => useContentStore((s) => s.status);

/** Non-React access (terminal commands and other plain functions). */
export const getContent = () => useContentStore.getState();

export const findProject = (projects, slug) => projects.find((p) => p.slug === slug) || null;
