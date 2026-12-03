'use client';

import { memo } from 'react';
import { cn } from '@/lib/utils';

/*
 * Illustrative product mockups, drawn with plain elements. They describe the
 * *kind* of interface each project has and are always labelled as
 * illustrations — they are not screenshots of the real products.
 */

const bar = (w, o = 0.16, extra = {}) => ({ width: w, background: `rgb(255 255 255 / ${o})`, ...extra });

function BrowserFrame({ url, children, accent }) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-white/10 bg-[#0b1220] shadow-[0_18px_40px_-20px_rgb(0_0_0/0.9)]">
      <div className="flex h-[9%] min-h-3 shrink-0 items-center gap-[3%] border-b border-white/5 bg-white/[0.03] px-[3%]">
        <span className="flex gap-[0.35em]">
          {['#f87171', '#fbbf24', '#34d399'].map((c) => (
            <span key={c} className="h-[0.42em] w-[0.42em] rounded-full opacity-70" style={{ background: c }} />
          ))}
        </span>
        <span className="flex h-[55%] flex-1 items-center rounded-sm bg-white/[0.06] px-[2%] font-mono text-[0.5em] text-white/40">
          {url}
        </span>
        <span className="h-[0.5em] w-[0.5em] rounded-full" style={{ background: accent, opacity: 0.8 }} />
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  );
}

function Commerce({ accent }) {
  return (
    <BrowserFrame url="your-store.example" accent={accent}>
      <div className="flex h-full flex-col gap-[5%] p-[4%]">
        <div className="flex items-center justify-between">
          <span className="h-[0.55em] rounded-full" style={bar('22%', 0.5)} />
          <span className="flex gap-[0.6em]">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-[0.4em] w-[2.2em] rounded-full bg-white/15" />
            ))}
          </span>
        </div>
        <div
          className="flex h-[30%] items-center rounded-md px-[5%]"
          style={{ background: `linear-gradient(120deg, ${accent}55, ${accent}10)` }}
        >
          <div className="flex w-1/2 flex-col gap-[0.5em]">
            <span className="h-[0.7em] rounded-full" style={bar('90%', 0.75)} />
            <span className="h-[0.45em] rounded-full" style={bar('60%', 0.35)} />
            <span className="mt-[0.3em] h-[1.1em] w-[38%] rounded" style={{ background: accent }} />
          </div>
        </div>
        <div className="grid flex-1 grid-cols-4 gap-[3%]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-[8%] rounded-md bg-white/[0.04] p-[6%]">
              <div className="flex-1 rounded" style={{ background: `linear-gradient(160deg, ${accent}${i % 2 ? '40' : '28'}, transparent)` }} />
              <span className="h-[0.4em] rounded-full" style={bar('80%', 0.3)} />
              <span className="h-[0.4em] rounded-full" style={bar('40%', 0.5)} />
            </div>
          ))}
        </div>
      </div>
    </BrowserFrame>
  );
}

