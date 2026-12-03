import { CMS, TABLES, UNIQUE } from './config';

/*
 * Reading live content from Skapi and turning records into the exact shapes
 * the apps already use (src/data/*). Every field is validated: a record that
 * slipped past the project's write lock can never inject markup, scripts or
 * odd types into the site.
 */

/* ------------------------------------------------------------- sanitizers */

export const str = (v, max = 5000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const strOrNull = (v, max) => str(v, max) || null;
export const strList = (v, max = 400, cap = 60) =>
  (Array.isArray(v) ? v : []).map((x) => str(x, max)).filter(Boolean).slice(0, cap);
const bool = (v) => v === true;
const num = (v, fallback = null) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** Links: only http(s) and mailto. */
export function safeUrl(v) {
  const s = str(v, 2000);
  if (!s) return null;
  if (/^mailto:[^\s]+$/i.test(s)) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

/** Uploaded file URLs: https CDN links, or data URLs in local preview. */
function fileUrl(v) {
  if (typeof v !== 'string') return null;
  if (v.startsWith('data:image/') || v.startsWith('data:application/pdf')) return v;
  // Same-site paths such as /screenshots/shop.png (built-in images in /public).
  if (/^\/(?![/\\])[\w\-./%]+$/.test(v) && !v.includes('..')) return v;
  return safeUrl(v);
}

const color = (v, fallback) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback);
const month = (v) => (typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : null);
export const slugify = (v) =>
  str(v, 120)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
const validSlug = (v) => (typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(v) ? v : null);

/** Files attached to a record under `key`. */
export function filesOf(record, key) {
  const list = record?.bin?.[key];
  return (Array.isArray(list) ? list : [])
    .map((f) => ({ ...f, url: fileUrl(f?.url) }))
    .filter((f) => f.url);
}

/** When admin IDs are configured, ignore anything written by other accounts. */
export function isTrusted(record) {
  if (!CMS.adminIds.length) return true;
  return CMS.adminIds.includes(record?.user_id) || CMS.adminIds.includes(record?.updated_by);
}

/* ------------------------------------------------------------ normalizers */

export const PROJECT_MOCKUPS = ['commerce', 'enterprise', 'mobile', 'reader', 'desktop', 'event'];

export function normalizeProject(raw, record = null) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const slug = validSlug(d.slug);
  if (!slug) return null;
  const meta = d.screenshotMeta && typeof d.screenshotMeta === 'object' ? d.screenshotMeta : {};
  const title = str(d.title, 160) || slug;
  const linked = (Array.isArray(d.screenshots) ? d.screenshots : [])
    .map((s) => ({ src: fileUrl(s?.src), alt: str(s?.alt, 200) || `${title} screenshot`, caption: strOrNull(s?.caption, 300) }))
    .filter((s) => s.src);
  // Captions for uploaded screenshots are keyed by file name (unique per upload).
  const metaOf = (f) => (meta[f.filename] && typeof meta[f.filename] === 'object' ? meta[f.filename] : {});
  const uploaded = filesOf(record, 'screenshots').map((f, i) => ({
    src: f.url,
    alt: str(metaOf(f).alt, 200) || `${title} screenshot ${i + 1}`,
    caption: strOrNull(metaOf(f).caption, 300),
    path: f.path,
    filename: f.filename,
  }));
  const arch = d.architecture && typeof d.architecture === 'object' ? d.architecture : {};

  return {
    slug,
    order: num(d.order, 100),
    title,
    subtitle: str(d.subtitle, 200),
    category: str(d.category, 160),
    group: str(d.group, 60) || 'Web',
    stage: strOrNull(d.stage, 60),
    accent: color(d.accent, '#3B82F6'),
    mockup: PROJECT_MOCKUPS.includes(d.mockup) ? d.mockup : 'commerce',
    summary: str(d.summary, 600),
    links: { live: safeUrl(d.links?.live), github: safeUrl(d.links?.github) },
    tech: strList(d.tech, 60, 40),
    techNote: strOrNull(d.techNote, 400),
    overview: str(d.overview),
    problem: str(d.problem),
    solution: str(d.solution),
    contributions: strList(d.contributions, 600, 30),
    features: (Array.isArray(d.features) ? d.features : [])
      .map((f) => ({ title: str(f?.title, 160), detail: str(f?.detail, 600), ...(bool(f?.planned) ? { planned: true } : {}) }))
      .filter((f) => f.title)
      .slice(0, 40),
    architecture: {
      summary: str(arch.summary, 2000),
      layers: (Array.isArray(arch.layers) ? arch.layers : [])
        .map((l) => ({ name: str(l?.name, 80), items: strList(l?.items, 120, 20) }))
        .filter((l) => l.name)
        .slice(0, 12),
      note: strOrNull(arch.note, 600),
      lab: bool(arch.lab),
    },
    challenges: (Array.isArray(d.challenges) ? d.challenges : [])
      .map((c) => ({ challenge: str(c?.challenge, 200), detail: str(c?.detail, 1200), approach: str(c?.approach, 1200) }))
      .filter((c) => c.challenge)
      .slice(0, 20),
    screenshots: [...linked, ...uploaded],
  };
}

