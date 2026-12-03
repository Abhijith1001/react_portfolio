'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, FileText, Loader2, Save } from 'lucide-react';
import { profile as baseProfile } from '@/data/profile';
import { LIMITS } from '@/lib/cms/config';
import { cmsErrorMessage } from '@/lib/cms/client';
import { normalizeResume } from '@/lib/cms/content';
import { checkPdf, cleanFile, deleteRecord, formatBytes, formatDateTime, loadSingleton, saveSingleton } from '@/lib/cms/admin';
import { Badge, ConfirmButton, FilePick, Panel, Status, Text, useAction, useUnsavedWarning } from './fields';

const downloadName = (name) => {
  const base = (name || '').trim().replace(/[\\/:*?"<>|]+/g, '-');
  if (!base) return '';
  return /\.pdf$/i.test(base) ? base : `${base}.pdf`;
};

export default function ResumeSection({ cms, setDirty }) {
  const [record, setRecord] = useState(undefined);
  const [loadError, setLoadError] = useState(null);
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const { status, busy, run } = useAction();

  useEffect(() => {
    let alive = true;
    loadSingleton(cms, 'resume').then(
      (r) => {
        if (!alive) return;
        setRecord(r);
        setFileName(r?.data?.fileName || baseProfile.resume?.fileName || 'resume.pdf');
      },
      (err) => alive && setLoadError(cmsErrorMessage(err)),
    );
    return () => {
      alive = false;
    };
  }, [cms]);

  const current = record ? normalizeResume(record) : null;
  const savedName = record?.data?.fileName || baseProfile.resume?.fileName || 'resume.pdf';
  const dirty = Boolean(file) || (record !== undefined && downloadName(fileName) !== savedName && Boolean(current));
  useUnsavedWarning(dirty);
  useEffect(() => setDirty(dirty), [dirty, setDirty]);

  const upload = async () => {
    const name = downloadName(fileName) || 'resume.pdf';
    const existing = record?.bin?.file || [];
    const { ok, result } = await run(
      file ? 'Uploading…' : 'Saving…',
      (progress) =>
        saveSingleton(cms, 'resume', {
          data: { fileName: name },
          files: file ? [{ name: 'file', file: cleanFile(file, 'resume') }] : [],
          removeFiles: file ? existing.map((f) => f.path) : [],
          onProgress: file ? (p) => progress(p === null ? 'Uploading…' : `Uploading… ${Math.round(p)}%`) : undefined,
        }),
      file ? 'Resume uploaded. The Resume app now offers this PDF.' : 'Saved.',
    );
    if (ok) {
      setFile(null);
      setRecord(result);
      setFileName(name);
    }
  };

  const remove = async () => {
    const { ok } = await run('Removing…', () => deleteRecord(cms, record.record_id));
    if (ok) {
      setRecord(null);
      setFileName(baseProfile.resume?.fileName || 'resume.pdf');
    }
  };

  if (loadError) return <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{loadError}</p>;
  if (record === undefined)
    return (
      <p className="flex items-center gap-2 text-sm text-muted">
        <Loader2 size={14} className="animate-spin" /> Loading resume…
      </p>
    );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Resume</h1>
        <p className="mt-1 text-sm text-muted">
          Upload the PDF visitors download from the Resume app. Without one, the app offers the resume generated from your portfolio data (print / save as PDF).
        </p>
      </div>

      <Panel title="Current file">
        {current ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white/[0.04] text-rose-300">
              <FileText size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-ink">{current.fileName}</p>
              <p className="text-[11.5px] text-muted">
                {formatBytes(current.size)} · uploaded {formatDateTime(current.updated)}
              </p>
            </div>
            <a
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs text-ink hover:bg-white/[0.06]"
            >
              <ExternalLink size={13} /> Open
            </a>
            <Badge tone="green">Live</Badge>
          </div>
        ) : baseProfile.resume?.pdf ? (
          <p className="text-sm text-muted">
            Using the built-in file <code className="font-mono text-ink/80">{baseProfile.resume.pdf}</code> from src/data/profile.js.
          </p>
        ) : (
          <p className="text-sm text-muted">No PDF uploaded. The Resume app uses the generated resume.</p>
        )}
      </Panel>

      <Panel title={current ? 'Replace the PDF' : 'Upload a PDF'} description={`PDF only, up to ${formatBytes(LIMITS.resumeBytes)}. The file is public.`}>
        <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-end">
          <div>
            <FilePick
              label={file ? 'Choose another file' : 'Choose PDF'}
              accept="application/pdf,.pdf"
              check={checkPdf}
              onFile={(f) => {
                setFile(f);
                if (!record) setFileName(f.name);
              }}
              disabled={busy}
            />
            {file ? (
              <p className="mt-1.5 max-w-[240px] truncate text-[11.5px] text-muted">
                {file.name} · {formatBytes(file.size)}
              </p>
            ) : null}
          </div>
          <Text label="Download name" hint="The name visitors see when they save the file." value={fileName} onChange={setFileName} maxLength={120} mono />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={upload}
            disabled={busy || (!file && !current)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-[#4b8ff8] disabled:opacity-50"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} {file ? 'Upload' : 'Save name'}
          </button>
          <Status state={status} className="mr-auto" />
          {record ? <ConfirmButton label="Remove uploaded PDF" confirmLabel="Click again to remove" onConfirm={remove} disabled={busy} /> : null}
        </div>
      </Panel>
    </div>
  );
}
