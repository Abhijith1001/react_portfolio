'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Loader2, Plus, Save } from 'lucide-react';
import { TABLES } from '@/lib/cms/config';
import { cmsErrorMessage } from '@/lib/cms/client';
import { filesOf, normalizePost, slugify } from '@/lib/cms/content';
import { checkImage, cleanFile, deleteRecord, formatDateTime, loadTable, saveRecord } from '@/lib/cms/admin';
import { cn } from '@/lib/utils';
import Markdown from '@/components/shared/Markdown';
import { Badge, ConfirmButton, FilePick, ListInput, Panel, Select, Status, Text, Thumb, useAction, useUnsavedWarning } from './fields';

/* ---------------------------------------------------------------- helpers */

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (ms) => {
  if (!ms) return '';
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v) => {
  const t = v ? new Date(v).getTime() : NaN;
  return Number.isFinite(t) ? t : null;
};

function toForm(record) {
  const d = record?.data && typeof record.data === 'object' ? record.data : {};
  return {
    title: d.title || '',
    slug: d.slug || '',
    excerpt: d.excerpt || '',
    body: d.body || '',
    tags: Array.isArray(d.tags) ? d.tags : [],
    status: d.status === 'published' ? 'published' : 'draft',
    publishedAt: typeof d.publishedAt === 'number' ? d.publishedAt : null,
    coverAlt: d.coverAlt || '',
  };
}

function postState(post) {
  if (!post) return { label: 'Invalid', tone: 'red' };
  if (post.status !== 'published') return { label: 'Draft', tone: 'muted' };
  if ((post.publishedAt ?? 0) > Date.now()) return { label: 'Scheduled', tone: 'amber' };
  return { label: 'Published', tone: 'green' };
}

/* ----------------------------------------------------------------- editor */

