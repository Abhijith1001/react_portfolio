'use client';

import { Component, createRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import BootSequence from './BootSequence';
import MonitorScreen from './MonitorScreen';
import CompactServerRoom from './CompactServerRoom';
import { InspectPanel, PowerPrompt, WalkHUD } from './IntroHUD';
import AboutDeck from './AboutDeck';
import { cardText } from './aboutCards';
import { SCREEN_PX, detectGpuTier } from './sceneConfig';
import { useSystemStore } from '@/store/useSystemStore';
import { launchApp } from '@/hooks/useWindowManager';
import { sound } from '@/lib/sound';
import { cn } from '@/lib/utils';

const ServerRoomScene = dynamic(() => import('./ServerRoomScene'), { ssr: false });

const GRAPHICS_TIMEOUT = 9000;
const WHEEL_METRES = 0.0055; // walk distance per wheel pixel

/** If WebGL or the 3D chunk fails, fall back to the 2D intro instead of a blank screen. */
class SceneBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    this.props.onError?.(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const createDirector = () => ({
  mode: 'standby', // standby | walk | arrived
  power: 0,
  leds: 0,
  monitor: 0,
  zoom: 0,
  walk: 0,
  walkTarget: 0,
  walkInput: 0,
  autoWalk: false,
  autoRamp: 0,
  autoHoldUntil: 0,
  arrived: false,
  onArrive: null,
  look: { x: 0, y: 0 },
  yaw: 0,
  pitch: 0,
  bob: 0,
  inspect: -1,
  inspectWalk: 0,
  inspectSide: 0,
  inspectBlend: 0,
  sled: 0,
  sledRack: -1,
  hoverRack: -1,
  interactive: false,
});

/**
 * Orchestrates the intro.
 *   3D:      boot → standby (hold to power up) → walk the cold aisle → hello → login → entering
 *   compact: boot → scene (2D aisle) → hello → login → entering
 * The 3D scene reads a shared mutable `director`; this component writes it
 * from timelines and visitor input. Skip/Escape jumps straight to DEV OS.
 */
export default function IntroController() {
  const { device, soundEnabled } = useSystemStore(useShallow((s) => ({ device: s.device, soundEnabled: s.soundEnabled })));
  const toggleSound = useSystemStore((s) => s.toggleSound);
  const enterDesktop = useSystemStore((s) => s.enterDesktop);
  const unmountIntro = useSystemStore((s) => s.unmountIntro);

  const reduced = device.reducedMotion;
  const touch = device.isTouch && !device.finePointer;
  const [mode, setMode] = useState(() => {
    if (reduced) return 'reduced';
    if (device.tier === 'mobile' || !device.webgl) return 'compact';
    return '3d';
  });
  const gpuTier = useMemo(() => {
    if (mode !== '3d') return 'low';
    const tier = detectGpuTier();
    // Tablets (and small windows) stay on the lighter settings even with a strong GPU.
    return device.tier === 'tablet' && tier === 'high' ? 'standard' : tier;
  }, [mode, device.tier]);
  const [graphics, setGraphics] = useState(() => (mode === '3d' ? 'pending' : device.webgl || device.tier === 'mobile' ? 'ok' : 'fallback'));
  const [phase, setPhase] = useState('boot');
  const [bootFading, setBootFading] = useState(false);
  const [bootGone, setBootGone] = useState(false);
  const [paused, setPaused] = useState(false);
  const [compactStart, setCompactStart] = useState(null);
  const [hints, setHints] = useState(false);
  // Browsers keep audio locked until the visitor's first click, tap or key press.
  const [audioLocked, setAudioLocked] = useState(() => !(sound?.ready ?? true));
  const [inspect, setInspect] = useState(-1);
  const [layout, setLayout] = useState(null);

  const director = useMemo(createDirector, []);
  const tlRef = useRef(null);
  // DOM layers the 3D scene projects onto the monitor and above hovered racks.
  const overlay = useMemo(() => ({ layer: createRef(), outer: createRef(), inner: createRef(), label: createRef() }), []);
  const timers = useRef([]);
  const exiting = useRef(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };

  // Warm the workspace chunk while the intro plays.
  useEffect(() => {
    if (device.tier === 'mobile') import('../desktop/MobileLauncher');
    else import('../desktop/Desktop');
  }, [device.tier]);

  // Never block on 3D: fall back to the 2D intro if it is not ready in time.
  // Only time the page actually spends painting counts, so a tab opened in
  // the background (where the browser stops animation frames) still gets
  // the 3D room once the visitor switches to it.
  useEffect(() => {
    if (mode !== '3d' || graphics !== 'pending') return undefined;
    let raf = 0;
    let last = performance.now();
    let waited = 0;
    const tick = (now) => {
      // A long gap between frames means the page was hidden or throttled.
      waited += Math.min(now - last, 250);
      last = now;
      if (waited >= GRAPHICS_TIMEOUT) {
        setMode('compact');
        setGraphics('fallback');
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, graphics]);

  // Pause rendering and timelines in background tabs.
  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.hidden;
      setPaused(hidden);
      if (tlRef.current) hidden ? tlRef.current.pause() : tlRef.current.resume();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      tlRef.current?.kill();
      gsap.killTweensOf(director);
      sound?.stopHum();
      document.body.style.cursor = '';
    },
    [director],
  );

  useEffect(() => sound?.subscribe(() => setAudioLocked(false)), []);

  // The click that unlocked audio on the sound button should not also switch it off.
  const onSoundButton = useCallback(() => {
    if (soundEnabled && performance.now() - (sound?.unlockedAt ?? -Infinity) < 800) return;
    toggleSound();
  }, [soundEnabled, toggleSound]);
  const soundWaiting = soundEnabled && audioLocked;

  // Sound switched on mid-intro: start the room ambience at the current level.
  useEffect(() => {
    if (!soundEnabled || phaseRef.current === 'boot' || exiting.current) return undefined;
    const id = setTimeout(() => sound?.startHum(director.power > 0.5 || modeRef.current !== '3d' ? 1 : 0), 0);
    return () => clearTimeout(id);
  }, [soundEnabled, director]);

  /* ----------------------------------------------------------- hand-off */

  const handOff = useCallback(
    (entrance) => {
      if (exiting.current) return;
      exiting.current = true;
      tlRef.current?.kill();
      director.interactive = false;
      document.body.style.cursor = '';
      sound?.stopHum();
      enterDesktop(entrance);
      later(() => unmountIntro(), 1150);
    },
    [director, enterDesktop, unmountIntro],
  );

  const skip = useCallback(() => {
    sound?.play('click');
    handOff('skip');
  }, [handOff]);

  const initialize = useCallback(() => {
    if (exiting.current) return;
    sound?.play('click');
    setPhase('login');
  }, []);

  const enter = useCallback(() => {
    if (exiting.current || phaseRef.current === 'entering') return;
    sound?.play('open');
    setPhase('entering');
    tlRef.current?.kill();
    if (modeRef.current === '3d') {
      const tl = gsap.timeline();
      tl.to(director, { monitor: 1, power: Math.max(director.power, 1), duration: 0.4, ease: 'power2.out' }, 0)
        .to(director, { zoom: 1, duration: 1.15, ease: 'power3.inOut' }, 0.1)
        .call(() => handOff('intro'), null, 1.2);
      tlRef.current = tl;
      later(() => handOff('intro'), 2600); // safety net if frames stall
    } else {
      later(() => handOff('intro'), reduced ? 200 : 850);
    }
  }, [director, handOff, reduced]);

  /* ------------------------------------------------------- 3D sequence */

  const arrive = useCallback(() => {
    if (phaseRef.current !== 'walk' || exiting.current) return;
    director.mode = 'arrived';
    director.interactive = false;
    director.hoverRack = -1;
    document.body.style.cursor = '';
    setHints(false);
    setPhase('hello');
    gsap.to(director, { monitor: 1, duration: 0.8, ease: 'power2.inOut' });
    sound?.play('chime');
    later(() => setPhase((p) => (p === 'hello' ? 'login' : p)), 5600);
  }, [director]);

  const powerUp = useCallback(() => {
    if (phaseRef.current !== 'standby' || exiting.current) return;
    setPhase('walk');
    director.mode = 'walk';
    director.onArrive = arrive;
    sound?.play('breaker');
    if (sound?.hum) sound.setHumLevel(1, 2.2);
    else sound?.startHum(1);
    // An unhurried power-up: the hall lights front to back, then the walk begins.
    const tl = gsap.timeline();
    tl.to(director, { power: 1, duration: 2.6, ease: 'power1.inOut' }, 0.05)
      .to(director, { leds: 1.3, duration: 3, ease: 'none' }, 0.2)
      .call(
        () => {
          director.interactive = true;
          setHints(true);
        },
        null,
        0.6,
      )
      .call(
        () => {
          director.autoWalk = true;
        },
        null,
        1.8,
      );
    tlRef.current = tl;
    later(() => setHints(false), 12000);
  }, [arrive, director]);

  const startScene = useCallback(() => {
    if (exiting.current) return;
    setBootFading(true);
    later(() => setBootGone(true), 900);

    if (modeRef.current === '3d') {
      setPhase('standby');
      director.mode = 'standby';
      sound?.startHum(0);
    } else {
      setPhase('scene');
      sound?.startHum(1);
      sound?.play('power');
      setCompactStart(performance.now());
      if (reduced) {
        later(() => setPhase((p) => (p === 'scene' ? 'hello' : p)), 0);
        later(() => setPhase((p) => (p === 'hello' ? 'login' : p)), 6000);
      } else {
        // Let the aisle power up, then deal the "about me" cards.
        later(() => setPhase((p) => (p === 'scene' ? 'about' : p)), 1600);
      }
    }
  }, [director, reduced]);

  const aboutDone = useCallback(() => {
    if (exiting.current) return;
    setPhase((p) => (p === 'about' ? 'hello' : p));
    later(() => setPhase((p) => (p === 'hello' ? 'login' : p)), 4800);
  }, []);

  /* ------------------------------------------------------------ inspect */

  const closeInspect = useCallback(() => {
    if (director.inspect < 0) return;
    gsap.killTweensOf(director, 'sled');
    gsap.to(director, {
      sled: 0,
      duration: 0.45,
      ease: 'power2.in',
      onComplete: () => {
        if (director.inspect < 0) director.sledRack = -1;
      },
    });
    director.inspect = -1;
    director.autoHoldUntil = performance.now() + 900;
    setInspect(-1);
  }, [director]);

  const inspectRack = useCallback(
    (index) => {
      const lay = layoutRef.current;
      const rack = lay?.racks[index];
      if (!rack?.project || phaseRef.current !== 'walk' || exiting.current) return;
      if (director.inspect === index) return;
      gsap.killTweensOf(director, 'sled');
      director.sled = 0;
      director.inspect = index;
      director.inspectSide = rack.side;
      director.inspectWalk = lay.path.distanceAtZ(rack.z + 0.55);
      director.sledRack = index;
      director.hoverRack = -1;
      document.body.style.cursor = '';
      setHints(false);
      setInspect(index);
      sound?.play('click');
      gsap.to(director, { sled: 1, duration: 0.9, delay: 0.5, ease: 'power2.out', onStart: () => sound?.play('sled') });
    },
    [director],
  );

  const openCaseStudy = useCallback(
    (slug) => {
      handOff('skip');
      later(() => launchApp('projects', { slug }), 650);
    },
    [handOff],
  );

  /* -------------------------------------------------------------- input */

  // Keyboard: Escape closes the inspector or skips; Enter advances the monitor UI;
  // arrows / W S / Space walk.
  useEffect(() => {
    const forwardKeys = ['ArrowUp', 'w', 'W'];
    const backKeys = ['ArrowDown', 's', 'S'];
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (director.inspect >= 0) closeInspect();
        else skip();
        return;
      }
      if (e.key === 'Enter' && e.target?.tagName !== 'BUTTON') {
        if (phaseRef.current === 'hello') initialize();
        else if (phaseRef.current === 'login') enter();
        return;
      }
      if (phaseRef.current !== 'walk' || e.target?.closest?.('input, textarea')) return;
      const forward = forwardKeys.includes(e.key) || e.code === 'Space';
      const back = backKeys.includes(e.key);
      if (!forward && !back) return;
      e.preventDefault();
      if (director.inspect >= 0) closeInspect();
      director.walkInput = forward ? 1 : -1;
      if (back) director.autoHoldUntil = performance.now() + 2500;
      setHints(false);
    };
    const onKeyUp = (e) => {
      if ([...forwardKeys, ...backKeys].includes(e.key) || e.code === 'Space') director.walkInput = 0;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [director, skip, initialize, enter, closeInspect]);

  // Pointer look, wheel and swipe to walk (3D only).
  useEffect(() => {
    if (mode !== '3d') return undefined;
    const onPointerMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      director.look.x = (e.clientX / window.innerWidth) * 2 - 1;
      director.look.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onWheel = (e) => {
      const p = phaseRef.current;
      if (p === 'standby') {
        powerUp();
        return;
      }
      if (p !== 'walk') return;
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 600 : e.deltaY;
      if (director.inspect >= 0) {
        if (Math.abs(dy) > 12) closeInspect();
        return;
      }
      director.walkTarget += dy * WHEEL_METRES;
      if (dy < 0) director.autoHoldUntil = performance.now() + 2500;
      setHints(false);
    };
    let touchY = null;
    let touchX = null;
    const onTouchStart = (e) => {
      touchY = e.touches[0]?.clientY ?? null;
      touchX = e.touches[0]?.clientX ?? null;
    };
    const onTouchMove = (e) => {
      if (touchY === null || phaseRef.current !== 'walk' || director.inspect >= 0) return;
      const t = e.touches[0];
      const dy = touchY - t.clientY;
      const dx = t.clientX - touchX;
      touchY = t.clientY;
      touchX = t.clientX;
      director.walkTarget += dy * 0.014;
      if (dy < 0) director.autoHoldUntil = performance.now() + 2500;
      director.look.x = Math.max(-1, Math.min(1, director.look.x + (dx / window.innerWidth) * 2));
      setHints(false);
    };
    const onTouchEnd = () => {
      touchY = null;
      touchX = null;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [mode, director, powerUp, closeInspect]);

  /* ------------------------------------------------------------ render */

  const onSceneReady = useCallback(() => setGraphics((g) => (g === 'pending' ? 'ok' : g)), []);
  const onSceneError = useCallback(() => {
    setMode('compact');
    setGraphics('fallback');
  }, []);
  const onLayout = useCallback((value) => setLayout(value), []);

  const markers = useMemo(() => {
    if (!layout) return [];
    return layout.racks
      .filter((r) => r.project)
      .map((r) => ({
        index: r.index,
        title: r.project.title,
        accent: r.project.accent || '#60A5FA',
        at: layout.path.distanceAtZ(r.z) / layout.path.length,
      }))
      .sort((a, b) => a.at - b.at);
  }, [layout]);

  const panelMarkers = useMemo(() => {
    if (!layout?.about) return [];
    return layout.about.map((a) => ({
      id: a.card.id,
      title: a.card.kicker,
      accent: a.card.accent,
      read: a.read,
      at: a.read / layout.path.length,
    }));
  }, [layout]);

  // Walk to where a panel reads best, and wait there for a moment.
  const goToPanel = useCallback(
    (read) => {
      if (phaseRef.current !== 'walk' || exiting.current) return;
      if (director.inspect >= 0) closeInspect();
      director.walkTarget = read;
      director.autoHoldUntil = performance.now() + 3500;
      setHints(false);
    },
    [director, closeInspect],
  );

  const inspectedRack = inspect >= 0 ? layout?.racks[inspect] : null;
  const screenPhase = ['hello', 'login', 'entering'].includes(phase) ? phase : 'off';
  const monitorUI = (
    <MonitorScreen phase={screenPhase} variant="monitor" reduced={reduced} onInitialize={initialize} onSkip={skip} onEnter={enter} />
  );

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-void" role="region" aria-label="DEV OS introduction">
      {mode === '3d' ? (
        <SceneBoundary onError={onSceneError}>
          <ServerRoomScene
            director={director}
            gpuTier={gpuTier}
            paused={paused}
            overlay={overlay}
            onReady={onSceneReady}
            onInspect={inspectRack}
            onLayout={onLayout}
          />
          {gpuTier !== 'high' ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[4]"
              style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgb(0 0 0 / 0.55) 100%)' }}
            />
          ) : null}
          <div ref={overlay.layer} className="pointer-events-none absolute inset-0 z-[5] overflow-hidden" style={{ visibility: 'hidden' }}>
            <div ref={overlay.outer} className="absolute top-0 left-0" style={{ transformStyle: 'preserve-3d' }}>
              <div ref={overlay.inner} className="pointer-events-auto absolute top-0 left-0" style={{ width: SCREEN_PX.width, height: SCREEN_PX.height }}>
                {monitorUI}
              </div>
            </div>
          </div>
          <div
            ref={overlay.label}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-[6] whitespace-nowrap rounded-md border border-cyan/30 bg-[#05080f]/90 px-2.5 py-1 font-mono text-[10px] tracking-wider text-cyan opacity-0 shadow-[0_0_20px_rgb(34_211_238/0.25)] transition-opacity duration-200"
          />

          <AnimatePresence>
            {phase === 'standby' && bootFading ? <PowerPrompt key="power" onComplete={powerUp} touch={touch} patient={soundWaiting} /> : null}
            {phase === 'walk' && layout ? (
              <WalkHUD
                key="walk"
                director={director}
                length={layout.path.length}
                markers={markers}
                onMarker={inspectRack}
                panels={panelMarkers}
                onPanel={goToPanel}
                showHints={hints}
                touch={touch}
              />
            ) : null}
            {inspectedRack?.project ? <InspectPanel key={`inspect${inspect}`} rack={inspectedRack} onClose={closeInspect} onOpen={openCaseStudy} /> : null}
          </AnimatePresence>

          {/* The 3D panels' text for screen readers. */}
          {layout?.about?.length ? (
            <ul className="sr-only" aria-label="About the developer">
              {layout.about.map((a) => (
                <li key={a.card.id}>
                  {a.card.kicker}: {cardText(a.card)}
                </li>
              ))}
            </ul>
          ) : null}
        </SceneBoundary>
      ) : (
        <>
          <CompactServerRoom startAt={compactStart} reduced={mode === 'reduced'} />
          <AnimatePresence>{phase === 'about' ? <AboutDeck key="deck" onDone={aboutDone} /> : null}</AnimatePresence>
          <AnimatePresence>
            {screenPhase !== 'off' ? (
              <motion.div
                key="overlay-monitor"
                className="absolute inset-0 z-10 grid place-items-center p-4 sm:p-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.2 : 0.5 }}
              >
                <motion.div
                  className={cn(
                    'relative w-full max-w-[980px] overflow-hidden rounded-2xl border border-line-strong bg-void shadow-[0_40px_120px_-30px_rgb(59_130_246/0.45)]',
                    device.tier === 'mobile' ? 'h-[min(78dvh,640px)]' : 'aspect-video',
                  )}
                  initial={{ scale: reduced ? 1 : 0.94, y: reduced ? 0 : 14 }}
                  animate={phase === 'entering' && !reduced ? { scale: 1.04, opacity: 0.9 } : { scale: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                >
                  <MonitorScreen phase={screenPhase} variant="overlay" reduced={reduced} onInitialize={initialize} onSkip={skip} onEnter={enter} />
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </>
      )}

      {!bootGone ? (
        <BootSequence graphics={graphics} reduced={reduced} fast={mode !== '3d'} fading={bootFading} onDone={startScene} />
      ) : null}

      {/* Intro controls */}
      <div className="absolute top-0 right-0 z-40 flex items-center gap-2 p-3 sm:p-5" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}>
        <button
          type="button"
          onClick={onSoundButton}
          aria-pressed={soundEnabled}
          aria-label={soundWaiting ? 'Start sound' : soundEnabled ? 'Turn sound off' : 'Turn sound on'}
          className={cn(
            'inline-flex h-9 items-center gap-2 rounded-full border bg-[#070b12]/85 px-3.5 text-xs transition-colors hover:text-ink',
            soundWaiting ? 'border-cyan/40 text-cyan shadow-[0_0_18px_rgb(34_211_238/0.25)]' : 'border-line text-muted',
          )}
        >
          {soundWaiting ? (
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan" />
            </span>
          ) : null}
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          <span className={soundWaiting ? 'inline' : 'hidden sm:inline'}>
            {soundWaiting ? (touch ? 'Tap for sound' : 'Click for sound') : soundEnabled ? 'Sound on' : 'Sound off'}
          </span>
        </button>
        <button
          type="button"
          onClick={skip}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-[#070b12]/85 px-4 text-xs font-medium text-ink transition-colors hover:border-electric/40 hover:bg-primary/20"
        >
          Skip intro <SkipForward size={14} />
          <kbd className="hidden rounded border border-line px-1 font-mono text-[10px] text-muted sm:inline">Esc</kbd>
        </button>
      </div>
    </div>
  );
}