function Enterprise({ accent }) {
  return (
    <BrowserFrame url="operations.dashboard" accent={accent}>
      <div className="flex h-full">
        <div className="flex w-[18%] flex-col gap-[0.7em] border-r border-white/5 p-[3%]">
          <span className="h-[0.6em] rounded-full" style={bar('80%', 0.45)} />
          {['Boards', 'Campaigns', 'Clients', 'Billing', 'Reports'].map((l, i) => (
            <span key={l} className="h-[0.42em] rounded-full" style={bar(`${60 + (i % 3) * 12}%`, i === 1 ? 0.55 : 0.16)} />
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-[4%] p-[3.5%]">
          <div className="grid grid-cols-3 gap-[3%]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-md border border-white/5 bg-white/[0.03] p-[6%]">
                <span className="block h-[0.38em] rounded-full" style={bar('50%', 0.25)} />
                <span className="mt-[0.5em] block h-[0.8em] rounded" style={bar('35%', 0.7, { background: i === 1 ? accent : undefined })} />
              </div>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-[1.4fr_1fr] gap-[3%]">
            <div className="flex flex-col gap-[0.55em] rounded-md border border-white/5 bg-white/[0.03] p-[4%]">
              {[0, 1, 2, 3, 4].map((r) => (
                <div key={r} className="flex items-center gap-[4%]">
                  <span className="h-[0.42em] flex-1 rounded-full bg-white/15" />
                  <span className="h-[0.42em] w-[18%] rounded-full bg-white/10" />
                  <span
                    className="h-[0.6em] w-[16%] rounded-sm"
                    style={{ background: r % 3 === 0 ? `${accent}aa` : 'rgb(255 255 255 / 0.12)' }}
                  />
                </div>
              ))}
            </div>
            <div className="relative overflow-hidden rounded-md border border-white/5 bg-[#0d1a2b]">
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    'linear-gradient(rgb(255 255 255 / 0.06) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.06) 1px, transparent 1px)',
                  backgroundSize: '18% 22%',
                }}
              />
              {[
                [22, 30],
                [60, 22],
                [44, 62],
                [76, 70],
                [30, 78],
              ].map(([x, y], i) => (
                <span
                  key={i}
                  className="absolute h-[0.6em] w-[0.6em] -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{ left: `${x}%`, top: `${y}%`, background: i % 2 ? accent : '#94a3b8', boxShadow: `0 0 0.6em ${accent}` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

function Phone({ accent, variant, className }) {
  return (
    <div className={cn('flex h-full flex-col overflow-hidden rounded-[1.1em] border border-white/15 bg-[#0b1220] p-[5%] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.9)]', className)}>
      <span className="mx-auto mb-[8%] h-[0.35em] w-[30%] rounded-full bg-white/15" />
      {variant === 'chef' ? (
        <div className="flex flex-1 flex-col gap-[6%]">
          <span className="h-[0.55em] rounded-full" style={bar('55%', 0.5)} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-[6%] rounded-md bg-white/[0.05] p-[6%]">
              <span className="h-[1.6em] w-[1.6em] shrink-0 rounded-md" style={{ background: `${accent}${i ? '44' : '99'}` }} />
              <span className="flex flex-1 flex-col gap-[0.35em]">
                <span className="h-[0.38em] rounded-full" style={bar('80%', 0.35)} />
                <span className="h-[0.38em] rounded-full" style={bar('45%', 0.18)} />
              </span>
            </div>
          ))}
          <span className="mt-auto h-[1.3em] rounded-md" style={{ background: accent }} />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-[6%]">
          <div className="relative h-[38%] overflow-hidden rounded-md bg-[#10233a]">
            <svg viewBox="0 0 100 60" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 40 Q 30 10 55 32 T 100 18" stroke="rgb(255 255 255 / 0.18)" strokeWidth="3" fill="none" />
              <path d="M10 60 L 40 0" stroke="rgb(255 255 255 / 0.1)" strokeWidth="2" />
            </svg>
            <span className="absolute top-[40%] left-[52%] h-[0.7em] w-[0.7em] rounded-full" style={{ background: accent, boxShadow: `0 0 0.8em ${accent}` }} />
          </div>
          <div className="grid grid-cols-2 gap-[6%]">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-[0.3em] rounded-md bg-white/[0.05] p-[8%]">
                <span className="h-[1.3em] rounded" style={{ background: `${accent}${i % 2 ? '30' : '55'}` }} />
                <span className="h-[0.35em] rounded-full" style={bar('70%', 0.3)} />
              </div>
            ))}
          </div>
          <span className="mt-auto h-[1.3em] rounded-md bg-white/10" />
        </div>
      )}
    </div>
  );
}

function Mobile({ accent }) {
  return (
    <div className="flex h-full items-center justify-center gap-[6%] px-[8%] py-[2%]">
      <Phone accent={accent} variant="order" className="aspect-[9/18] h-[96%]" />
      <Phone accent={accent} variant="chef" className="aspect-[9/18] h-[86%] opacity-90" />
    </div>
  );
}

function Reader({ accent }) {
  return (
    <BrowserFrame url="read-and-listen" accent={accent}>
      <div className="flex h-full flex-col p-[4%]">
        <div className="flex items-center justify-between">
          <span className="h-[0.5em] rounded-full" style={bar('24%', 0.4)} />
          <span className="flex gap-[0.5em]">
            {['EN', 'ML', 'HI'].map((l, i) => (
              <span
                key={l}
                className="rounded px-[0.5em] py-[0.15em] font-mono text-[0.45em]"
                style={{ background: i === 0 ? `${accent}55` : 'rgb(255 255 255 / 0.08)', color: 'rgb(255 255 255 / 0.7)' }}
              >
                {l}
              </span>
            ))}
          </span>
        </div>
        <div className="mt-[4%] flex flex-1 flex-col gap-[5%]">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-md border p-[3%]"
              style={{ borderColor: i === 1 ? `${accent}88` : 'rgb(255 255 255 / 0.06)', background: i === 1 ? `${accent}18` : 'transparent' }}
            >
              <div className="flex flex-col items-end gap-[0.4em]">
                <span className="h-[0.6em] rounded-full" style={bar(`${70 - i * 12}%`, 0.55)} />
                <span className="h-[0.6em] rounded-full" style={bar(`${48 + i * 8}%`, 0.55)} />
              </div>
              <span className="mt-[0.6em] block h-[0.38em] rounded-full" style={bar('62%', 0.2)} />
            </div>
          ))}
        </div>
        <div className="mt-[3%] flex items-center gap-[3%] rounded-full bg-white/[0.05] px-[3%] py-[1.6%]">
          <span className="grid h-[1.3em] w-[1.3em] place-items-center rounded-full" style={{ background: accent }}>
            <span className="ml-[0.1em] h-0 w-0 border-y-[0.3em] border-l-[0.45em] border-y-transparent border-l-white" />
          </span>
          <span className="relative h-[0.3em] flex-1 rounded-full bg-white/10">
            <span className="absolute inset-y-0 left-0 w-[42%] rounded-full" style={{ background: accent }} />
          </span>
          <span className="font-mono text-[0.45em] text-white/50">1.0×</span>
        </div>
      </div>
    </BrowserFrame>
  );
}