function PostEditor({ cms, record, others, onSaved, onDeleted, onClose, setDirty }) {
  const initial = useMemo(() => toForm(record), [record]);
  const [form, setForm] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [tab, setTab] = useState('write');
  const [newCover, setNewCover] = useState(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [errors, setErrors] = useState({});
  const { status, busy, run } = useAction();

  const existingCover = filesOf(record, 'cover')[0] || null;
  const coverPreview = useMemo(() => (newCover ? URL.createObjectURL(newCover) : null), [newCover]);
  useEffect(() => () => coverPreview && URL.revokeObjectURL(coverPreview), [coverPreview]);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || Boolean(newCover) || removeCover;
  useUnsavedWarning(dirty);
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setTitle = (title) => set(slugTouched ? { title } : { title, slug: slugify(title) });

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'A title is required.';
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(form.slug)) e.slug = 'Use lowercase letters, numbers and dashes.';
    else if (others.some((p) => p.slug === form.slug)) e.slug = 'Another post already uses this slug.';
    if (!form.body.trim()) e.body = 'Write something first.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const save = async (nextStatus) => {
    if (!validate()) return;
    const statusValue = nextStatus || form.status;
    const data = {
      ...form,
      title: form.title.trim(),
      excerpt: form.excerpt.trim(),
      status: statusValue,
      publishedAt: statusValue === 'published' ? form.publishedAt ?? Date.now() : form.publishedAt,
    };
    const files = newCover ? [{ name: 'cover', file: cleanFile(newCover, 'cover') }] : [];
    const removeFiles = existingCover && (newCover || removeCover) ? [existingCover.path] : [];
    const { ok, result } = await run(
      'Saving…',
      (progress) =>
        saveRecord(cms, {
          recordId: record?.record_id,
          table: TABLES.posts,
          data,
          files,
          removeFiles,
          onProgress: files.length ? (p) => progress(p === null ? 'Uploading…' : `Uploading cover… ${Math.round(p)}%`) : undefined,
        }),
      statusValue === 'published' ? 'Saved and published.' : 'Draft saved.',
    );
    if (ok) {
      setNewCover(null);
      setRemoveCover(false);
      setForm(toForm(result));
      setSlugTouched(true);
      onSaved(result);
    }
  };

  const remove = async () => {
    const { ok } = await run('Deleting…', () => deleteRecord(cms, record.record_id));
    if (ok) onDeleted(record.record_id);
  };

  const shownCover = coverPreview || (!removeCover && existingCover?.url) || null;
  const isPublished = form.status === 'published';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (dirty && !window.confirm('Discard unsaved changes to this post?')) return;
            onClose();
          }}
          className="-ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted hover:bg-white/[0.06] hover:text-ink">
          <ArrowLeft size={15} /> All posts
        </button>
        <h1 className="mr-auto text-lg font-semibold">{record ? 'Edit post' : 'New post'}</h1>
        {dirty ? <Badge tone="amber">Unsaved changes</Badge> : null}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Panel>
            <div className="space-y-4">
              <Text label="Title" value={form.title} onChange={setTitle} error={errors.title} maxLength={200} />
              <Text
                label="Slug"
                hint="Used to link to the post. Lowercase letters, numbers and dashes."
                value={form.slug}
                onChange={(v) => {
                  setSlugTouched(true);
                  set({ slug: v.toLowerCase().replace(/[^a-z0-9-]/g, '-') });
                }}
                error={errors.slug}
                mono
                maxLength={80}
              />
              <Text label="Excerpt" hint="One or two sentences shown in the post list." value={form.excerpt} onChange={(v) => set({ excerpt: v })} multiline rows={2} maxLength={400} />
            </div>
          </Panel>

          <Panel
            title="Body"
            actions={
              <div role="tablist" aria-label="Editor mode" className="flex rounded-lg border border-line p-0.5">
                {['write', 'preview'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={cn('rounded-md px-2.5 py-1 text-xs capitalize', tab === t ? 'bg-primary/25 text-ink' : 'text-muted hover:text-ink')}
                  >
                    {t}
                  </button>
                ))}
              </div>
            }
          >
            {tab === 'write' ? (
              <Text
                aria-label="Post body (Markdown)"
                value={form.body}
                onChange={(v) => set({ body: v })}
                error={errors.body}
                hint="Markdown: # Heading, **bold**, *italic*, `code`, ```code blocks```, [link](https://…), ![image](https://…), - lists, > quotes, ---"
                multiline
                rows={20}
                mono
                maxLength={100000}
              />
            ) : (
              <div className="min-h-[300px] rounded-lg border border-line bg-void/40 p-5">
                {form.body.trim() ? <Markdown source={form.body} /> : <p className="text-sm text-muted">Nothing to preview yet.</p>}
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Publishing">
            <div className="space-y-3.5">
              <Select
                label="Status"
                value={form.status}
                onChange={(v) => set({ status: v })}
                options={[
                  { value: 'draft', label: 'Draft (hidden)' },
                  { value: 'published', label: 'Published' },
                ]}
              />
              <Text
                label="Publish date"
                type="datetime-local"
                hint={isPublished ? 'A future date schedules the post. Empty means now.' : 'Optional. Set when the post is published.'}
                value={toLocalInput(form.publishedAt)}
                onChange={(v) => set({ publishedAt: fromLocalInput(v) })}
              />
              <ListInput label="Tags" separator="," value={form.tags} onChange={(tags) => set({ tags: tags.map((t) => t.replace(/^#/, '').toLowerCase()).slice(0, 12) })} placeholder="nextjs, performance" />
              {record ? (
                <p className="text-[11.5px] text-muted">
                  Created {formatDateTime(record.uploaded)} · updated {formatDateTime(record.updated)}
                </p>
              ) : null}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => save()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8] disabled:opacity-50"
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
              </button>
              {!isPublished ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save('published')}
                  className="rounded-lg border border-emerald-400/40 px-3 py-2 text-sm text-emerald-200 hover:bg-emerald-400/10 disabled:opacity-50"
                >
                  Publish
                </button>
              ) : null}
            </div>
            <Status state={status} className="mt-3" />
          </Panel>

          <Panel title="Cover image" description="Optional. Shown above the post and in the list.">
            {shownCover ? (
              <Thumb
                src={shownCover}
                alt={form.coverAlt}
                className="mb-3 aspect-[2/1]"
                onRemove={() => {
                  if (newCover) setNewCover(null);
                  else setRemoveCover(true);
                }}
              />
            ) : null}
            <FilePick label={shownCover ? 'Replace image' : 'Upload image'} accept="image/*" check={checkImage} onFile={(f) => { setNewCover(f); setRemoveCover(false); }} disabled={busy} />
            <Text className="mt-3" label="Alt text" hint="Describe the image for screen readers." value={form.coverAlt} onChange={(v) => set({ coverAlt: v })} maxLength={200} />
          </Panel>

          {record ? (
            <Panel title="Danger zone">
              <ConfirmButton label="Delete post" onConfirm={remove} disabled={busy} />
            </Panel>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- list */

export default function PostsSection({ cms, setDirty }) {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | record_id
  const [session, setSession] = useState(0);
  const open = (id) => {
    setSession((n) => n + 1);
    setEditing(id);
  };

  useEffect(() => {
    let alive = true;
    loadTable(cms, 'posts').then(
      (list) => alive && setRecords(list),
      (err) => alive && setError(cmsErrorMessage(err)),
    );
    return () => {
      alive = false;
    };
  }, [cms]);

  const posts = useMemo(
    () =>
      (records || [])
        .map((r) => ({ record: r, post: normalizePost(r) }))
        .sort((a, b) => (b.post?.publishedAt ?? b.record.updated ?? 0) - (a.post?.publishedAt ?? a.record.updated ?? 0)),
    [records],
  );

  const close = () => {
    setDirty(false);
    setEditing(null);
  };

  if (editing) {
    const record = editing === 'new' ? null : records.find((r) => r.record_id === editing) || null;
    return (
      <PostEditor
        key={session}
        cms={cms}
        record={record}
        others={posts.filter((p) => p.post && p.record.record_id !== record?.record_id).map((p) => p.post)}
        setDirty={setDirty}
        onClose={close}
        onSaved={(saved) => {
          setRecords((list) => [saved, ...(list || []).filter((r) => r.record_id !== saved.record_id)]);
          setDirty(false);
          setEditing(saved.record_id);
        }}
        onDeleted={(id) => {
          setRecords((list) => (list || []).filter((r) => r.record_id !== id));
          close();
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Blog posts</h1>
          <p className="mt-1 text-sm text-muted">The Blog app appears on the desktop once at least one post is published.</p>
        </div>
        <button
          type="button"
          onClick={() => open('new')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8]"
        >
          <Plus size={15} /> New post
        </button>
      </div>

      {error ? <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      {!records && !error ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={14} className="animate-spin" /> Loading posts…
        </p>
      ) : records && !records.length ? (
        <Panel>
          <p className="text-sm text-muted">No posts yet. Write the first one.</p>
        </Panel>
      ) : (
        <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-line bg-surface/50">
          {posts.map(({ record, post }) => {
            const state = postState(post);
            return (
              <li key={record.record_id}>
                <button type="button" onClick={() => open(record.record_id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{post?.title || record.data?.title || 'Untitled'}</span>
                    <span className="block truncate font-mono text-[11px] text-muted">
                      /{post?.slug || '—'} · {post?.publishedAt ? formatDateTime(post.publishedAt) : `updated ${formatDateTime(record.updated)}`}
                    </span>
                  </span>
                  <Badge tone={state.tone}>{state.label}</Badge>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
