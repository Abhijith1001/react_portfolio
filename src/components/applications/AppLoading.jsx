import { LoaderCircle } from 'lucide-react';

export default function AppLoading() {
  return (
    <div className="grid h-full min-h-[200px] place-items-center" role="status">
      <div className="flex items-center gap-2 font-mono text-xs text-muted">
        <LoaderCircle size={15} className="animate-spin text-electric" /> Loading application…
      </div>
    </div>
  );
}
