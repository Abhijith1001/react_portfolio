import { projects } from './projects';
import { experience } from './experience';

/**
 * Technology explorer data. No skill-percentage ratings — usage is derived from
 * the real projects and roles that list each technology.
 *
 * `match`   → project/experience tech names that count as using this skill.
 * `projects`→ explicit project slugs, for features not expressed as a tech name.
 */
export const skillCategories = [
  {
    id: 'frontend',
    label: 'Frontend',
    icon: 'Monitor',
    items: [
      { id: 'html', name: 'HTML', mono: 'H5', color: '#E8734A', description: 'Semantic, accessible markup as the foundation of every interface.', match: ['React', 'Next.js'] },
      { id: 'css', name: 'CSS', mono: 'C3', color: '#5B8DEF', description: 'Layout, responsive design and motion, from hand-written CSS to utility systems.', match: ['React', 'Next.js', 'Tailwind CSS'] },
      { id: 'javascript', name: 'JavaScript', mono: 'JS', color: '#E9C84A', description: 'The language behind the front ends, Node.js services and desktop apps.', match: ['JavaScript', 'React', 'Next.js', 'Node.js'] },
      { id: 'react', name: 'React', mono: 'Re', color: '#5ED3F3', description: 'Component-driven UIs with hooks, context and well-separated state.', match: ['React'] },
      { id: 'nextjs', name: 'Next.js', mono: 'Nx', color: '#E2E8F0', description: 'Server-rendered React apps, routing and API routes — including this portfolio.', match: ['Next.js'] },
      { id: 'redux', name: 'Redux', mono: 'Rx', color: '#9B7BE0', description: 'Predictable global state for larger React applications.', match: ['Redux'] },
      { id: 'tailwind', name: 'Tailwind CSS', mono: 'Tw', color: '#38BDF8', description: 'Utility-first styling for consistent, responsive design systems.', match: ['Tailwind CSS'] },
    ],
  },
  {
    id: 'backend',
    label: 'Backend',
    icon: 'Server',
    items: [
      { id: 'node', name: 'Node.js', mono: 'No', color: '#6CC24A', description: 'Server-side JavaScript for APIs, workers and tooling.', match: ['Node.js'] },
      { id: 'express', name: 'Express.js', mono: 'Ex', color: '#CBD5E1', description: 'Lightweight HTTP services with middleware, validation and routing.', match: ['Express.js'] },
      { id: 'rest', name: 'REST APIs', mono: 'API', color: '#60A5FA', description: 'Designing and integrating resource-oriented APIs with clear contracts.', match: ['REST APIs', 'Express.js', 'Axios'] },
    ],
  },
  {
    id: 'database',
    label: 'Database',
    icon: 'Database',
    items: [
      { id: 'mongodb', name: 'MongoDB', mono: 'Mo', color: '#4DB33D', description: 'Document data models for multi-tenant products and sync backends.', match: ['MongoDB'] },
      { id: 'redis', name: 'Redis', mono: 'Rd', color: '#E0533D', description: 'Caching and fast lookups for hot data.', match: ['Redis'] },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    icon: 'Wrench',
    items: [
      { id: 'vscode', name: 'VS Code', mono: 'VS', color: '#3B9BE8', description: 'Primary editor for day-to-day development.', match: [] },
      { id: 'android-studio', name: 'Android Studio', mono: 'AS', color: '#7BC86C', description: 'Building and debugging Android builds of mobile apps.', match: [] },
      { id: 'git', name: 'Git', mono: 'Gt', color: '#F05133', description: 'Version control, branching and code review workflows.', match: [] },
      { id: 'postman', name: 'Postman', mono: 'Pm', color: '#FF7A45', description: 'Exploring, testing and documenting APIs.', match: [] },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: 'Plug',
    items: [
      { id: 'razorpay', name: 'Razorpay', mono: 'Rz', color: '#3B82F6', description: 'Payment gateway integration for checkout and subscriptions.', match: ['Razorpay'] },
      { id: 'stripe', name: 'Stripe', mono: 'St', color: '#8B7CF6', description: 'Online payments with webhook-driven confirmation.', match: ['Stripe'] },
      { id: 'getepay', name: 'Getepay', mono: 'Ge', color: '#22B5A6', description: 'Payment gateway integration for Indian payment methods.', match: ['Getepay'] },
      { id: 'onesignal', name: 'OneSignal', mono: 'OS', color: '#F0545F', description: 'Push notifications across web and mobile.', match: ['OneSignal'] },
      { id: 'firebase', name: 'Firebase', mono: 'Fb', color: '#F6A623', description: 'Messaging, authentication and backend services from Google.', match: ['Firebase'] },
      { id: 'whatsapp', name: 'WhatsApp APIs', mono: 'WA', color: '#34C76F', description: 'Customer conversations and assistants inside WhatsApp.', match: ['WhatsApp'], projects: ['storelix'] },
    ],
  },
  {
    id: 'infrastructure',
    label: 'Infrastructure',
    icon: 'Cloud',
    items: [
      { id: 'docker', name: 'Docker', mono: 'Dk', color: '#2496ED', description: 'Containerised services for consistent environments.', match: ['Docker'] },
      { id: 'aws', name: 'AWS', mono: 'AWS', color: '#F59E0B', description: 'Cloud infrastructure for hosting, storage and services.', match: ['AWS'] },
      { id: 'cicd', name: 'CI/CD', mono: 'CI', color: '#22D3EE', description: 'Automated build, test and deployment pipelines.', match: ['GitHub Actions'] },
      { id: 'kafka', name: 'Kafka', mono: 'Kf', color: '#CBD5E1', description: 'Event streaming between services for asynchronous workflows.', match: ['Kafka'] },
    ],
  },
  {
    id: 'ai',
    label: 'AI',
    icon: 'Sparkles',
    items: [
      { id: 'claude', name: 'Claude', mono: 'Cl', color: '#D97757', description: 'Anthropic models for AI builders, assistants and chat over user data.', match: ['Claude'] },
      { id: 'gemini', name: 'Gemini', mono: 'Gm', color: '#7AA2F7', description: 'Google models for generative product features.', match: ['Gemini'] },
    ],
  },
];

export const allSkills = skillCategories.flatMap((c) => c.items.map((s) => ({ ...s, category: c.id, categoryLabel: c.label })));

/** Projects and roles where a skill was actually used. */
export function getSkillUsage(skill) {
  const names = new Set(skill.match || []);
  const slugs = new Set(skill.projects || []);
  const usedProjects = projects.filter((p) => slugs.has(p.slug) || p.tech.some((t) => names.has(t)));
  const usedRoles = experience.filter((e) => (e.tech || []).some((t) => names.has(t)));
  return { projects: usedProjects, roles: usedRoles };
}
