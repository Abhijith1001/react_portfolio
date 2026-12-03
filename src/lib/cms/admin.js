import { ADMIN_ACCESS_GROUP, LIMITS, TABLES, UNIQUE } from './config';
import { getSingleton, listTable } from './content';

/**
 * Write helpers for the admin panel. Every record is public-read; writes are
 * only accepted from admin accounts once the Skapi project's database is frozen.
 */

export const isAdmin = (user) => Number(user?.access_group) >= ADMIN_ACCESS_GROUP;

export const projectUniqueId = (slug) => `devos-project-${slug}`;
export const experienceUniqueId = (id) => `devos-experience-${id}`;

/**
 * Create or update one record.
 * - recordId: update that record (data === undefined keeps its stored data)
 * - otherwise create it in `table` (public), optionally with a unique ID
 * - files: [{ name, file }] are attached under bin[name]
 * - removeFiles: file paths (from record.bin) to delete
 */
export async function saveRecord(cms, { recordId, table, uniqueId, data, files = [], removeFiles = [], onProgress }) {
  const config = recordId
    ? { record_id: recordId }
    : { table: { name: table, access_group: 'public' }, ...(uniqueId ? { unique_id: uniqueId } : {}) };
  if (removeFiles.length) config.remove_bin = removeFiles;
  if (onProgress) config.progress = (e) => onProgress(typeof e?.progress === 'number' ? e.progress : null);
  return cms.postRecord(data, config, files.length ? files : undefined);
}

export const deleteRecord = (cms, recordId) => cms.deleteRecords({ record_id: recordId });

/** Create-or-update for single-document records (profile, resume). */
export async function saveSingleton(cms, kind, { data, files, removeFiles, onProgress }) {
  const existing = await getSingleton(cms, UNIQUE[kind]);
  return saveRecord(cms, {
    recordId: existing?.record_id,
    table: TABLES[kind],
    uniqueId: UNIQUE[kind],
    data,
    files,
    removeFiles,
    onProgress,
  });
}

export const loadSingleton = (cms, kind) => getSingleton(cms, UNIQUE[kind]);
export const loadTable = (cms, kind) => listTable(cms, TABLES[kind]);

/* ------------------------------------------------------------ file checks */

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];

export function checkImage(file) {
  if (!file) return 'Choose a file.';
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a PNG, JPEG, WebP, GIF or AVIF image.';
  if (file.size > LIMITS.imageBytes) return `Images can be at most ${formatBytes(LIMITS.imageBytes)}.`;
  return null;
}

export function checkPdf(file) {
  if (!file) return 'Choose a file.';
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) return 'The resume must be a PDF.';
  if (file.size > LIMITS.resumeBytes) return `The PDF can be at most ${formatBytes(LIMITS.resumeBytes)}.`;
  return null;
}

/** Skapi keeps the original filename in the file path, so keep it short and URL-safe. */
export function cleanFile(file, fallback = 'file') {
  const dot = file.name.lastIndexOf('.');
  const ext = dot > 0 ? file.name.slice(dot).toLowerCase().replace(/[^.a-z0-9]/g, '') : '';
  const base = (dot > 0 ? file.name.slice(0, dot) : file.name)
    .normalize('NFKD')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const name = `${base || fallback}${ext}`;
  return name === file.name ? file : new File([file], name, { type: file.type, lastModified: file.lastModified });
}

export function formatBytes(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const formatDateTime = (ms) =>
  ms ? new Date(ms).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
