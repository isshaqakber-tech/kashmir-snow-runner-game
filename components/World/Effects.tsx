/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

export const Effects: React.FC = () => {
  return (
    <EffectComposer enableNormalPass={false} multisampling={0}>
      {/* Gentle high-threshold bloom so snow stays crisp while car lights and gems glint */}
      <Bloom
        luminanceThreshold={1.15}
        mipmapBlur
        intensity={0.28}
        radius={0.5}
        levels={6}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.22} />
    </EffectComposer>
  );
};
