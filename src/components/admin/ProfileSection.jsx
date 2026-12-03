'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { profile as baseProfile } from '@/data/profile';
import { cmsErrorMessage } from '@/lib/cms/client';
import { filesOf, normalizeProfile } from '@/lib/cms/content';
import { checkImage, cleanFile, deleteRecord, formatDateTime, loadSingleton, saveSingleton } from '@/lib/cms/admin';
import { Badge, ConfirmButton, FilePick, Panel, Status, Text, Thumb, useAction, useUnsavedWarning } from './fields';

const TEXT_FIELDS = ['name', 'initials', 'role', 'tagline', 'headline', 'subheading', 'location', 'availability', 'careerSummary', 'email', 'linkedin'];

function toForm(record) {
  const merged = { ...baseProfile, ...(record ? normalizeProfile(record) : {}) };
  const form = {};
  for (const k of TEXT_FIELDS) form[k] = merged[k] || '';
  form.github = merged.github?.username || '';
  form.intro = (merged.intro || []).join('\n\n');
  return form;
}

export default function ProfileSection({ cms, setDirty }) {
  const [record, setRecord] = useState(undefined); // undefined = loading, null = none
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let alive = true;
    loadSingleton(cms, 'profile').then(
      (r) => alive && setRecord(r),
      (err) => alive && setLoadError(cmsErrorMessage(err)),
    );
    return () => {
      alive = false;
    };
  }, [cms]);

  if (loadError) return <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{loadError}</p>;
  if (record === undefined)
    return (
      <p className="flex items-center gap-2 text-sm text-muted">
        <Loader2 size={14} className="animate-spin" /> Loading profile…
      </p>
    );
  return <ProfileEditor cms={cms} record={record} onChange={setRecord} setDirty={setDirty} />;
}

