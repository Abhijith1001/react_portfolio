'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useShallow } from 'zustand/react/shallow';
import { useSystemStore } from '@/store/useSystemStore';
import { useContentStore } from '@/store/useContentStore';
import { useDeviceSetup } from '@/hooks/useDeviceSetup';
import LoadingScreen from './shared/LoadingScreen';
import SoundManager from './shared/SoundManager';

const IntroController = dynamic(() => import('./intro/IntroController'), {
  ssr: false,
  loading: () => <LoadingScreen />,
});
const Desktop = dynamic(() => import('./desktop/Desktop'), { ssr: false });
const MobileLauncher = dynamic(() => import('./desktop/MobileLauncher'), { ssr: false });
const Cursor = dynamic(() => import('./shared/Cursor'), { ssr: false });

/**
 * Root of the experience. Chooses intro vs. workspace and desktop vs. mobile
 * once device capabilities are known on the client.
 */
export default function DevOS() {
  useDeviceSetup();

  const { device, booted, introMounted, desktopMounted } = useSystemStore(
    useShallow((s) => ({
      device: s.device,
      booted: s.booted,
      introMounted: s.introMounted,
      desktopMounted: s.desktopMounted,
    })),
  );
  const boot = useSystemStore((s) => s.boot);
  const hydratePreferences = useSystemStore((s) => s.hydratePreferences);
  const loadContent = useContentStore((s) => s.load);

  useEffect(() => {
    hydratePreferences();
    // Live content (admin panel) loads in the background; static data shows meanwhile.
    loadContent();
  }, [hydratePreferences, loadContent]);

  useEffect(() => {
    if (device.ready && !booted) boot();
  }, [device.ready, booted, boot]);

  if (!device.ready || !booted) return <LoadingScreen />;

  const mobile = device.tier === 'mobile';
  // The cursor accent runs on the desktop only: during the 3D intro every
  // main-thread millisecond goes to the scene.
  const customCursor = device.tier === 'desktop' && device.finePointer && !device.reducedMotion && desktopMounted && !introMounted;

  return (
    <>
      <SoundManager />
      {introMounted ? <IntroController /> : null}
      {desktopMounted ? mobile ? <MobileLauncher /> : <Desktop /> : null}
      {customCursor ? <Cursor /> : null}
    </>
  );
}
