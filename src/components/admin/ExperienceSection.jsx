'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Loader2, Plus, Save } from 'lucide-react';
import { experience as baseExperience, formatMonth } from '@/data/experience';
import { TABLES } from '@/lib/cms/config';
import { cmsErrorMessage } from '@/lib/cms/client';
import { normalizeExperience, slugify } from '@/lib/cms/content';
import { deleteRecord, experienceUniqueId, formatDateTime, loadTable, saveRecord } from '@/lib/cms/admin';
import { Badge, ConfirmButton, ListInput, NumberInput, Panel, Repeater, Status, Text, Toggle, useAction, useUnsavedWarning } from './fields';

const clone = (v) => JSON.parse(JSON.stringify(v));

const blank = () => ({
  id: '',
  company: '',
  role: '',
  location: '',
  start: '',
  end: '',
  summary: '',
  responsibilities: [],
  achievements: [],
  achievementsNote: '',
  tech: [],
  pending: false,
});

function toForm(base, record) {
  const live = record ? normalizeExperience(record.data) : null;
  const e = clone({ ...blank(), ...(base || {}), ...(live || {}) });
  // Inputs work with strings; nulls come back as empty.
  for (const k of ['role', 'location', 'start', 'end', 'summary', 'achievementsNote']) e[k] = e[k] || '';
  delete e.order;
  return { entry: e, hidden: Boolean(record?.data?.hidden) };
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function ExperienceEditor({ cms, item, takenIds, onSaved, onDeleted, onClose, setDirty }) {
  const { base, record } = item;
  const isNew = !base && !record;
  const initial = useMemo(() => toForm(base, record), [base, record]);
  const [form, setForm] = useState(initial);
  const [idTouched, setIdTouched] = useState(!isNew);
  const [errors, setErrors] = useState({});
  const { status, busy, run } = useAction();

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedWarning(dirty);
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  const e = form.entry;
  const set = (patch) => setForm((f) => ({ ...f, entry: { ...f.entry, ...patch } }));

  const validate = () => {
    const err = {};
    if (!e.company.trim()) err.company = 'A company is required.';
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(e.id)) err.id = 'Use lowercase letters, numbers and dashes.';
    else if (isNew && takenIds.includes(e.id)) err.id = 'Another entry already uses this ID.';
    if (e.start && !MONTH.test(e.start)) err.start = 'Use the month picker (YYYY-MM).';
    if (e.end && !MONTH.test(e.end)) err.end = 'Use the month picker (YYYY-MM).';
    if (e.start && e.end && e.end < e.start) err.end = 'The end month is before the start month.';
    setErrors(err);
    return !Object.keys(err).length;
  };

  const save = async () => {
    if (!validate()) return;
    const data = {
      ...e,
      company: e.company.trim(),
      role: e.role.trim() || null,
      location: e.location.trim() || null,
      start: e.start || null,
      end: e.end || null,
      summary: e.summary.trim() || null,
      achievementsNote: e.achievementsNote.trim() || null,
      achievements: e.achievements.filter((a) => a.label && typeof a.value === 'number'),
      hidden: form.hidden,
    };
    const { ok, result } = await run(
      'Saving…',
      () => saveRecord(cms, { recordId: record?.record_id, table: TABLES.experience, uniqueId: experienceUniqueId(e.id), data }),
      'Saved. Visitors see the change the next time they open the site.',
    );
    if (ok) {
      setForm(toForm(base, result));
      onSaved(result);
    }
  };

  const remove = async () => {
    const { ok } = await run(base ? 'Reverting…' : 'Deleting…', () => deleteRecord(cms, record.record_id));
    if (ok) onDeleted(record.record_id);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (dirty && !window.confirm('Discard unsaved changes to this entry?')) return;
            onClose();
          }}
          className="-ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-muted hover:bg-white/[0.06] hover:text-ink"
        >
          <ArrowLeft size={15} /> All entries
        </button>
        <h1 className="mr-auto truncate text-lg font-semibold">{isNew ? 'New role' : e.company}</h1>
        {base ? <Badge tone="blue">Built-in</Badge> : <Badge tone="green">Added here</Badge>}
        {record ? <Badge>Saved {formatDateTime(record.updated)}</Badge> : null}
        {dirty ? <Badge tone="amber">Unsaved changes</Badge> : null}
      </div>

      <Panel title="Role">
        <div className="grid gap-4 sm:grid-cols-2">
          <Text label="Company" value={e.company} onChange={(company) => set(idTouched ? { company } : { company, id: slugify(company) })} error={errors.company} maxLength={160} />
          <Text
            label="ID"
            hint={isNew ? 'Lowercase letters, numbers and dashes. Fixed after saving.' : 'Fixed once created.'}
            value={e.id}
            onChange={(v) => {
              setIdTouched(true);
              set({ id: v.toLowerCase().replace(/[^a-z0-9-]/g, '-') });
            }}
            disabled={!isNew}
            error={errors.id}
            mono
            maxLength={80}
          />
          <Text label="Job title" value={e.role} onChange={(role) => set({ role })} maxLength={160} />
          <Text label="Location" value={e.location} onChange={(location) => set({ location })} maxLength={120} />
          <Text label="Start month" type="month" value={e.start} onChange={(start) => set({ start })} error={errors.start} hint={e.start ? formatMonth(e.start, true) : 'Empty hides the dates.'} />
          <Text label="End month" type="month" value={e.end} onChange={(end) => set({ end })} error={errors.end} hint={e.end ? formatMonth(e.end, true) : 'Empty means you work here now.'} />
          <Text className="sm:col-span-2" label="Summary" value={e.summary} onChange={(summary) => set({ summary })} multiline rows={3} maxLength={2000} />
        </div>
        <div className="mt-4 grid gap-3">
          <Toggle label="Details pending" hint="Shows the company with a “details coming soon” note and leaves it off the resume." checked={e.pending} onChange={(pending) => set({ pending })} />
          <Toggle label="Hide this entry on the site" checked={form.hidden} onChange={(hidden) => setForm((f) => ({ ...f, hidden }))} />
        </div>
      </Panel>

      <Panel title="Work">
        <div className="grid gap-4">
          <ListInput label="Responsibilities" value={e.responsibilities} onChange={(responsibilities) => set({ responsibilities })} rows={6} />
          <ListInput label="Technologies" separator="," value={e.tech} onChange={(tech) => set({ tech })} placeholder="React, Node.js" />
        </div>
      </Panel>

      <Panel title="Outcomes" description="Only add numbers you can stand behind. Mark estimates as approximate.">
        <Repeater
          items={e.achievements}
          onChange={(achievements) => set({ achievements })}
          create={() => ({ value: null, unit: '%', label: '', approx: true })}
          addLabel="Add outcome"
          max={8}
          itemLabel={(a, i) => (a.label ? `${a.value ?? ''}${a.unit} ${a.label}` : `Outcome ${i + 1}`)}
          render={(a, update) => (
            <div className="grid gap-3 sm:grid-cols-[110px_80px_1fr]">
              <NumberInput label="Value" value={a.value} onChange={(value) => update({ value })} />
              <Text label="Unit" value={a.unit} onChange={(unit) => update({ unit })} maxLength={12} />
              <Text label="Label" value={a.label} onChange={(label) => update({ label })} placeholder="faster page loads" maxLength={120} />
              <Toggle className="sm:col-span-3" label="Approximate" checked={a.approx} onChange={(approx) => update({ approx })} />
            </div>
          )}
        />
        <Text className="mt-4" label="Outcomes note" value={e.achievementsNote} onChange={(achievementsNote) => set({ achievementsNote })} maxLength={300} />
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-navy/95 px-4 py-3 backdrop-blur">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8] disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save entry
        </button>
        <Status state={status} className="mr-auto" />
        {record ? (
          <ConfirmButton
            label={base ? 'Revert to built-in' : 'Delete entry'}
            confirmLabel={base ? 'Click again: discard all edits' : 'Click again to delete'}
            onConfirm={remove}
            disabled={busy}
          />
        ) : null}
      </div>
    </div>
  );
}

