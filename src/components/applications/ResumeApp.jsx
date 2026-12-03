'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, ExternalLink, FileText, Info, Printer, ZoomIn, ZoomOut } from 'lucide-react';
import { useExperience, useProfile, useResumeFile } from '@/store/useContentStore';
import { useAppWindow } from '@/context/DesktopContext';
import { useSystemStore } from '@/store/useSystemStore';
import { clamp } from '@/lib/utils';
import Button from '../shared/Button';
import ResumeDocument from './resume/ResumeDocument';

const PAPER_WIDTH = 794; // A4 at 96 dpi

/** The `download` attribute only works for same-origin and data: URLs. */
function canDownloadInline(url) {
  if (url.startsWith('data:')) return true;
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

/**
 * URL to show or open the PDF with. Browsers refuse to open data: URLs in a new
 * tab, so a data: URL (local preview uploads) becomes a blob: URL.
 */
function usePdfSource(url) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    if (!url || !url.startsWith('data:')) {
      setSrc(url || null);
      return undefined;
    }
    let alive = true;
    let objectUrl = null;
    fetch(url)
      .then((r) => r.blob())
      .then((blob) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => alive && setSrc(url));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  return src;
}

export default function ResumeApp() {
  const { payload, isMobile } = useAppWindow();
  const developerMode = useSystemStore((s) => s.developerMode);
  const wrapRef = useRef(null);
  const [fitScale, setFitScale] = useState(1);
  const [zoom, setZoom] = useState(null); // null = fit to width
  const [printRoot, setPrintRoot] = useState(null);
  const [hint, setHint] = useState(null);
  const handled = useRef(null);
  const profile = useProfile();
  const experience = useExperience();
  const resume = useResumeFile();
  const hasPdf = Boolean(resume?.url);
  const pdfSrc = usePdfSource(resume?.url);
  // Phones (and any browser without a built-in PDF viewer) cannot show a PDF inside the page.
  const [inlinePdf, setInlinePdf] = useState(true);
  const hiddenEntries = experience.filter((e) => e.pending).length;

  useEffect(() => setPrintRoot(document.getElementById('print-root')), []);
  useEffect(() => setInlinePdf(!isMobile && navigator.pdfViewerEnabled !== false), [isMobile]);

  const openPdf = useCallback(() => {
    if (pdfSrc) window.open(pdfSrc, '_blank', 'noopener,noreferrer');
  }, [pdfSrc]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setFitScale(clamp((entry.contentRect.width - 32) / PAPER_WIDTH, 0.3, 1.25)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasPdf]); // The paper view (and wrapRef) only exists without an uploaded PDF.

  const print = useCallback(() => {
    // An uploaded PDF is printed from the browser's PDF viewer.
    if (hasPdf) {
      openPdf();
      return;
    }
    // Give the portal a frame to render before opening the dialog.
    requestAnimationFrame(() => window.print());
  }, [hasPdf, openPdf]);

  const download = useCallback(() => {
    if (hasPdf) {
      const a = document.createElement('a');
      a.href = resume.url;
      if (canDownloadInline(resume.url)) {
        a.download = resume.fileName || 'resume.pdf';
      } else {
        // Uploaded files live on Skapi's CDN (another origin): open the PDF in a new tab instead.
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }
    setHint('In the print dialog, choose “Save as PDF” as the destination.');
    setTimeout(print, 350);
  }, [hasPdf, resume, print]);

  useEffect(() => {
    if (!hint) return undefined;
    const id = setTimeout(() => setHint(null), 6000);
    return () => clearTimeout(id);
  }, [hint]);

  // Terminal shortcuts: `resume --download` / `resume --print`.
  useEffect(() => {
    if (!payload?.action || !printRoot || handled.current === payload._ts) return;
    handled.current = payload._ts;
    if (payload.action === 'download') download();
    if (payload.action === 'print') print();
  }, [payload, printRoot, download, print]);

  const scale = zoom ?? fitScale;

  return (
    <div className="@container flex h-full flex-col bg-[#0c1422]">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-navy/90 px-3 py-2">
        <div className="mr-auto min-w-0">
          <h2 className="truncate text-sm font-semibold text-ink">{profile.name ? `${profile.name} — Resume` : 'Resume'}</h2>
          <p className="truncate text-[11px] text-muted">{hasPdf ? resume.fileName || 'Resume PDF' : 'Generated from portfolio data'}</p>
        </div>
        {hasPdf ? (
          // The PDF viewer has its own zoom and print controls.
          <Button size="sm" onClick={openPdf} disabled={!pdfSrc}>
            <ExternalLink size={14} /> Open
          </Button>
        ) : (
          <>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom(clamp(scale - 0.1, 0.3, 1.6))}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-white/[0.06] hover:text-ink"
                aria-label="Zoom out"
              >
                <ZoomOut size={15} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(null)}
                className="h-8 rounded-lg px-2 font-mono text-[11px] text-muted tabular-nums hover:bg-white/[0.06] hover:text-ink"
                title="Fit to width"
              >
                {zoom === null ? 'Fit' : `${Math.round(scale * 100)}%`}
              </button>
              <button
                type="button"
                onClick={() => setZoom(clamp(scale + 0.1, 0.3, 1.6))}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-white/[0.06] hover:text-ink"
                aria-label="Zoom in"
              >
                <ZoomIn size={15} />
              </button>
            </div>
            <Button size="sm" onClick={print}>
              <Printer size={14} /> Print
            </Button>
          </>
        )}
        <Button size="sm" variant="primary" onClick={download}>
          <Download size={14} /> Download PDF
        </Button>
      </div>

      <AnimatePresence>
        {hint ? (
          <motion.div
            className="flex shrink-0 items-center gap-2 border-b border-electric/20 bg-primary/10 px-3 py-2 text-xs text-ink/90"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            role="status"
          >
            <Info size={14} className="text-electric" /> {hint}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {hasPdf ? (
        inlinePdf ? (
          <div className="min-h-0 flex-1 bg-[#525659]">
            {pdfSrc ? (
              <iframe key={pdfSrc} src={`${pdfSrc}#view=FitH`} title={`${profile.name || 'Resume'} (PDF)`} className="block h-full w-full border-0" />
            ) : null}
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 place-items-center overflow-auto p-6">
            <div className="max-w-xs text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface/70 text-electric">
                <FileText size={24} />
              </span>
              <p className="mt-4 break-words text-sm font-medium text-ink">{resume.fileName || 'Resume PDF'}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">This browser can&apos;t show the PDF here. Open it, or download it.</p>
              <div className="mt-5 flex justify-center gap-2">
                <Button size="sm" onClick={openPdf} disabled={!pdfSrc}>
                  <ExternalLink size={14} /> Open
                </Button>
                <Button size="sm" variant="primary" onClick={download}>
                  <Download size={14} /> Download
                </Button>
              </div>
            </div>
          </div>
        )
      ) : (
        <div ref={wrapRef} className="min-h-0 flex-1 overflow-auto p-4 scrollbar-thin">
          <div className="mx-auto shadow-[0_24px_60px_-20px_rgb(0_0_0/0.8)]" style={{ width: PAPER_WIDTH, zoom: scale }}>
            <ResumeDocument className="min-h-[1123px] px-14 py-12" />
          </div>
          {developerMode && hiddenEntries ? (
            <p className="mx-auto mt-3 max-w-md text-center font-mono text-[10.5px] text-cyan/80">
              developer mode · {hiddenEntries} experience entr{hiddenEntries > 1 ? 'ies are' : 'y is'} hidden until details are added in src/data/experience.js
            </p>
          ) : null}
        </div>
      )}

      {printRoot && !hasPdf ? createPortal(<ResumeDocument />, printRoot) : null}
    </div>
  );
}
