'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, FileText, FolderKanban, Send } from 'lucide-react';
import { useProfile, useProjects } from '@/store/useContentStore';
import { launchApp } from '@/hooks/useWindowManager';

/** A compact desktop widget so first-time visitors know where to start. */
function WelcomeWidget({ reduced }) {
  const profile = useProfile();
  const featured = useProjects()[0];
  const actions = [
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'resume', label: 'Resume', icon: FileText },
    { id: 'contact', label: 'Contact', icon: Send },
  ];

  return (
    <motion.aside
      aria-label="Welcome"
      className="glass absolute top-12 right-5 z-10 hidden w-[300px] rounded-2xl p-4 shadow-float lg:block"
      initial={{ opacity: 0, x: reduced ? 0 : 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: reduced ? 0 : 0.8, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="font-mono text-[10px] tracking-[0.22em] text-cyan uppercase">Welcome, visitor</p>
      {profile.name ? <h2 className="mt-2 text-base font-semibold text-ink">{profile.name}</h2> : null}
      <p className="text-sm text-muted">{profile.role}</p>
      <p className="mt-2 text-xs leading-relaxed text-muted/90">
        Open an app from the desktop or the dock. Windows can be dragged, resized, minimised and stacked.
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {actions.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => launchApp(id)}
            className="flex flex-col items-center gap-1 rounded-xl border border-line bg-white/[0.03] py-2.5 text-[11px] text-ink/90 transition-colors hover:border-electric/40 hover:bg-primary/15"
          >
            <Icon size={15} className="text-electric" />
            {label}
          </button>
        ))}
      </div>
      {featured ? (
      <button
        type="button"
        onClick={() => launchApp('projects', { slug: featured.slug })}
        className="group mt-3 flex w-full items-center justify-between rounded-xl border border-line bg-gradient-to-r from-primary/15 to-transparent px-3 py-2.5 text-left transition-colors hover:border-electric/40"
      >
        <span>
          <span className="block text-[10px] tracking-wider text-muted uppercase">Featured case study</span>
          <span className="block text-sm font-medium text-ink">{featured.title}</span>
        </span>
        <ArrowUpRight size={16} className="text-electric transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
      ) : null}
    </motion.aside>
  );
}

export default memo(WelcomeWidget);
