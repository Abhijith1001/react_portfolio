'use client';

import { visibleApps } from '@/data/apps';
import { getContent, useContentStore } from '@/store/useContentStore';

/** The app list shown on the desktop, dock and launcher (Blog appears once a post is published). */
export function useVisibleApps() {
  const hasPosts = useContentStore((s) => s.posts.length > 0);
  return visibleApps(hasPosts);
}

/** Same list outside React (keyboard shortcuts, terminal). */
export const currentApps = () => visibleApps(getContent().posts.length > 0);