export function normalizeExperience(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const id = validSlug(d.id);
  const company = str(d.company, 160);
  if (!id || !company) return null;
  return {
    id,
    order: num(d.order, null),
    company,
    role: strOrNull(d.role, 160),
    location: strOrNull(d.location, 120),
    start: month(d.start),
    end: month(d.end),
    summary: strOrNull(d.summary, 2000),
    responsibilities: strList(d.responsibilities, 400, 30),
    achievements: (Array.isArray(d.achievements) ? d.achievements : [])
      .map((a) => ({ value: num(a?.value), unit: str(a?.unit, 12), label: str(a?.label, 120), approx: bool(a?.approx) }))
      .filter((a) => a.value !== null && a.label)
      .slice(0, 8),
    achievementsNote: strOrNull(d.achievementsNote, 300),
    tech: strList(d.tech, 60, 30),
    pending: bool(d.pending),
  };
}

export function normalizePost(record) {
  const d = record?.data && typeof record.data === 'object' ? record.data : {};
  const title = str(d.title, 200);
  const slug = validSlug(d.slug) || slugify(title);
  if (!title || !slug) return null;
  const body = str(d.body, 100000);
  const words = body ? body.split(/\s+/).filter(Boolean).length : 0;
  const cover = filesOf(record, 'cover')[0] || null;
  return {
    id: record.record_id,
    slug,
    title,
    excerpt: str(d.excerpt, 400),
    body,
    tags: strList(d.tags, 40, 12),
    status: d.status === 'published' ? 'published' : 'draft',
    publishedAt: num(d.publishedAt, record.uploaded || null),
    updated: num(record.updated, null),
    readingMinutes: Math.max(1, Math.round(words / 220)),
    cover: cover ? { src: cover.url, alt: str(d.coverAlt, 200) || title, path: cover.path } : null,
  };
}

/** Profile fields the admin panel can override. */
export const PROFILE_FIELDS = ['name', 'initials', 'role', 'tagline', 'headline', 'subheading', 'location', 'availability', 'careerSummary'];
const OPTIONAL_PROFILE_FIELDS = ['name', 'initials', 'location', 'availability'];

export function normalizeProfile(record) {
  const d = record?.data && typeof record.data === 'object' ? record.data : {};
  const out = {};
  for (const key of PROFILE_FIELDS) {
    if (typeof d[key] !== 'string') continue;
    const value = str(d[key], key === 'careerSummary' ? 2000 : 400);
    // Optional fields can be cleared; the rest fall back to the built-in text when left empty.
    if (value) out[key] = value;
    else if (OPTIONAL_PROFILE_FIELDS.includes(key)) out[key] = null;
  }
  if (typeof d.email === 'string') out.email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) ? d.email.trim() : null;
  if (typeof d.linkedin === 'string') out.linkedin = safeUrl(d.linkedin);
  if (Array.isArray(d.intro)) out.intro = strList(d.intro, 2000, 8);
  if (d.github && typeof d.github === 'object') {
    const username = str(d.github.username, 60);
    out.github = username ? { username, url: safeUrl(d.github.url) || `https://github.com/${username}` } : null;
  }
  const avatar = filesOf(record, 'avatar')[0];
  if (avatar) out.avatar = avatar.url;
  else if (d.removeAvatar === true) out.avatar = null;
  return out;
}

export function normalizeResume(record) {
  const file = filesOf(record, 'file')[0];
  if (!file) return null;
  return {
    url: file.url,
    fileName: str(record.data?.fileName, 120) || file.filename || 'resume.pdf',
    size: num(file.size, null),
    updated: num(record.updated, null),
    source: 'live',
    path: file.path,
  };
}

