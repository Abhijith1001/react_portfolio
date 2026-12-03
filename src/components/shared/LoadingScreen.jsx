import DevOSLogo from './DevOSLogo';

/** First paint (server-rendered) and fallback while client modules load. */
export default function LoadingScreen({ label = 'Starting DEV OS' }) {
  return (
    <div className="devos-loading fixed inset-0 grid place-items-center bg-void" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <DevOSLogo size={34} />
        <div className="h-[2px] w-36 overflow-hidden rounded-full bg-white/8">
          <div className="h-full w-1/3 animate-[loading-bar_1.2s_ease-in-out_infinite] rounded-full bg-electric" />
        </div>
        <p className="font-mono text-[11px] tracking-[0.25em] text-muted uppercase">{label}</p>
      </div>
      <style>{`@keyframes loading-bar{0%{transform:translateX(-110%)}100%{transform:translateX(330%)}}`}</style>
    </div>
  );
}