function DesktopCompanion({ accent }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-[#16325c] via-[#0f1d33] to-[#0a1220] shadow-[0_18px_40px_-20px_rgb(0_0_0/0.9)]">
      <div className="absolute top-[14%] left-[8%] w-[34%] rounded-md border border-white/10 bg-[#0b1220]/80 p-[3%]">
        <span className="block h-[0.45em] rounded-full" style={bar('60%', 0.45)} />
        {[0, 1, 2].map((i) => (
          <span key={i} className="mt-[0.55em] flex items-center gap-[0.5em]">
            <span className="h-[0.6em] w-[0.6em] rounded-sm border border-white/30" style={{ background: i === 0 ? accent : 'transparent' }} />
            <span className="h-[0.4em] flex-1 rounded-full bg-white/15" />
          </span>
        ))}
      </div>
      <div className="absolute right-[24%] bottom-[30%] rounded-lg border border-white/15 bg-white px-[0.8em] py-[0.45em] text-[0.55em] font-medium text-slate-800 shadow-lg">
        Stand-up in 5 min!
        <span className="absolute right-[18%] -bottom-[0.45em] h-[0.9em] w-[0.9em] rotate-45 bg-white" />
      </div>
      {/* the buddy */}
      <div className="absolute right-[14%] bottom-[12.5%] flex h-[16%] w-[9%] flex-col items-center">
        <span className="h-[48%] w-[78%] rounded-full" style={{ background: accent }} />
        <span className="-mt-[6%] h-[52%] w-full rounded-t-[40%] rounded-b-md" style={{ background: `${accent}cc` }} />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-[12%] items-center gap-[1.5%] border-t border-white/10 bg-[#0b1220]/90 px-[3%]">
        <span className="h-[50%] w-[2.6%] rounded-sm" style={{ background: accent }} />
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-[50%] w-[2.6%] rounded-sm bg-white/15" />
        ))}
        <span className="ml-auto font-mono text-[0.45em] text-white/50">09:41</span>
      </div>
    </div>
  );
}

function EventSite({ accent }) {
  return (
    <BrowserFrame url="event-2026" accent={accent}>
      <div className="flex h-full flex-col">
        <div
          className="relative flex h-[58%] flex-col justify-center gap-[0.55em] px-[6%]"
          style={{ background: `radial-gradient(90% 120% at 80% 0%, ${accent}55, transparent 60%), linear-gradient(180deg, #13213a, #0b1220)` }}
        >
          <span className="h-[0.38em] w-[18%] rounded-full" style={{ background: accent }} />
          <span className="h-[0.95em] rounded" style={bar('58%', 0.8)} />
          <span className="h-[0.95em] rounded" style={bar('40%', 0.8)} />
          <span className="mt-[0.4em] flex gap-[0.6em]">
            <span className="h-[1.2em] w-[18%] rounded" style={{ background: accent }} />
            <span className="h-[1.2em] w-[14%] rounded border border-white/25" />
          </span>
        </div>
        <div className="grid flex-1 grid-cols-3 gap-[3%] p-[4%]">
          {['Schedule', 'Speakers', 'Tickets'].map((l, i) => (
            <div key={l} className="flex flex-col justify-between rounded-md border border-white/5 bg-white/[0.03] p-[6%]">
              <span className="h-[0.4em] rounded-full" style={bar('60%', 0.35)} />
              <span className="h-[0.7em] rounded" style={bar('40%', i === 2 ? 0.9 : 0.2, i === 2 ? { background: accent } : {})} />
            </div>
          ))}
        </div>
      </div>
    </BrowserFrame>
  );
}

const MOCKUPS = { commerce: Commerce, enterprise: Enterprise, mobile: Mobile, reader: Reader, desktop: DesktopCompanion, event: EventSite };

/**
 * `fontSize` scales every element (they are sized in em), so the same mockup
 * works as a card thumbnail and as a case-study hero.
 */
function ProjectMockup({ type, accent = '#3B82F6', label = true, fontSize = 12, className }) {
  const Cmp = MOCKUPS[type] || Commerce;
  return (
    <div
      className={cn('relative aspect-[16/10] w-full select-none', className)}
      style={{ fontSize }}
      role="img"
      aria-label="Illustrative mockup, not a screenshot of the product"
    >
      <Cmp accent={accent} />
      {label ? (
        <span className="absolute right-2 bottom-2 rounded-md border border-white/10 bg-black/60 px-1.5 py-0.5 font-mono text-[9.5px] tracking-wide text-white/70 backdrop-blur-sm">
          Illustrative mockup
        </span>
      ) : null}
    </div>
  );
}

export default memo(ProjectMockup);
