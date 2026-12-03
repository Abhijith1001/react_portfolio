'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, LoaderCircle, Mail, RotateCcw, Send } from 'lucide-react';
import { hasValue } from '@/data/profile';
import { useProfile } from '@/store/useContentStore';
import { useAppWindow } from '@/context/DesktopContext';
import { useSystemStore } from '@/store/useSystemStore';
import { cn } from '@/lib/utils';
import { sound } from '@/lib/sound';
import { GitHubMark, LinkedInMark } from '../shared/BrandIcons';
import Button from '../shared/Button';
import { AppScroll, Eyebrow, Notice } from './ui';

const EMPTY = { name: '', email: '', subject: '', message: '', company: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  else if (v.name.trim().length > 80) e.name = 'Please keep this under 80 characters.';
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Please enter a valid email address.';
  if (v.subject.trim().length > 140) e.subject = 'Please keep this under 140 characters.';
  if (v.message.trim().length < 20) e.message = 'Please write at least 20 characters.';
  else if (v.message.trim().length > 4000) e.message = 'Please keep this under 4000 characters.';
  return e;
}

function Field({ id, label, error, optional, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-xs font-medium text-ink/90">
        {label}
        {optional ? <span className="font-normal text-muted">optional</span> : hint}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p
            id={`${id}-error`}
            className="mt-1 text-[11.5px] text-rose-300"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const inputClass = (error) =>
  cn(
    'w-full rounded-xl border bg-void/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 transition-colors focus:outline-none',
    error ? 'border-rose-400/60 focus:border-rose-400' : 'border-line focus:border-electric/60 focus:bg-void',
  );

/** Shown after the server accepts a message: a packet travels to the inbox. */
function NetworkSuccess({ reduced, onReset }) {
  const nodes = [
    { x: 60, label: 'Your browser' },
    { x: 220, label: 'DEV OS API' },
    { x: 380, label: 'Mail service' },
    { x: 540, label: 'Inbox' },
  ];
  return (
    <motion.div className="flex flex-col items-center py-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="status">
      <svg viewBox="0 0 600 120" className="w-full max-w-lg" aria-hidden="true">
        <line x1="60" y1="50" x2="540" y2="50" stroke="rgb(148 163 184 / 0.2)" strokeWidth="2" />
        <motion.line
          x1="60"
          y1="50"
          x2="540"
          y2="50"
          stroke="#22D3EE"
          strokeWidth="2"
          initial={{ pathLength: reduced ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduced ? 0 : 1.6, ease: 'easeInOut' }}
        />
        {nodes.map((n, i) => (
          <g key={n.label}>
            <motion.circle
              cx={n.x}
              cy={50}
              r={13}
              fill="#0a1220"
              stroke="#22D3EE"
              strokeWidth="2"
              initial={{ opacity: reduced ? 1 : 0.25 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduced ? 0 : i * 0.5, duration: 0.3 }}
            />
            <motion.circle
              cx={n.x}
              cy={50}
              r={5}
              fill={i === nodes.length - 1 ? '#34d399' : '#22D3EE'}
              initial={{ scale: reduced ? 1 : 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: reduced ? 0 : i * 0.5 + 0.1, type: 'spring', stiffness: 400, damping: 15 }}
            />
            <text x={n.x} y={92} textAnchor="middle" fontSize="12" fill="#94a3b8" fontFamily="var(--font-jetbrains), monospace">
              {n.label}
            </text>
          </g>
        ))}
        {!reduced ? (
          <motion.circle
            cy={50}
            r={4}
            fill="#ffffff"
            style={{ filter: 'drop-shadow(0 0 6px #22D3EE)' }}
            initial={{ cx: 60, opacity: 1 }}
            animate={{ cx: 540, opacity: [1, 1, 0] }}
            transition={{ duration: 1.6, ease: 'easeInOut' }}
          />
        ) : null}
      </svg>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 1.6 }}>
        <p className="mt-2 flex items-center justify-center gap-2 text-base font-semibold text-ink">
          <CheckCircle2 size={18} className="text-emerald-400" /> Message sent
        </p>
        <p className="mt-1 max-w-sm text-sm text-muted">The mail service accepted your message. I’ll reply to the email address you provided.</p>
        <Button className="mt-4" size="sm" onClick={onReset}>
          <RotateCcw size={14} /> Send another message
        </Button>
      </motion.div>
    </motion.div>
  );
}

