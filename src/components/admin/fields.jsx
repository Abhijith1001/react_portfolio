'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, Loader2, Plus, Trash2, TriangleAlert, Upload, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { cmsErrorMessage } from '@/lib/cms/client';

/* Small form kit for the admin panel. */

export const inputClass =
  'w-full rounded-lg border border-line bg-void/60 px-3 py-2 text-sm text-ink placeholder:text-muted/60 transition-colors focus:border-electric/60 focus:outline-none disabled:opacity-50';

export function Field({ label, hint, error, className, children, htmlFor }) {
  return (
    <div className={cn('min-w-0', className)}>
      {label ? (
        <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-ink/85">
          {label}
        </label>
      ) : null}
      {children}
      {error ? <p className="mt-1 text-xs text-rose-300">{error}</p> : hint ? <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}

/** Text input bound to a string value. */
export function Text({ label, hint, error, value, onChange, className, multiline, rows = 4, mono, ...rest }) {
  const id = useId();
  const Cmp = multiline ? 'textarea' : 'input';
  return (
    <Field label={label} hint={hint} error={error} className={className} htmlFor={id}>
      <Cmp
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        rows={multiline ? rows : undefined}
        className={cn(inputClass, multiline && 'resize-y leading-relaxed scrollbar-thin', mono && 'font-mono text-[13px]')}
        {...rest}
      />
    </Field>
  );
}

export function NumberInput({ label, hint, value, onChange, className, ...rest }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} className={className} htmlFor={id}>
      <input
        id={id}
        type="number"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        className={inputClass}
        {...rest}
      />
    </Field>
  );
}

