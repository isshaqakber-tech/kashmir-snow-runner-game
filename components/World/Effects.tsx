/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { useStore } from '../../store';

export const Effects: React.FC = () => {
  const isNight = useStore((state) => state.timeOfDay === 'night');
  return (
    <EffectComposer enableNormalPass={false} multisampling={0}>
      {/* Gentle high-threshold bloom so snow stays crisp while moon, lamps, car lights, and gems glint */}
      <Bloom
        luminanceThreshold={isNight ? 1.0 : 1.15}
        mipmapBlur
        intensity={isNight ? 0.52 : 0.28}
        radius={isNight ? 0.62 : 0.5}
        levels={6}
      />
      <Vignette eskil={false} offset={0.22} darkness={isNight ? 0.34 : 0.22} />
    </EffectComposer>
  );
};