export default function ContactApp() {
  const { payload } = useAppWindow();
  const profile = useProfile();
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const uid = useId();
  const [values, setValues] = useState(() => ({ ...EMPTY, subject: payload?.subject || '' }));
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | success | error
  const [serverError, setServerError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => {
    if (payload?.subject) setValues((v) => ({ ...v, subject: payload.subject }));
  }, [payload]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const errors = validate(values);
  const shown = (f) => (touched[f] || touched.__submit ? errors[f] : null);
  const set = (f) => (e) => setValues((v) => ({ ...v, [f]: e.target.value }));
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }));

  const submit = async (e) => {
    e.preventDefault();
    setTouched((t) => ({ ...t, __submit: true }));
    if (Object.keys(errors).length || status === 'sending') {
      sound?.play('error');
      const first = ['name', 'email', 'subject', 'message'].find((f) => errors[f]);
      if (first) document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    setStatus('sending');
    setServerError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus('success');
        sound?.play('success');
        setValues({ ...EMPTY });
        setTouched({});
        return;
      }
      setServerError({ code: data.code || `HTTP_${res.status}`, message: data.message || 'The message could not be sent.', fields: data.errors });
      if (data.errors) setTouched((t) => ({ ...t, __submit: true }));
      setStatus('error');
      sound?.play('error');
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setServerError({ code: 'NETWORK', message: 'Could not reach the server. Check your connection and try again.' });
      setStatus('error');
      sound?.play('error');
    }
  };

  const mailto = hasValue(profile.email)
    ? `mailto:${profile.email}?subject=${encodeURIComponent(values.subject || 'Hello')}&body=${encodeURIComponent(values.message)}`
    : null;

  return (
    <AppScroll>
      <div className="mx-auto grid max-w-5xl gap-6 px-5 py-6 @3xl:grid-cols-[1fr_260px] @2xl:px-8">
        <div>
          <Eyebrow>Contact</Eyebrow>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Let’s build something</h2>
          <p className="mt-1 text-sm text-muted">Questions, opportunities or a project in mind — send a message and I’ll get back to you.</p>

          <div className="mt-5 rounded-2xl border border-line bg-surface/50 p-4 @xl:p-5">
            {status === 'success' ? (
              <NetworkSuccess reduced={reduced} onReset={() => setStatus('idle')} />
            ) : (
              <form onSubmit={submit} noValidate className="space-y-4" aria-describedby={serverError ? `${uid}-server` : undefined}>
                <div className="grid gap-4 @xl:grid-cols-2">
                  <Field id={`${uid}-name`} label="Name" error={shown('name') || serverError?.fields?.name}>
                    <input
                      id={`${uid}-name`}
                      value={values.name}
                      onChange={set('name')}
                      onBlur={blur('name')}
                      autoComplete="name"
                      placeholder="Your name"
                      aria-invalid={Boolean(shown('name'))}
                      aria-describedby={shown('name') ? `${uid}-name-error` : undefined}
                      className={inputClass(shown('name'))}
                    />
                  </Field>
                  <Field id={`${uid}-email`} label="Email" error={shown('email') || serverError?.fields?.email}>
                    <input
                      id={`${uid}-email`}
                      type="email"
                      value={values.email}
                      onChange={set('email')}
                      onBlur={blur('email')}
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@example.com"
                      aria-invalid={Boolean(shown('email'))}
                      aria-describedby={shown('email') ? `${uid}-email-error` : undefined}
                      className={inputClass(shown('email'))}
                    />
                  </Field>
                </div>
                <Field id={`${uid}-subject`} label="Subject" optional error={shown('subject')}>
                  <input
                    id={`${uid}-subject`}
                    value={values.subject}
                    onChange={set('subject')}
                    onBlur={blur('subject')}
                    placeholder="What is it about?"
                    className={inputClass(shown('subject'))}
                  />
                </Field>
                <Field
                  id={`${uid}-message`}
                  label="Message"
                  error={shown('message') || serverError?.fields?.message}
                  hint={<span className={cn('font-mono text-[10.5px] font-normal', values.message.trim().length >= 20 ? 'text-muted' : 'text-muted/70')}>{values.message.trim().length}/4000</span>}
                >
                  <textarea
                    id={`${uid}-message`}
                    value={values.message}
                    onChange={set('message')}
                    onBlur={blur('message')}
                    rows={6}
                    placeholder="Tell me a little about it…"
                    aria-invalid={Boolean(shown('message'))}
                    aria-describedby={shown('message') ? `${uid}-message-error` : undefined}
                    className={cn(inputClass(shown('message')), 'resize-y leading-relaxed')}
                  />
                </Field>

                {/* Honeypot — hidden from people and assistive tech */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label>
                    Company
                    <input tabIndex={-1} autoComplete="off" value={values.company} onChange={set('company')} />
                  </label>
                </div>

                <AnimatePresence>
                  {status === 'error' && serverError ? (
                    <motion.div id={`${uid}-server`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert">
                      <Notice tone="warn" icon={AlertTriangle}>
                        <p>{serverError.message}</p>
                        {serverError.code === 'NOT_CONFIGURED' ? (
                          <p className="mt-1 text-amber-100/70">
                            Your message was not sent.
                            {mailto ? ' You can email directly instead.' : profile.github?.url ? ' You can reach me through GitHub in the meantime.' : ''}
                          </p>
                        ) : null}
                      </Notice>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" variant="primary" disabled={status === 'sending'} aria-busy={status === 'sending'}>
                    {status === 'sending' ? (
                      <>
                        <LoaderCircle size={16} className="animate-spin" /> Sending…
                      </>
                    ) : (
                      <>
                        <Send size={16} /> Send message
                      </>
                    )}
                  </Button>
                  {status === 'error' && mailto ? (
                    <Button href={mailto} external>
                      <Mail size={15} /> Email instead
                    </Button>
                  ) : null}
                  <p className="text-[11px] text-muted">All fields except subject are required.</p>
                </div>
              </form>
            )}
          </div>
        </div>

        <aside className="space-y-3 @3xl:pt-[76px]" aria-label="Other ways to connect">
          <p className="text-xs font-medium text-ink/90">Other ways to connect</p>
          {profile.github?.url ? (
            <a
              href={profile.github.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-line bg-surface/50 px-3.5 py-3 transition-colors hover:border-electric/40"
            >
              <GitHubMark size={18} className="text-ink" />
              <span className="min-w-0">
                <span className="block text-sm text-ink">GitHub</span>
                <span className="block truncate font-mono text-[11px] text-muted">@{profile.github.username}</span>
              </span>
            </a>
          ) : null}
          {hasValue(profile.email) ? (
            <a href={`mailto:${profile.email}`} className="flex items-center gap-3 rounded-xl border border-line bg-surface/50 px-3.5 py-3 transition-colors hover:border-electric/40">
              <Mail size={18} className="text-electric" />
              <span className="min-w-0">
                <span className="block text-sm text-ink">Email</span>
                <span className="block truncate font-mono text-[11px] text-muted">{profile.email}</span>
              </span>
            </a>
          ) : null}
          {hasValue(profile.linkedin) ? (
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-line bg-surface/50 px-3.5 py-3 transition-colors hover:border-electric/40"
            >
              <LinkedInMark size={17} className="text-[#5b9bd5]" />
              <span className="block text-sm text-ink">LinkedIn</span>
            </a>
          ) : null}
          {hasValue(profile.availability) ? <Notice tone="muted">{profile.availability}</Notice> : null}
        </aside>
      </div>
    </AppScroll>
  );
}