export function Select({ label, hint, value, onChange, options, className }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} className={className} htmlFor={id}>
      <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, 'pr-8')}>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-navy">
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Toggle({ label, hint, checked, onChange, className }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3', className)}>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full border border-line bg-white/10 transition-colors peer-checked:border-electric/60 peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-electric" />
        <span className="absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-ink/90">{label}</span>
        {hint ? <span className="block text-[11.5px] leading-relaxed text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}

/**
 * A list of strings edited as text: one item per line (or comma-separated with
 * `separator=","`). Keeps the raw text while typing so blank lines don't vanish.
 */
export function ListInput({ label, hint, value, onChange, separator = 'line', rows = 4, className, placeholder }) {
  const id = useId();
  const join = (list) => (list || []).join(separator === 'line' ? '\n' : ', ');
  const [text, setText] = useState(() => join(value));
  const last = useRef(value);
  useEffect(() => {
    // Reset only when the value changes from outside (e.g. another item was loaded).
    if (value !== last.current) setText(join(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const update = (raw) => {
    setText(raw);
    const list = raw
      .split(separator === 'line' ? '\n' : ',')
      .map((s) => s.trim())
      .filter(Boolean);
    last.current = list;
    onChange(list);
  };
  const Cmp = separator === 'line' ? 'textarea' : 'input';
  return (
    <Field label={label} hint={hint ?? (separator === 'line' ? 'One per line.' : 'Separate with commas.')} className={className} htmlFor={id}>
      <Cmp
        id={id}
        value={text}
        rows={separator === 'line' ? rows : undefined}
        onChange={(e) => update(e.target.value)}
        placeholder={placeholder}
        className={cn(inputClass, separator === 'line' && 'resize-y leading-relaxed scrollbar-thin')}
      />
    </Field>
  );
}

/** Repeating group of fields (features, challenges, achievements…). */
export function Repeater({ label, hint, items, onChange, create, render, addLabel = 'Add', max = 40, itemLabel }) {
  const update = (i, patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const remove = (i) => onChange(items.filter((_, j) => j !== i));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div>
      {label ? <p className="mb-1.5 text-xs font-medium text-ink/85">{label}</p> : null}
      {hint ? <p className="-mt-1 mb-2 text-[11.5px] text-muted">{hint}</p> : null}
      <div className="space-y-2.5">
        {items.map((item, i) => (
          <div key={i} className="rounded-xl border border-line bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center gap-1">
              <span className="mr-auto font-mono text-[10.5px] text-cyan/80">
                {itemLabel ? itemLabel(item, i) : `#${String(i + 1).padStart(2, '0')}`}
              </span>
              <IconButton label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                <ArrowUp size={13} />
              </IconButton>
              <IconButton label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                <ArrowDown size={13} />
              </IconButton>
              <IconButton label="Remove" onClick={() => remove(i)} danger>
                <Trash2 size={13} />
              </IconButton>
            </div>
            {render(item, (patch) => update(i, patch), i)}
          </div>
        ))}
      </div>
      {items.length < max ? (
        <button
          type="button"
          onClick={() => onChange([...items, create()])}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-line-strong px-3 py-1.5 text-xs text-muted transition-colors hover:border-electric/50 hover:text-ink"
        >
          <Plus size={13} /> {addLabel}
        </button>
      ) : null}
    </div>
  );
}

export function IconButton({ label, onClick, disabled, danger, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'grid h-7 w-7 place-items-center rounded-md text-muted transition-colors disabled:opacity-30',
        danger ? 'hover:bg-rose-500/15 hover:text-rose-300' : 'hover:bg-white/[0.07] hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

/** File picker with validation. `check(file)` returns an error message or null. */
export function FilePick({ label = 'Upload', accept, check, onFile, multiple, disabled, className }) {
  const ref = useRef(null);
  const [error, setError] = useState(null);
  const pick = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    for (const f of files) {
      const problem = check?.(f);
      if (problem) {
        setError(`${f.name}: ${problem}`);
        return;
      }
    }
    setError(null);
    onFile(multiple ? files : files[0]);
  };
  return (
    <div className={className}>
      <input ref={ref} type="file" accept={accept} multiple={multiple} onChange={pick} className="sr-only" tabIndex={-1} aria-hidden="true" />
      <button
        type="button"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.05] px-3 py-1.5 text-xs text-ink transition-colors hover:border-electric/50 hover:bg-white/[0.08] disabled:opacity-45"
      >
        <Upload size={13} /> {label}
      </button>
      {error ? <p className="mt-1.5 text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}

/** Status line for save/delete operations: { kind: 'busy'|'ok'|'error', text }. */
export function Status({ state, className }) {
  if (!state) return null;
  const tone = {
    busy: 'text-muted',
    ok: 'text-emerald-300',
    error: 'text-rose-300',
  }[state.kind];
  const Icon = state.kind === 'busy' ? Loader2 : state.kind === 'ok' ? CheckCircle2 : TriangleAlert;
  return (
    <p role={state.kind === 'error' ? 'alert' : 'status'} className={cn('flex items-center gap-1.5 text-xs', tone, className)}>
      <Icon size={13} className={cn('shrink-0', state.kind === 'busy' && 'animate-spin')} aria-hidden="true" />
      <span className="min-w-0">{state.text}</span>
    </p>
  );
}

/** Two-step destructive button: first click arms it, second confirms. */
export function ConfirmButton({ label, confirmLabel = 'Click again to confirm', onConfirm, disabled, className }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return undefined;
    const id = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(id);
  }, [armed]);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors disabled:opacity-45',
        armed ? 'border-rose-400/60 bg-rose-500/20 text-rose-100' : 'border-line text-muted hover:border-rose-400/40 hover:text-rose-200',
        className,
      )}
    >
      {armed ? <TriangleAlert size={13} /> : <Trash2 size={13} />} {armed ? confirmLabel : label}
    </button>
  );
}

export function Panel({ title, description, actions, children, className }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-surface/50 p-4 sm:p-5', className)}>
      {title || actions ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? <h3 className="text-sm font-semibold text-ink">{title}</h3> : null}
            {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Badge({ tone = 'muted', children }) {
  const tones = {
    muted: 'border-line text-muted',
    blue: 'border-electric/40 bg-primary/15 text-electric',
    green: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300',
    amber: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
    red: 'border-rose-400/40 bg-rose-500/10 text-rose-200',
  };
  return <span className={cn('inline-flex shrink-0 items-center rounded-md border px-1.5 py-px font-mono text-[10px]', tones[tone])}>{children}</span>;
}

export function Thumb({ src, alt, onRemove, className }) {
  return (
    <div className={cn('group relative overflow-hidden rounded-lg border border-line bg-void', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt || ''} className="h-full w-full object-cover" />
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove image"
          className="absolute top-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-md bg-black/70 text-white/90 hover:bg-rose-600"
        >
          <X size={13} />
        </button>
      ) : null}
    </div>
  );
}

/** Warn before leaving the page with unsaved changes. */
export function useUnsavedWarning(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
}

/** Wraps an async action with a status line. Resolves to { ok, result }. */
export function useAction() {
  const [status, setStatus] = useState(null);
  const busy = status?.kind === 'busy';
  const run = async (busyText, fn, okText) => {
    setStatus({ kind: 'busy', text: busyText });
    try {
      const result = await fn((text) => setStatus({ kind: 'busy', text }));
      setStatus(okText ? { kind: 'ok', text: okText } : null);
      return { ok: true, result };
    } catch (error) {
      setStatus({ kind: 'error', text: cmsErrorMessage(error) });
      return { ok: false, error };
    }
  };
  return { status, setStatus, busy, run };
}
