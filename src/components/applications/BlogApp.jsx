'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Clock, Newspaper, Search, X } from 'lucide-react';
import { useAppWindow } from '@/context/DesktopContext';
import { useSystemStore } from '@/store/useSystemStore';
import { useContentStatus, usePosts } from '@/store/useContentStore';
import { sound } from '@/lib/sound';
import { cn } from '@/lib/utils';
import Markdown from '@/components/shared/Markdown';
import { AppScroll, Chip, Eyebrow, Notice } from './ui';

const formatDate = (ms) =>
  ms ? new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';

function matches(post, q) {
  if (!q) return true;
  const hay = [post.title, post.excerpt, ...post.tags].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

function Meta({ post, className }) {
  return (
    <p className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted', className)}>
      <time dateTime={post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined}>{formatDate(post.publishedAt)}</time>
      <span className="flex items-center gap-1">
        <Clock size={11} aria-hidden="true" /> {post.readingMinutes} min read
      </span>
    </p>
  );
}

function Article({ post, onBack }) {
  return (
    <AppScroll>
      <article className="mx-auto max-w-[720px] px-5 pt-4 pb-14 @xl:px-8">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 -ml-2 text-xs text-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
        >
          <ArrowLeft size={14} aria-hidden="true" /> All posts
        </button>
        {post.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.cover.src} alt={post.cover.alt} className="mb-6 aspect-[2/1] w-full rounded-2xl border border-line object-cover" />
        ) : null}
        <Meta post={post} />
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink @xl:text-3xl">{post.title}</h1>
        {post.excerpt ? <p className="mt-3 text-[15px] leading-relaxed text-muted">{post.excerpt}</p> : null}
        {post.tags.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {post.tags.map((t) => (
              <Chip key={t}>#{t}</Chip>
            ))}
          </div>
        ) : null}
        <hr className="my-7 border-line" />
        <Markdown source={post.body} />
      </article>
    </AppScroll>
  );
}

export default function BlogApp() {
  const { payload } = useAppWindow();
  const posts = usePosts();
  const status = useContentStatus();
  const reduced = useSystemStore((s) => s.device.reducedMotion);
  const [selected, setSelected] = useState(() => payload?.slug || null);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState(null);
  const listRef = useRef(null);
  const listScroll = useRef(0);

  useEffect(() => {
    if (payload?.slug) setSelected(payload.slug);
  }, [payload]);

  const tags = useMemo(() => Array.from(new Set(posts.flatMap((p) => p.tags))).slice(0, 16), [posts]);
  const filtered = useMemo(() => posts.filter((p) => (!tag || p.tags.includes(tag)) && matches(p, query)), [posts, tag, query]);
  const post = selected ? posts.find((p) => p.slug === selected) || null : null;

  const open = (slug) => {
    if (listRef.current) listScroll.current = listRef.current.scrollTop;
    sound?.play('click');
    setSelected(slug);
  };

  useEffect(() => {
    if (!post && listRef.current) listRef.current.scrollTop = listScroll.current;
  }, [post]);

  const motionProps = (dir) => ({
    className: 'absolute inset-0',
    initial: { opacity: 0, x: reduced ? 0 : dir * 24 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: reduced ? 0 : dir * 24 },
    transition: { duration: 0.25 },
  });

  return (
    <div className="@container relative h-full overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        {post ? (
          <motion.div key={`post-${post.slug}`} {...motionProps(1)}>
            <Article post={post} onBack={() => setSelected(null)} />
          </motion.div>
        ) : (
          <motion.div key="list" {...motionProps(-1)}>
            <AppScroll ref={listRef}>
              <div className="mx-auto max-w-[860px] px-5 pt-5 pb-12 @xl:px-8">
                <Eyebrow>Blog</Eyebrow>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">Writing &amp; notes</h2>

                {posts.length ? (
                  <div className="mt-5 flex flex-col gap-3 @lg:flex-row @lg:items-center">
                    <label className="relative flex-1">
                      <span className="sr-only">Search posts</span>
                      <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search posts"
                        className="h-9 w-full rounded-lg border border-line bg-white/[0.04] pr-8 pl-8 text-sm text-ink placeholder:text-muted/70 focus:border-electric/50 focus:outline-none"
                      />
                      {query ? (
                        <button
                          type="button"
                          onClick={() => setQuery('')}
                          aria-label="Clear search"
                          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
                        >
                          <X size={13} />
                        </button>
                      ) : null}
                    </label>
                    {tags.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((t) => (
                          <Chip key={t} active={tag === t} onClick={() => setTag(tag === t ? null : t)}>
                            #{t}
                          </Chip>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {!posts.length ? (
                  <div className="mt-10 grid place-items-center gap-3 text-center">
                    <Newspaper size={28} className="text-muted" aria-hidden="true" />
                    <p className="text-sm text-muted">
                      {status === 'loading' || status === 'idle' ? 'Loading posts…' : 'No posts have been published yet.'}
                    </p>
                  </div>
                ) : filtered.length ? (
                  <ul className="mt-6 grid gap-3">
                    {filtered.map((p, i) => (
                      <motion.li
                        key={p.id}
                        initial={{ opacity: 0, y: reduced ? 0 : 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: reduced ? 0 : i * 0.04, duration: 0.35 }}
                      >
                        <button
                          type="button"
                          onClick={() => open(p.slug)}
                          className="group flex w-full gap-4 rounded-2xl border border-line bg-surface/40 p-4 text-left transition-colors hover:border-electric/40 hover:bg-surface/80"
                        >
                          {p.cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.cover.src}
                              alt=""
                              loading="lazy"
                              className="hidden aspect-[4/3] w-36 shrink-0 rounded-xl border border-line object-cover @lg:block"
                            />
                          ) : null}
                          <span className="min-w-0 flex-1">
                            <Meta post={p} />
                            <span className="mt-1 block text-base font-semibold text-ink transition-colors group-hover:text-electric">{p.title}</span>
                            {p.excerpt ? <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-muted">{p.excerpt}</span> : null}
                            {p.tags.length ? (
                              <span className="mt-2.5 flex flex-wrap gap-1">
                                {p.tags.slice(0, 4).map((t) => (
                                  <span key={t} className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-px font-mono text-[10px] text-ink/70">
                                    #{t}
                                  </span>
                                ))}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                ) : (
                  <Notice tone="muted" className="mt-6">
                    No posts match that search.
                  </Notice>
                )}
              </div>
            </AppScroll>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
