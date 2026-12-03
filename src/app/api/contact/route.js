import { NextResponse } from 'next/server';

/*
 * Contact endpoint. Messages are delivered with Resend (https://resend.com)
 * when RESEND_API_KEY and CONTACT_TO_EMAIL are configured. Without them the
 * endpoint answers 503 so the UI never reports a fake success.
 */

export const runtime = 'nodejs';

const LIMITS = { name: [2, 80], email: [5, 160], subject: [0, 140], message: [20, 4000] };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

// Best-effort, per-instance rate limit (serverless instances do not share memory).
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

const clean = (v) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '');

function validate(body) {
  const data = {
    name: clean(body.name),
    email: clean(body.email),
    subject: clean(body.subject),
    message: clean(body.message),
  };
  const errors = {};
  for (const [field, [min, max]] of Object.entries(LIMITS)) {
    const len = data[field].length;
    if (min && len < min) errors[field] = field === 'message' ? `Please write at least ${min} characters.` : 'This field is required.';
    else if (len > max) errors[field] = `Please keep this under ${max} characters.`;
  }
  if (!errors.email && !EMAIL_RE.test(data.email)) errors.email = 'Please enter a valid email address.';
  if (/[\r\n]/.test(data.name) || /[\r\n]/.test(data.subject)) errors.name = 'Invalid characters.';
  return { data, errors };
}

const json = (status, payload) => NextResponse.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { ok: false, code: 'BAD_REQUEST', message: 'Invalid request.' });
  }

  // Honeypot: real visitors never see or fill this field.
  if (clean(body?.company)) return json(400, { ok: false, code: 'REJECTED', message: 'Message rejected.' });

  const { data, errors } = validate(body || {});
  if (Object.keys(errors).length) return json(422, { ok: false, code: 'VALIDATION', errors, message: 'Please check the highlighted fields.' });

  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
  if (rateLimited(ip)) return json(429, { ok: false, code: 'RATE_LIMITED', message: 'Too many messages. Please try again in a few minutes.' });

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    return json(503, { ok: false, code: 'NOT_CONFIGURED', message: 'The contact service is not configured yet.' });
  }

  const from = process.env.CONTACT_FROM_EMAIL || 'DEV OS Contact <onboarding@resend.dev>';
  const subject = `[Portfolio] ${data.subject || 'New message'} — ${data.name}`;
  const text = [`Name: ${data.name}`, `Email: ${data.email}`, data.subject ? `Subject: ${data.subject}` : null, '', data.message, '', '— Sent from the DEV OS portfolio contact form']
    .filter((l) => l !== null)
    .join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: to.split(',').map((s) => s.trim()).filter(Boolean), reply_to: data.email, subject, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error('[contact] Resend rejected the message:', res.status, detail.slice(0, 300));
      return json(502, { ok: false, code: 'SEND_FAILED', message: 'The message could not be sent. Please try again later.' });
    }
    const result = await res.json().catch(() => ({}));
    return json(200, { ok: true, id: result.id || null });
  } catch (err) {
    console.error('[contact] Delivery error:', err?.name || err);
    return json(502, { ok: false, code: 'SEND_FAILED', message: 'The message could not be sent. Please try again later.' });
  }
}

export function GET() {
  return json(405, { ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
}
