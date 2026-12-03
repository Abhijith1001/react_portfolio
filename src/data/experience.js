/**
 * Employment history — verified entries only.
 *
 * Dates use 'YYYY-MM'. Leave a field `null` when it is not confirmed; the UI hides it.
 * Set `pending: true` on an entry whose details are not published yet.
 */
export const experience = [
  {
    id: 'leopard-tech-labs',
    company: 'Leopard Tech Labs',
    // TODO: add the confirmed designation, dates, location and responsibilities.
    role: null,
    location: null,
    start: null,
    end: null,
    summary: null,
    responsibilities: [],
    achievements: [],
    tech: [],
    pending: true,
  },
  {
    id: 'buzcatch',
    company: 'Buzcatch Pvt Ltd',
    role: 'Frontend Developer / Team Lead',
    location: 'Kochi',
    start: '2024-03',
    end: '2025-02',
    summary:
      'Led frontend development and coordinated a team of five developers, owning React and PHP applications from implementation through deployment.',
    responsibilities: [
      'Frontend application development.',
      'React and PHP development.',
      'Team coordination across development work.',
      'Leading a team of five developers.',
      'Performance optimisation.',
      'REST API integration.',
      'Notifications and analytics integration.',
      'Deployment workflows.',
    ],
    // User-reported outcomes. Verify their context before publishing, or set
    // `showReportedMetrics` below to false to hide them.
    achievements: [
      { value: 35, unit: '%', label: 'performance improvement', approx: true },
      { value: 25, unit: '%', label: 'engagement improvement', approx: true },
      { value: 50, unit: '%', label: 'reduction in deployment time', approx: true },
    ],
    achievementsNote: 'Approximate, self-reported outcomes from this role.',
    tech: ['React', 'PHP', 'JavaScript', 'REST APIs'],
    pending: false,
  },
];

export const experienceSettings = {
  showReportedMetrics: true,
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatMonth(ym, full = false) {
  if (!ym) return null;
  const [y, m] = ym.split('-').map(Number);
  return `${(full ? FULL_MONTHS : MONTHS)[m - 1]} ${y}`;
}

/** Inclusive month count between two 'YYYY-MM' values. */
export function monthsBetween(start, end) {
  if (!start || !end) return null;
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  return (ey - sy) * 12 + (em - sm) + 1;
}

export function formatDuration(months) {
  if (!months) return null;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} yr${y > 1 ? 's' : ''}` : null, m ? `${m} mo${m > 1 ? 's' : ''}` : null].filter(Boolean).join(' ');
}
