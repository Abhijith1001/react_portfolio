'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Loader2, Plus, Save } from 'lucide-react';
import { projects as baseProjects } from '@/data/projects';
import { LIMITS, TABLES } from '@/lib/cms/config';
import { cmsErrorMessage } from '@/lib/cms/client';
import { PROJECT_MOCKUPS, normalizeProject, slugify } from '@/lib/cms/content';
import { checkImage, deleteRecord, formatDateTime, loadTable, projectUniqueId, saveRecord } from '@/lib/cms/admin';
import { Badge, ConfirmButton, FilePick, ListInput, NumberInput, Panel, Repeater, Select, Status, Text, Thumb, Toggle, useAction, useUnsavedWarning } from './fields';

/* ---------------------------------------------------------------- helpers */

const clone = (v) => JSON.parse(JSON.stringify(v));

function blankProject(order) {
  return {
    slug: '',
    order,
    title: '',
    subtitle: '',
    category: '',
    group: 'Web',
    stage: null,
    accent: '#3B82F6',
    mockup: 'commerce',
    summary: '',
    links: { live: null, github: null },
    tech: [],
    techNote: null,
    overview: '',
    problem: '',
    solution: '',
    contributions: [],
    features: [],
    architecture: { summary: '', layers: [], note: null, lab: false },
    challenges: [],
    screenshots: [],
  };
}

/** The editable form: the full project plus `hidden`, with uploaded screenshots split out. */
function toForm(base, record) {
  const live = record ? normalizeProject(record.data, record) : null;
  const project = clone({ ...(base || {}), ...(live || {}) });
  const all = project.screenshots || [];
  return {
    project: { ...project, screenshots: all.filter((s) => !s.path).map(({ src, alt, caption }) => ({ src, alt, caption: caption || '' })) },
    uploaded: all.filter((s) => s.path).map(({ src, alt, caption, path, filename }) => ({ src, alt, caption: caption || '', path, filename })),
    hidden: Boolean(record?.data?.hidden),
  };
}

const uniqueShotName = (file, i) => {
  const ext = (file.name.match(/\.[a-z0-9]+$/i)?.[0] || '.png').toLowerCase();
  return `shot-${Date.now().toString(36)}-${i}${ext}`;
};

/* ----------------------------------------------------------------- editor */