/* ----------------------------------------------------------------- merges */

const byOrder = (a, b) => (a.order ?? 100) - (b.order ?? 100);

/** Live project records replace built-in ones with the same slug; `hidden` removes one. */
export function mergeProjects(base, overlays) {
  const bySlug = new Map(overlays.map((o) => [o.slug, o]));
  const out = [];
  for (const p of base) {
    const o = bySlug.get(p.slug);
    if (!o) {
      out.push(p);
      continue;
    }
    bySlug.delete(p.slug);
    if (!o.hidden) out.push({ ...p, ...o.project });
  }
  for (const o of bySlug.values()) if (!o.hidden) out.push(o.project);
  return out.sort(byOrder);
}

/** Live experience records replace built-in ones with the same id; `hidden` removes one. */
export function mergeExperience(base, overlays) {
  const byId = new Map(overlays.map((o) => [o.id, o]));
  const out = base.map((e, i) => ({ ...e, order: e.order ?? i * 10 }));
  const merged = [];
  for (const e of out) {
    const o = byId.get(e.id);
    if (!o) {
      merged.push(e);
      continue;
    }
    byId.delete(e.id);
    if (!o.hidden) merged.push({ ...e, ...o.entry, order: o.entry.order ?? e.order });
  }
  for (const o of byId.values()) if (!o.hidden) merged.push({ ...o.entry, order: o.entry.order ?? -1 });
  return merged.sort((a, b) => a.order - b.order);
}

/* ---------------------------------------------------------------- reading */

/** Every record of a public table (paged). Missing tables resolve to []. */
export async function listTable(cms, name, { max = 1000 } = {}) {
  const out = [];
  let more = false;
  for (let page = 0; page < 20 && out.length < max; page++) {
    const res = await cms.getRecords({ table: { name, access_group: 'public' } }, { limit: 100, fetchMore: more, ascending: false });
    out.push(...(res?.list || []));
    if (!res || res.endOfList || !res.list?.length) break;
    more = true;
  }
  return out;
}

export async function getSingleton(cms, uniqueId) {
  try {
    const res = await cms.getRecords({ unique_id: uniqueId });
    return res?.list?.[0] || null;
  } catch (error) {
    if (error?.code === 'NOT_EXISTS' || /not exist/i.test(error?.message || '')) return null;
    throw error;
  }
}

export function projectOverlay(record) {
  const d = record?.data && typeof record.data === 'object' ? record.data : {};
  const project = normalizeProject(d, record);
  return project ? { slug: project.slug, hidden: bool(d.hidden), project, recordId: record.record_id } : null;
}

export function experienceOverlay(record) {
  const d = record?.data && typeof record.data === 'object' ? record.data : {};
  const entry = normalizeExperience(d);
  return entry ? { id: entry.id, hidden: bool(d.hidden), entry, recordId: record.record_id } : null;
}

/**
 * Everything the public site shows from Skapi. Each part fails independently,
 * so one missing table never hides the rest.
 */
export async function fetchPublicContent(cms) {
  const settle = (p) => p.then((value) => ({ value }), (error) => ({ error }));
  const [profile, resume, posts, projects, experience] = await Promise.all([
    settle(getSingleton(cms, UNIQUE.profile)),
    settle(getSingleton(cms, UNIQUE.resume)),
    settle(listTable(cms, TABLES.posts)),
    settle(listTable(cms, TABLES.projects)),
    settle(listTable(cms, TABLES.experience)),
  ]);
  const errors = [profile, resume, posts, projects, experience].map((r) => r.error).filter(Boolean);
  const trusted = (r) => r && isTrusted(r);
  const now = Date.now();

  return {
    errors,
    profile: trusted(profile.value) ? normalizeProfile(profile.value) : null,
    resume: trusted(resume.value) ? normalizeResume(resume.value) : null,
    posts: (posts.value || [])
      .filter(trusted)
      .map(normalizePost)
      .filter((p) => p && p.status === 'published' && (p.publishedAt ?? 0) <= now)
      .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0)),
    projects: (projects.value || []).filter(trusted).map(projectOverlay).filter(Boolean),
    experience: (experience.value || []).filter(trusted).map(experienceOverlay).filter(Boolean),
  };
}