export default function ExperienceSection({ cms, setDirty }) {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | id
  const [session, setSession] = useState(0);
  const open = (id) => {
    setSession((n) => n + 1);
    setEditing(id);
  };

  useEffect(() => {
    let alive = true;
    loadTable(cms, 'experience').then(
      (list) => alive && setRecords(list),
      (err) => alive && setError(cmsErrorMessage(err)),
    );
    return () => {
      alive = false;
    };
  }, [cms]);

  const items = useMemo(() => {
    const byId = new Map();
    for (const r of records || []) {
      const id = r.data?.id;
      if (typeof id === 'string' && !byId.has(id)) byId.set(id, r);
    }
    const list = baseExperience.map((base) => ({ id: base.id, base, record: byId.get(base.id) || null }));
    for (const [id, record] of byId) if (!baseExperience.some((b) => b.id === id)) list.push({ id, base: null, record });
    return list.map((it) => {
      const live = it.record ? normalizeExperience(it.record.data) : null;
      const merged = { ...(it.base || {}), ...(live || {}) };
      return { ...it, company: merged.company || it.id, role: merged.role, start: merged.start, end: merged.end, pending: merged.pending, hidden: Boolean(it.record?.data?.hidden) };
    });
  }, [records]);

  const close = () => {
    setDirty(false);
    setEditing(null);
  };

  if (editing) {
    const item = editing === 'new' ? { base: null, record: null } : items.find((i) => i.id === editing) || { base: null, record: null };
    return (
      <ExperienceEditor
        key={session}
        cms={cms}
        item={item}
        takenIds={items.map((i) => i.id)}
        setDirty={setDirty}
        onClose={close}
        onSaved={(saved) => {
          setRecords((list) => [saved, ...(list || []).filter((r) => r.record_id !== saved.record_id)]);
          setDirty(false);
          if (editing === 'new') setEditing(saved.data.id);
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
          <h1 className="text-xl font-semibold tracking-tight">Experience</h1>
          <p className="mt-1 text-sm text-muted">Roles are listed newest first on the site, by start month.</p>
        </div>
        <button
          type="button"
          onClick={() => open('new')}
          disabled={!records}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8] disabled:opacity-50"
        >
          <Plus size={15} /> Add role
        </button>
      </div>

      {error ? <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      {!records && !error ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 size={14} className="animate-spin" /> Loading experience…
        </p>
      ) : (
        <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-line bg-surface/50">
          {items.map((it) => (
            <li key={it.id}>
              <button type="button" onClick={() => open(it.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{it.company}</span>
                  <span className="block truncate text-[11.5px] text-muted">
                    {[it.role, it.start ? `${formatMonth(it.start)} – ${it.end ? formatMonth(it.end) : 'Present'}` : null].filter(Boolean).join(' · ') || 'Details pending'}
                  </span>
                </span>
                {it.hidden ? <Badge tone="red">Hidden</Badge> : null}
                {it.pending ? <Badge tone="amber">Pending</Badge> : null}
                {it.base ? it.record ? <Badge tone="blue">Edited</Badge> : <Badge>Built-in</Badge> : <Badge tone="green">New</Badge>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
