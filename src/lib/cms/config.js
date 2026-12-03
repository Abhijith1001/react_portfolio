/**
 * Live content (Skapi) configuration.
 *
 * NEXT_PUBLIC_SKAPI_PROJECT_ID  Project ID from the Skapi dashboard (Settings → Information).
 *                               Leave empty to run the site purely from src/data/*.
 *                               In development only, "local" switches on a browser-only preview
 *                               backend so the admin panel can be tried without a Skapi project.
 * NEXT_PUBLIC_SKAPI_OWNER_ID    Only for older projects that still use a separate service + owner ID.
 * NEXT_PUBLIC_SKAPI_ADMIN_IDS   Comma-separated Skapi user IDs. When set, the public site ignores any
 *                               record that was not written by one of these accounts.
 */
export const CMS = {
  projectId: (process.env.NEXT_PUBLIC_SKAPI_PROJECT_ID || '').trim(),
  ownerId: (process.env.NEXT_PUBLIC_SKAPI_OWNER_ID || '').trim(),
  adminIds: (process.env.NEXT_PUBLIC_SKAPI_ADMIN_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};

export const LOCAL_PREVIEW = CMS.projectId === 'local' && process.env.NODE_ENV !== 'production';
export const cmsEnabled = Boolean(CMS.projectId) && (CMS.projectId !== 'local' || LOCAL_PREVIEW);

/** Admins are Skapi accounts in access groups 90–99. */
export const ADMIN_ACCESS_GROUP = 90;

/** Every table is public-read (access group 0). Writes are locked by the project's "Freeze Database" setting. */
export const TABLES = {
  profile: 'devos_profile',
  resume: 'devos_resume',
  posts: 'devos_posts',
  projects: 'devos_projects',
  experience: 'devos_experience',
};

/** Single-document records. */
export const UNIQUE = {
  profile: 'devos-profile',
  resume: 'devos-resume',
};

export const LIMITS = {
  resumeBytes: 10 * 1024 * 1024,
  imageBytes: 5 * 1024 * 1024,
  screenshots: 12,
};
