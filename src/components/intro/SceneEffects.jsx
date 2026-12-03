'use client';

import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

/**
 * Post-processing for capable GPUs only: half-resolution bloom on HDR
 * emissives (LEDs, light strips), vignette and ACES tone mapping — all merged
 * into a single effect pass. No depth of field, no MSAA buffer.
 */
export default function SceneEffects() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false} resolutionScale={1}>
      <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.2} intensity={0.75} radius={0.7} resolutionScale={0.5} />
      <Vignette offset={0.28} darkness={0.7} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