function ProfileEditor({ cms, record, onChange, setDirty }) {
  const initial = useMemo(() => toForm(record), [record]);
  const [form, setForm] = useState(initial);
  const [newAvatar, setNewAvatar] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [errors, setErrors] = useState({});
  const { status, busy, run } = useAction();

  const existingAvatar = filesOf(record, 'avatar')[0] || null;
  const preview = useMemo(() => (newAvatar ? URL.createObjectURL(newAvatar) : null), [newAvatar]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  const currentAvatar = preview || (removeAvatar ? null : existingAvatar?.url || (record?.data?.removeAvatar ? null : baseProfile.avatar)) || null;

  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || Boolean(newAvatar) || removeAvatar;
  useUnsavedWarning(dirty);
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const validate = () => {
    const e = {};
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (form.linkedin && !/^https:\/\/\S+$/i.test(form.linkedin.trim())) e.linkedin = 'Use the full https:// address.';
    if (form.github && !/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(form.github.trim())) e.github = 'Enter a GitHub username (not a URL).';
    for (const k of ['role', 'tagline', 'headline']) if (!form[k].trim()) e[k] = 'Required. Leave the built-in text if unsure.';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const save = async () => {
    if (!validate()) return;
    const data = {};
    for (const k of TEXT_FIELDS) data[k] = form[k].trim();
    const username = form.github.trim();
    data.github = username ? { username, url: `https://github.com/${username}` } : { username: '' };
    data.intro = form.intro
      .split(/\n\s*\n/)
      .map((s) => s.replace(/\s*\n\s*/g, ' ').trim())
      .filter(Boolean);
    // Remembers "no photo" so a built-in avatar in src/data/profile.js stays hidden too.
    data.removeAvatar = !newAvatar && (removeAvatar || Boolean(record?.data?.removeAvatar && !existingAvatar));
    const files = newAvatar ? [{ name: 'avatar', file: cleanFile(newAvatar, 'avatar') }] : [];
    const removeFiles = existingAvatar && (newAvatar || removeAvatar) ? [existingAvatar.path] : [];
    const { ok, result } = await run('Saving…', () => saveSingleton(cms, 'profile', { data, files, removeFiles }), 'Profile saved.');
    if (ok) {
      setNewAvatar(null);
      setRemoveAvatar(false);
      setForm(toForm(result));
      onChange(result);
    }
  };

  const reset = async () => {
    const { ok } = await run('Resetting…', () => deleteRecord(cms, record.record_id), 'Back to the built-in profile.');
    if (ok) {
      setNewAvatar(null);
      setRemoveAvatar(false);
      setForm(toForm(null));
      onChange(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Profile</h1>
          <p className="mt-1 text-sm text-muted">Name, headline and links used across the desktop, intro, About app and resume.</p>
        </div>
        <div className="flex items-center gap-2">
          {record ? <Badge tone="blue">Saved {formatDateTime(record.updated)}</Badge> : <Badge>Built-in</Badge>}
          {dirty ? <Badge tone="amber">Unsaved changes</Badge> : null}
        </div>
      </div>

      <Panel title="Identity">
        <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
          <div>
            {currentAvatar ? (
              <Thumb
                src={currentAvatar}
                alt="Profile photo"
                className="aspect-square w-[120px] rounded-2xl"
                onRemove={() => {
                  if (newAvatar) setNewAvatar(null);
                  else setRemoveAvatar(true);
                }}
              />
            ) : (
              <div className="grid aspect-square w-[120px] place-items-center rounded-2xl border border-dashed border-line font-mono text-xl text-muted">
                {form.initials || '?'}
              </div>
            )}
            <FilePick
              className="mt-2"
              label={currentAvatar ? 'Replace' : 'Upload photo'}
              accept="image/*"
              check={checkImage}
              onFile={(f) => {
                setNewAvatar(f);
                setRemoveAvatar(false);
              }}
              disabled={busy}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Name" value={form.name} onChange={(name) => set({ name })} maxLength={120} />
            <Text label="Initials" hint="Shown when there is no photo." value={form.initials} onChange={(initials) => set({ initials })} maxLength={4} />
            <Text label="Role" value={form.role} onChange={(role) => set({ role })} error={errors.role} maxLength={160} />
            <Text label="Tagline" hint="Separate short phrases with | (e.g. React | Node.js | UI)." value={form.tagline} onChange={(tagline) => set({ tagline })} error={errors.tagline} maxLength={200} />
            <Text label="Location" value={form.location} onChange={(location) => set({ location })} maxLength={120} />
            <Text label="Availability" hint="e.g. Open to full-time roles." value={form.availability} onChange={(availability) => set({ availability })} maxLength={160} />
          </div>
        </div>
      </Panel>

      <Panel title="Introduction">
        <div className="grid gap-4">
          <Text label="Headline" value={form.headline} onChange={(headline) => set({ headline })} error={errors.headline} maxLength={300} />
          <Text label="Subheading" value={form.subheading} onChange={(subheading) => set({ subheading })} multiline rows={2} maxLength={400} />
          <Text label="About paragraphs" hint="Separate paragraphs with a blank line." value={form.intro} onChange={(intro) => set({ intro })} multiline rows={7} />
          <Text label="Career summary" value={form.careerSummary} onChange={(careerSummary) => set({ careerSummary })} multiline rows={3} maxLength={2000} />
        </div>
      </Panel>

      <Panel title="Contact links" description="Everything here is public: it appears in the Contact app, the terminal and the resume.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Text label="Public email" type="email" hint="Leave empty to keep email off the site." value={form.email} onChange={(email) => set({ email })} error={errors.email} />
          <Text label="LinkedIn" placeholder="https://www.linkedin.com/in/…" value={form.linkedin} onChange={(linkedin) => set({ linkedin })} error={errors.linkedin} />
          <Text label="GitHub username" value={form.github} onChange={(github) => set({ github })} error={errors.github} mono />
        </div>
      </Panel>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-navy/95 px-4 py-3 backdrop-blur">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8] disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save profile
        </button>
        <Status state={status} className="mr-auto" />
        {record ? <ConfirmButton label="Reset to built-in" confirmLabel="Click again: discard all edits" onConfirm={reset} disabled={busy} /> : null}
      </div>
    </div>
  );
}