function ProjectEditor({ cms, entry, takenSlugs, nextOrder, onSaved, onDeleted, onClose, setDirty }) {
  const { base, record } = entry;
  const initial = useMemo(() => (base || record ? toForm(base, record) : { project: blankProject(nextOrder), uploaded: [], hidden: false }), [base, record, nextOrder]);
  const [form, setForm] = useState(initial);
  const [pending, setPending] = useState([]); // [{ file, preview, alt, caption }]
  const [removed, setRemoved] = useState([]); // uploaded file paths to delete
  const [errors, setErrors] = useState({});
  const { status, busy, run } = useAction();
  const isNew = !base && !record;

  // Object URLs for not-yet-uploaded previews are released when they are dropped or on unmount.
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  useEffect(() => () => pendingRef.current.forEach((s) => URL.revokeObjectURL(s.preview)), []);
  const dropPending = (index) =>
    setPending((list) => {
      if (list[index]) URL.revokeObjectURL(list[index].preview);
      return list.filter((_, j) => j !== index);
    });

  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || pending.length > 0 || removed.length > 0;
  useUnsavedWarning(dirty);
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  const p = form.project;
  const set = (patch) => setForm((f) => ({ ...f, project: { ...f.project, ...patch } }));
  const setArch = (patch) => set({ architecture: { ...p.architecture, ...patch } });
  const keptUploads = form.uploaded.filter((u) => !removed.includes(u.path));
  const totalUploads = keptUploads.length + pending.length;

  const validate = () => {
    const e = {};
    if (!p.title.trim()) e.title = 'A title is required.';
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(p.slug)) e.slug = 'Use lowercase letters, numbers and dashes.';
    else if (isNew && takenSlugs.includes(p.slug)) e.slug = 'Another project already uses this slug.';
    for (const [key, label] of [
      ['live', 'Live site'],
      ['github', 'Repository'],
    ]) {
      const v = p.links[key];
      if (v && !/^https?:\/\/\S+$/i.test(v)) e[key] = `${label} must start with https://`;
    }
    setErrors(e);
    return !Object.keys(e).length;
  };

  const save = async () => {
    if (!validate()) return;
    const files = pending.map((s, i) => ({ name: 'screenshots', file: new File([s.file], uniqueShotName(s.file, i), { type: s.file.type }) }));
    const screenshotMeta = {};
    keptUploads.forEach((u) => (screenshotMeta[u.filename] = { alt: u.alt, caption: u.caption }));
    files.forEach((f, i) => (screenshotMeta[f.file.name] = { alt: pending[i].alt, caption: pending[i].caption }));
    const { slugTouched, ...project } = p;
    const data = {
      ...project,
      title: p.title.trim(),
      links: { live: p.links.live || null, github: p.links.github || null },
      stage: p.stage || null,
      techNote: p.techNote || null,
      architecture: { ...p.architecture, note: p.architecture.note || null },
      screenshots: p.screenshots.filter((s) => s.src),
      screenshotMeta,
      hidden: form.hidden,
    };
    const { ok, result } = await run(
      'Saving…',
      (progress) =>
        saveRecord(cms, {
          recordId: record?.record_id,
          table: TABLES.projects,
          uniqueId: projectUniqueId(p.slug),
          data,
          files,
          removeFiles: removed,
          onProgress: files.length ? (pct) => progress(pct === null ? 'Uploading…' : `Uploading screenshots… ${Math.round(pct)}%`) : undefined,
        }),
      'Saved. Visitors see the change the next time they open the site.',
    );
    if (ok) {
      pending.forEach((s) => URL.revokeObjectURL(s.preview));
      setPending([]);
      setRemoved([]);
      setForm(toForm(base, result));
      onSaved(result);
    }
  };

  const remove = async () => {
    const { ok } = await run(base ? 'Reverting…' : 'Deleting…', () => deleteRecord(cms, record.record_id));
    if (ok) onDeleted(record.record_id);
  };

  const addFiles = (files) => {
    const room = LIMITS.screenshots - totalUploads;
    setPending((list) => [...list, ...files.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file), alt: '', caption: '' }))]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (dirty && !window.confirm('Discard unsaved changes to this project?')) return;
            onClose();
          }}
          className="-ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted hover:bg-white/[0.06] hover:text-ink"
        >
          <ArrowLeft size={15} /> All projects
        </button>
        <h1 className="mr-auto truncate text-lg font-semibold">{isNew ? 'New project' : p.title || p.slug}</h1>
        {base ? <Badge tone="blue">Built-in</Badge> : <Badge tone="green">Added here</Badge>}
        {record ? <Badge tone="muted">Saved {formatDateTime(record.updated)}</Badge> : null}
        {dirty ? <Badge tone="amber">Unsaved changes</Badge> : null}
      </div>

      <Panel title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Text label="Title" value={p.title} onChange={(title) => set(isNew && !p.slugTouched ? { title, slug: slugify(title) } : { title })} error={errors.title} maxLength={160} />
          <Text
            label="Slug"
            hint={isNew ? 'Lowercase letters, numbers and dashes. Cannot be changed after saving.' : 'Fixed once created.'}
            value={p.slug}
            onChange={(v) => set({ slug: v.toLowerCase().replace(/[^a-z0-9-]/g, '-'), slugTouched: true })}
            disabled={!isNew}
            error={errors.slug}
            mono
            maxLength={80}
          />
          <Text label="Subtitle" value={p.subtitle} onChange={(v) => set({ subtitle: v })} maxLength={200} />
          <Text label="Category" hint="e.g. E-commerce platform" value={p.category} onChange={(v) => set({ category: v })} maxLength={160} />
          <Text label="Group" hint="Filter tab in the Projects app, e.g. Web, Mobile." value={p.group} onChange={(v) => set({ group: v })} maxLength={60} />
          <Text label="Stage" hint="Optional, e.g. In development." value={p.stage || ''} onChange={(v) => set({ stage: v })} maxLength={60} />
          <NumberInput label="Order" hint="Lower numbers come first." value={p.order} onChange={(v) => set({ order: v ?? 100 })} />
          <div className="grid grid-cols-[1fr_auto] items-end gap-3">
            <Select label="Mockup style" hint="Shown when there are no screenshots." value={p.mockup} onChange={(v) => set({ mockup: v })} options={PROJECT_MOCKUPS.map((m) => ({ value: m, label: m }))} />
            <label className="mb-[22px] flex flex-col items-center gap-1 text-[11px] text-muted">
              Accent
              <input type="color" value={p.accent} onChange={(e) => set({ accent: e.target.value.toUpperCase() })} className="h-9 w-12 cursor-pointer rounded-md border border-line bg-transparent" />
            </label>
          </div>
          <Text className="sm:col-span-2" label="Summary" hint="One or two sentences for the project card." value={p.summary} onChange={(v) => set({ summary: v })} multiline rows={2} maxLength={600} />
          <Text label="Live site" placeholder="https://" value={p.links.live || ''} onChange={(v) => set({ links: { ...p.links, live: v.trim() } })} error={errors.live} />
          <Text label="Repository" placeholder="https://github.com/…" value={p.links.github || ''} onChange={(v) => set({ links: { ...p.links, github: v.trim() } })} error={errors.github} />
        </div>
        <Toggle className="mt-4" label="Hide this project on the site" hint="Keeps the record but removes the project from every list." checked={form.hidden} onChange={(hidden) => setForm((f) => ({ ...f, hidden }))} />
      </Panel>

      <Panel title="Case study" description="Sections left empty are hidden on the site.">
        <div className="space-y-4">
          <Text label="Overview" value={p.overview} onChange={(v) => set({ overview: v })} multiline rows={4} />
          <div className="grid gap-4 lg:grid-cols-2">
            <Text label="The problem" value={p.problem} onChange={(v) => set({ problem: v })} multiline rows={4} />
            <Text label="The solution" value={p.solution} onChange={(v) => set({ solution: v })} multiline rows={4} />
          </div>
          <ListInput label="My role and contributions" value={p.contributions} onChange={(v) => set({ contributions: v })} rows={5} />
          <Repeater
            label="Key features"
            items={p.features}
            onChange={(features) => set({ features })}
            create={() => ({ title: '', detail: '' })}
            addLabel="Add feature"
            itemLabel={(f, i) => f.title || `Feature ${i + 1}`}
            render={(f, update) => (
              <div className="grid gap-3">
                <Text label="Title" value={f.title} onChange={(title) => update({ title })} maxLength={160} />
                <Text label="Detail" value={f.detail} onChange={(detail) => update({ detail })} multiline rows={2} maxLength={600} />
                <Toggle label="Planned (not built yet)" checked={f.planned} onChange={(planned) => update({ planned })} />
              </div>
            )}
          />
        </div>
      </Panel>

      <Panel title="Technology">
        <div className="grid gap-4">
          <ListInput label="Tech stack" separator="," value={p.tech} onChange={(tech) => set({ tech })} placeholder="Next.js, Node.js, PostgreSQL" />
          <Text label="Stack note" hint="Optional caveat shown under the stack." value={p.techNote || ''} onChange={(v) => set({ techNote: v })} maxLength={400} />
          <Text label="Architecture summary" value={p.architecture.summary} onChange={(v) => setArch({ summary: v })} multiline rows={3} maxLength={2000} />
          <Repeater
            label="Architecture layers"
            items={p.architecture.layers}
            onChange={(layers) => setArch({ layers })}
            create={() => ({ name: '', items: [] })}
            addLabel="Add layer"
            itemLabel={(l, i) => l.name || `Layer ${i + 1}`}
            render={(l, update) => (
              <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                <Text label="Layer" value={l.name} onChange={(name) => update({ name })} placeholder="Frontend" maxLength={80} />
                <ListInput label="Parts" separator="," value={l.items} onChange={(items) => update({ items })} placeholder="Next.js, Tailwind" />
              </div>
            )}
          />
          <Text label="Architecture note" value={p.architecture.note || ''} onChange={(v) => setArch({ note: v })} maxLength={600} />
          {base?.architecture?.lab ? <Toggle label="Link to the Architecture Lab" checked={p.architecture.lab} onChange={(lab) => setArch({ lab })} /> : null}
        </div>
      </Panel>

      <Panel title="Challenges">
        <Repeater
          items={p.challenges}
          onChange={(challenges) => set({ challenges })}
          create={() => ({ challenge: '', detail: '', approach: '' })}
          addLabel="Add challenge"
          itemLabel={(c, i) => c.challenge || `Challenge ${i + 1}`}
          render={(c, update) => (
            <div className="grid gap-3">
              <Text label="Challenge" value={c.challenge} onChange={(challenge) => update({ challenge })} maxLength={200} />
              <div className="grid gap-3 lg:grid-cols-2">
                <Text label="Detail" value={c.detail} onChange={(detail) => update({ detail })} multiline rows={3} maxLength={1200} />
                <Text label="Approach" value={c.approach} onChange={(approach) => update({ approach })} multiline rows={3} maxLength={1200} />
              </div>
            </div>
          )}
        />
      </Panel>

      <Panel title="Screenshots" description={`Uploaded images are public. Up to ${LIMITS.screenshots} uploads, 5 MB each. The first image is the project's hero.`}>
        {p.screenshots.length ? (
          <div className="mb-4">
            <Repeater
              label="Linked images"
              hint="Images from /public or another https address."
              items={p.screenshots}
              onChange={(screenshots) => set({ screenshots })}
              create={() => ({ src: '', alt: '', caption: '' })}
              addLabel="Add image link"
              render={(s, update) => (
                <div className="grid gap-3 sm:grid-cols-[96px_1fr]">
                  {s.src ? <Thumb src={s.src} alt={s.alt} className="aspect-video" /> : <div className="aspect-video rounded-lg border border-dashed border-line" />}
                  <div className="grid gap-2">
                    <Text value={s.src} onChange={(src) => update({ src: src.trim() })} placeholder="/screenshots/home.png or https://…" mono />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Text value={s.alt} onChange={(alt) => update({ alt })} placeholder="Alt text" maxLength={200} />
                      <Text value={s.caption} onChange={(caption) => update({ caption })} placeholder="Caption (optional)" maxLength={300} />
                    </div>
                  </div>
                </div>
              )}
            />
          </div>
        ) : null}

        {keptUploads.length || pending.length ? (
          <ul className="mb-4 grid gap-3">
            {[...keptUploads.map((u) => ({ ...u, kind: 'uploaded' })), ...pending.map((s, i) => ({ ...s, src: s.preview, kind: 'pending', index: i }))].map((s) => (
              <li key={s.path || s.preview} className="grid gap-3 rounded-xl border border-line bg-white/[0.02] p-3 sm:grid-cols-[120px_1fr]">
                <Thumb
                  src={s.src}
                  alt={s.alt}
                  className="aspect-video"
                  onRemove={() =>
                    s.kind === 'uploaded' ? setRemoved((r) => [...r, s.path]) : dropPending(s.index)
                  }
                />
                <div className="grid gap-2">
                  {s.kind === 'pending' ? <Badge tone="amber">Uploads when you save</Badge> : null}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Text
                      value={s.alt}
                      placeholder="Alt text"
                      maxLength={200}
                      onChange={(alt) =>
                        s.kind === 'uploaded'
                          ? setForm((f) => ({ ...f, uploaded: f.uploaded.map((u) => (u.path === s.path ? { ...u, alt } : u)) }))
                          : setPending((list) => list.map((x, j) => (j === s.index ? { ...x, alt } : x)))
                      }
                    />
                    <Text
                      value={s.caption}
                      placeholder="Caption (optional)"
                      maxLength={300}
                      onChange={(caption) =>
                        s.kind === 'uploaded'
                          ? setForm((f) => ({ ...f, uploaded: f.uploaded.map((u) => (u.path === s.path ? { ...u, caption } : u)) }))
                          : setPending((list) => list.map((x, j) => (j === s.index ? { ...x, caption } : x)))
                      }
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <FilePick label="Upload screenshots" accept="image/*" multiple check={checkImage} onFile={addFiles} disabled={busy || totalUploads >= LIMITS.screenshots} />
          {!p.screenshots.length ? (
            <button
              type="button"
              onClick={() => set({ screenshots: [{ src: '', alt: '', caption: '' }] })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-line-strong px-3 py-1.5 text-xs text-muted hover:border-electric/50 hover:text-ink"
            >
              <Plus size={13} /> Link an image instead
            </button>
          ) : null}
        </div>
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-navy/95 px-4 py-3 backdrop-blur">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8] disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save project
        </button>
        <Status state={status} className="mr-auto" />
        {record ? (
          <ConfirmButton
            label={base ? 'Revert to built-in' : 'Delete project'}
            confirmLabel={base ? 'Click again: discard all edits' : 'Click again to delete'}
            onConfirm={remove}
            disabled={busy}
          />
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- list */

export default function ProjectsSection({ cms, setDirty }) {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | slug
  const [session, setSession] = useState(0);
  const open = (id) => {
    setSession((n) => n + 1);
    setEditing(id);
  };

  useEffect(() => {
    let alive = true;
    loadTable(cms, 'projects').then(
      (list) => alive && setRecords(list),
      (err) => alive && setError(cmsErrorMessage(err)),
    );
    return () => {
      alive = false;
    };
  }, [cms]);

  const entries = useMemo(() => {
    const bySlug = new Map();
    for (const r of records || []) {
      const slug = r.data?.slug;
      if (typeof slug === 'string' && !bySlug.has(slug)) bySlug.set(slug, r);
    }
    const list = baseProjects.map((base) => ({ slug: base.slug, base, record: bySlug.get(base.slug) || null }));
    for (const [slug, record] of bySlug) if (!baseProjects.some((b) => b.slug === slug)) list.push({ slug, base: null, record });
    return list
      .map((e) => {
        const live = e.record ? normalizeProject(e.record.data, e.record) : null;
        return { ...e, title: live?.title || e.base?.title || e.slug, order: live?.order ?? e.base?.order ?? 100, hidden: Boolean(e.record?.data?.hidden) };
      })
      .sort((a, b) => a.order - b.order);
  }, [records]);

  const nextOrder = entries.reduce((m, e) => Math.max(m, e.order), 0) + 1;
  const close = () => {
    setDirty(false);
    setEditing(null);
  };

  if (editing) {
    const entry = editing === 'new' ? { base: null, record: null } : entries.find((e) => e.slug === editing) || { base: null, record: null };
    return (
      <ProjectEditor
        key={session}
        cms={cms}
        entry={entry}
        takenSlugs={entries.map((e) => e.slug)}
        nextOrder={nextOrder}
        setDirty={setDirty}
        onClose={close}
        onSaved={(saved) => {
          setRecords((list) => [saved, ...(list || []).filter((r) => r.record_id !== saved.record_id)]);
          setDirty(false);
          if (editing === 'new') setEditing(saved.data.slug);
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
          <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted">Edit the built-in case studies, hide them, or add new ones.</p>
        </div>
        <button
          type="button"
          onClick={() => open('new')}
          disabled={!records}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8] disabled:opacity-50"
        >
          <Plus size={15} /> New project
        </button>
      </div>

      {error ? <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      {!records && !error ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={14} className="animate-spin" /> Loading projects…
        </p>
      ) : (
        <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-line bg-surface/50">
          {entries.map((e) => (
            <li key={e.slug}>
              <button type="button" onClick={() => open(e.slug)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]">
                <span className="w-8 shrink-0 font-mono text-[11px] text-muted tabular-nums">{String(e.order).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{e.title}</span>
                  <span className="block truncate font-mono text-[11px] text-muted">{e.slug}</span>
                </span>
                {e.hidden ? <Badge tone="red">Hidden</Badge> : null}
                {e.base ? e.record ? <Badge tone="blue">Edited</Badge> : <Badge>Built-in</Badge> : <Badge tone="green">New</Badge>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
