/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Environment } from './components/World/Environment';
import { Player } from './components/World/Player';
import { LevelManager } from './components/World/LevelManager';
import { Effects } from './components/World/Effects';
import { HUD } from './components/UI/HUD';
import { useStore } from './store';
import { GameStatus } from './types';

// Reusable vectors for zero GC camera interpolation
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.0, -6);

const CameraController = () => {
  const { camera, size } = useThree();
  const { laneCount, status } = useStore();
  const lookInitialized = useRef(false);

  useFrame((_, delta) => {
    const safeDelta = Math.min(delta, 0.05);
    const aspect = size.width / size.height;
    const isMobile = aspect < 1.2;

    if (status === GameStatus.MENU) {
      // Showcase framing: shows real human runner clearly against snowy Gulmarg road, cars, pines & Himalayas
      _targetPos.set(isMobile ? 0.45 : 0.75, isMobile ? 2.15 : 1.95, isMobile ? 5.6 : 4.5);
      _targetLook.set(0, 0.85, -3.5);
    } else {
      const heightFactor = isMobile ? 1.8 : 0.45;
      const distFactor = isMobile ? 4.2 : 1.0;
      const extraLanes = Math.max(0, laneCount - 3);
      _targetPos.set(0, 5.2 + extraLanes * heightFactor, 8.2 + extraLanes * distFactor);
      _targetLook.set(0, 0.4, -28);
    }

    if (!lookInitialized.current) {
      _currentLook.copy(_targetLook);
      lookInitialized.current = true;
    }

    camera.position.lerp(_targetPos, safeDelta * 3.2);
    _currentLook.lerp(_targetLook, safeDelta * 4.0);
    camera.lookAt(_currentLook);
  });

  return null;
};

function Scene() {
  return (
    <>
      <Environment />
      <group>
        <group userData={{ isPlayer: true }} name="PlayerGroup">
          <Player />
        </group>
        <LevelManager />
      </group>
      <Effects />
    </>
  );
}

function App() {
  return (
    <div className="relative w-full h-screen bg-[#cfe4f7] overflow-hidden select-none">
      <HUD />
      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          stencil: false,
          depth: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        camera={{ position: [0.75, 1.95, 4.5], fov: 54 }}
      >
        <CameraController />
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default App;
