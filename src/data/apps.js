/**
 * DEV OS application registry. Window sizes are the preferred desktop size
 * [width, height]; the window manager clamps them to the viewport.
 */
export const APPS = [
  {
    id: 'about',
    title: 'About Me',
    short: 'About',
    description: 'Who I am and how I work',
    icon: 'UserRound',
    gradient: ['#5B9BFF', '#1E3A8A'],
    size: [780, 640],
    minSize: [440, 380],
  },
  {
    id: 'projects',
    title: 'Projects',
    short: 'Projects',
    description: 'Case studies of real products',
    icon: 'FolderKanban',
    gradient: ['#60A5FA', '#1D4ED8'],
    size: [1080, 720],
    minSize: [560, 420],
  },
  {
    id: 'architecture',
    title: 'Architecture Lab',
    short: 'Arch Lab',
    description: 'Interactive system architecture',
    icon: 'Network',
    gradient: ['#2DD4EF', '#0E5A75'],
    size: [1160, 740],
    minSize: [620, 440],
  },
  {
    id: 'techstack',
    title: 'Tech Stack',
    short: 'Stack',
    description: 'Technologies and where I used them',
    icon: 'Layers',
    gradient: ['#8B9CFB', '#3B3FB8'],
    size: [960, 660],
    minSize: [520, 420],
  },
  {
    id: 'experience',
    title: 'Experience',
    short: 'Experience',
    description: 'Career timeline',
    icon: 'History',
    gradient: ['#4CC3F5', '#075985'],
    size: [860, 660],
    minSize: [480, 400],
  },
  {
    id: 'blog',
    title: 'Blog',
    short: 'Blog',
    description: 'Writing and notes',
    icon: 'Newspaper',
    gradient: ['#F7B955', '#9A3412'],
    size: [880, 700],
    minSize: [460, 400],
  },
  {
    id: 'resume',
    title: 'Resume',
    short: 'Resume',
    description: 'Preview, print and download',
    icon: 'FileText',
    gradient: ['#E2E8F0', '#7C8BA3'],
    glyph: '#0F172A',
    size: [880, 780],
    minSize: [480, 420],
  },
  {
    id: 'terminal',
    title: 'Terminal',
    short: 'Terminal',
    description: 'A simulated shell for exploring',
    icon: 'SquareTerminal',
    gradient: ['#1E293B', '#05080F'],
    glyph: '#22D3EE',
    size: [780, 520],
    minSize: [420, 300],
  },
  {
    id: 'contact',
    title: 'Contact',
    short: 'Contact',
    description: 'Send a message',
    icon: 'Send',
    gradient: ['#34D3C0', '#0F5F63'],
    size: [900, 640],
    minSize: [460, 420],
  },
  {
    id: 'github',
    title: 'GitHub',
    short: 'GitHub',
    description: 'Repositories and code',
    icon: 'github',
    gradient: ['#3A4558', '#0B1220'],
    size: [760, 620],
    minSize: [440, 380],
  },
];

export const APP_MAP = Object.fromEntries(APPS.map((a) => [a.id, a]));
export const APP_IDS = APPS.map((a) => a.id);

/** Apps that only appear once they have content (the Blog needs at least one published post). */
const APPS_WITHOUT_BLOG = APPS.filter((a) => a.id !== 'blog');
export const visibleApps = (hasPosts) => (hasPosts ? APPS : APPS_WITHOUT_BLOG);
