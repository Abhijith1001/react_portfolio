'use client';

import { AnimatePresence } from 'framer-motion';
import { useWindowStore } from '@/store/useWindowStore';
import AppWindow from './AppWindow';

/** Renders every open window; stacking is handled by each window's z-index. */
export default function WindowManager() {
  const order = useWindowStore((s) => s.order);
  return (
    <div className="pointer-events-none absolute inset-0 z-20 [&>*]:pointer-events-auto">
      <AnimatePresence>
        {order.map((appId) => (
          <AppWindow key={appId} appId={appId} />
        ))}
      </AnimatePresence>
    </div>
  );
}
