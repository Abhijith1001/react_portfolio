'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildAboutCards } from './aboutCards';
import { sound } from '@/lib/sound';

const CARD_MS = 4600;

/** Accent colour at an alpha, from a #rrggbb hex. */
function tint(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${a})`;
}

function Chip({ children, accent, mono }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11.5px] leading-none text-ink/90 ${mono ? 'font-mono' : ''}`}
      style={{ background: tint(accent, 0.1), borderColor: tint(accent, 0.35) }}
    >
      {children}
    </span>
  );
}

function CardBody({ card }) {
  const { accent } = card;
  switch (card.layout) {
    case 'hello':
      return (
        <>
          <div className="flex items-center gap-4">
            <span
              className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-lg font-bold text-[#04111f]"
              style={{ background: `linear-gradient(135deg, ${accent}, #3B82F6)`, boxShadow: `0 0 0 4px ${tint(accent, 0.18)}` }}
            >
              {card.initials}
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-2xl font-bold tracking-tight text-ink">{card.title}</h3>
              <p className="truncate text-sm font-medium" style={{ color: accent }}>
                {card.subtitle}
              </p>
            </div>
          </div>
          <p className="mt-4 text-[13.5px] leading-relaxed text-[#AEBBCD]">{card.body}</p>
          {card.chips?.length ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {card.chips.map((c) => (
                <Chip key={c} accent={accent}>
                  {c}
                </Chip>
              ))}
            </div>
          ) : null}
        </>
      );
    case 'statement': {
      const words = card.title.split(' ');
      const tail = words.splice(-3).join(' ');
      return (
        <>
          <h3 className="text-[25px] leading-[1.12] font-extrabold tracking-tight text-ink">
            {words.join(' ')}{' '}
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(90deg, ${accent}, #60A5FA)` }}>
              {tail}
            </span>
          </h3>
          <p className="mt-4 text-[13.5px] leading-relaxed text-[#AEBBCD]">{card.body}</p>
        </>
      );
    }
    case 'grid':
      return (
        <>
          <h3 className="text-2xl font-bold tracking-tight text-ink">{card.title}</h3>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {card.items.map((label) => (
              <li key={label} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.035] px-2.5 py-2 text-[12px] leading-snug text-[#DCE3EE]">
                <span className="h-2 w-2 shrink-0 rounded-[3px]" style={{ background: accent }} />
                {label}
              </li>
            ))}
          </ul>
        </>
      );
    case 'experience':
      return (
        <>
          <h3 className="text-2xl font-bold tracking-tight text-ink">{card.title}</h3>
          <p className="mt-0.5 text-[12.5px] font-medium" style={{ color: accent }}>
            {card.subtitle}
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-[#AEBBCD]">{card.body}</p>
          {card.stats?.length ? (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {card.stats.map((s) => (
                <div key={s.label} className="rounded-lg border px-2.5 py-2" style={{ background: tint(accent, 0.07), borderColor: tint(accent, 0.28) }}>
                  <p className="text-xl font-bold" style={{ color: accent }}>
                    {s.value}
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-tight text-[#AEBBCD]">{s.label}</p>
                </div>
              ))}
            </div>
          ) : null}
          {card.note ? <p className="mt-2 font-mono text-[9.5px] tracking-[0.14em] text-muted/70 uppercase">{card.note}</p> : null}
        </>
      );
    case 'stack':
      return (
        <>
          <h3 className="text-2xl font-bold tracking-tight text-ink">{card.title}</h3>
          <dl className="mt-3 space-y-2">
            {card.rows.map((row) => (
              <div key={row.label} className="flex items-start gap-3">
                <dt className="w-[68px] shrink-0 pt-1 font-mono text-[10px] tracking-[0.16em] text-muted uppercase">{row.label}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {row.items.map((i) => (
                    <Chip key={i} accent={accent}>
                      {i}
                    </Chip>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </>
      );
    case 'principles':
      return (
        <>
          <h3 className="text-2xl font-bold tracking-tight text-ink">{card.title}</h3>
          <ol className="mt-3 space-y-3">
            {card.items.map((it, i) => (
              <li key={it.title} className="flex gap-3">
                <span className="font-mono text-[12px] font-bold" style={{ color: accent }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="border-l pl-3" style={{ borderColor: tint(accent, 0.35) }}>
                  <p className="text-[14px] font-semibold text-ink">{it.title}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-[#AEBBCD]">{it.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </>
      );
    default:
      return (
        <>
          <h3 className="text-[26px] font-extrabold tracking-tight text-ink">{card.title}</h3>
          <p className="mt-3 text-[13.5px] leading-relaxed text-[#AEBBCD]">{card.body}</p>
          {card.chips?.length ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {card.chips.map((c) => (
                <Chip key={c} accent={accent} mono>
                  {c}
                </Chip>
              ))}
            </div>
          ) : null}
        </>
      );
  }
}

/** One "about me" card, styled like the panels in the 3D aisle. */
export function AboutCard({ card }) {
  const { accent } = card;
  return (
    <article
      className="relative overflow-hidden rounded-2xl border border-white/[0.14] p-5"
      style={{
        background: `radial-gradient(120% 70% at 10% 0%, ${tint(accent, 0.16)}, transparent 60%), linear-gradient(180deg, rgb(17 29 50 / 0.97), rgb(6 10 19 / 0.97))`,
        boxShadow: `0 0 0 1px ${tint(accent, 0.08)}, 0 24px 60px -24px ${tint(accent, 0.45)}`,
      }}
    >
      <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${accent}, ${tint(accent, 0.2)} 60%, transparent)` }} />
      {[
        'top-2.5 left-2.5 border-t-2 border-l-2',
        'top-2.5 right-2.5 border-t-2 border-r-2',
        'bottom-2.5 left-2.5 border-b-2 border-l-2',
        'right-2.5 bottom-2.5 border-r-2 border-b-2',
      ].map((pos) => (
        <span key={pos} aria-hidden="true" className={`absolute h-4 w-4 ${pos}`} style={{ borderColor: tint(accent, 0.85) }} />
      ))}
      <div className="mb-4 flex items-center justify-between font-mono text-[10px] tracking-[0.22em]">
        <span style={{ color: accent }}>
          {String(card.index + 1).padStart(2, '0')} · {card.kicker}
        </span>
        <span className="flex items-center gap-1.5 text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> LIVE
        </span>
      </div>
      <CardBody card={card} />
      {card.footer || card.cta ? (
        <p className="mt-4 border-t border-white/10 pt-3 font-mono text-[9.5px] tracking-[0.16em]" style={{ color: card.cta ? accent : undefined }}>
          <span className={card.cta ? '' : 'text-muted/80'}>{card.cta ? `${card.cta} →` : card.footer}</span>
        </p>
      ) : null}
    </article>
  );
}

/**
 * The 2D intro's version of the walk: the "about me" cards dealt one at a
 * time over the server aisle. Auto-advances; tap, swipe or ← → to step.
 * The timer holds while the intro is paused, while the mouse is over the
 * card, and while keyboard focus is in the deck, then goes on from where it was.
 */
export default function AboutDeck({ onDone, paused = false }) {
  const cards = useMemo(buildAboutCards, []);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const holding = paused || hovered || focused;
  const indexRef = useRef(0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const finished = useRef(false);

  const next = useCallback(() => {
    const i = indexRef.current;
    if (i + 1 >= cards.length) {
      if (!finished.current) {
        finished.current = true;
        doneRef.current?.();
      }
      return;
    }
    sound?.play('hover');
    indexRef.current = i + 1;
    setIndex(i + 1);
  }, [cards.length]);
  const prev = useCallback(() => {
    indexRef.current = Math.max(0, indexRef.current - 1);
    setIndex(indexRef.current);
  }, []);

  // Time already spent on the current card, kept across holds.
  const clock = useRef({ index: -1, spent: 0 });
  useEffect(() => {
    if (clock.current.index !== index) clock.current = { index, spent: 0 };
    if (holding) return undefined;
    const started = performance.now();
    const id = setTimeout(next, Math.max(0, CARD_MS - clock.current.spent));
    return () => {
      clearTimeout(id);
      clock.current.spent += performance.now() - started;
    };
  }, [index, holding, next]);

  // (Space pauses the whole intro; the controller handles it.)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const touch = useRef(null);
  const card = cards[index];

  return (
    <motion.div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 pt-14 pb-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      role="region"
      aria-roledescription="carousel"
      aria-label="About the developer"
      onFocus={(e) => {
        // Keyboard focus only: a clicked button keeps focus but should not hold the deck.
        if (e.target.matches?.(':focus-visible')) setFocused(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      onTouchStart={(e) => {
        touch.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        const end = e.changedTouches[0]?.clientX;
        touch.current = null;
        if (start == null || end == null) return;
        if (end - start > 50) prev();
        else if (start - end > 50) next();
      }}
    >
      <div
        className="w-full max-w-[460px]"
        aria-live="polite"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.98 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            onClick={next}
            className="cursor-pointer"
          >
            <AboutCard card={card} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-5 flex w-full max-w-[460px] items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {cards.map((c, i) => (
            <span key={c.id} className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              {i < index ? <span className="absolute inset-0" style={{ background: tint(c.accent, 0.6) }} /> : null}
              {i === index ? (
                <span
                  key={`fill${index}`}
                  className="absolute inset-0 origin-left"
                  style={{
                    background: c.accent,
                    animation: `deck-fill ${CARD_MS}ms linear forwards`,
                    animationPlayState: holding ? 'paused' : 'running',
                  }}
                />
              ) : null}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={prev}
          disabled={index === 0}
          aria-label="Previous card"
          className="grid h-8 w-8 place-items-center rounded-full border border-line bg-[#070b12]/85 text-ink disabled:opacity-35"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          onClick={next}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-[#070b12]/85 px-3 text-[11px] font-medium text-ink"
        >
          {index + 1 >= cards.length ? 'Continue' : 'Next'} <ChevronRight size={13} />
        </button>
      </div>
      <style>{'@keyframes deck-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}'}</style>
    </motion.div>
  );
}
