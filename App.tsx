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
import { AudioSettingsPanel } from './components/UI/AudioSettingsPanel';
import { useStore } from './store';
import { GameStatus } from './types';

// Reusable vectors for zero GC camera interpolation
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.0, -6);

const CameraController = () => {
  const { camera, size } = useThree();
  const { laneCount, status, isCustomizing } = useStore();
  const lookInitialized = useRef(false);

  useFrame((_, delta) => {
    const safeDelta = Math.min(delta, 0.05);
    const aspect = size.width / size.height;
    const isPortrait = aspect < 0.85;
    const isMobile = aspect < 1.2;

    const isSpeedBoost = status === GameStatus.PLAYING && Date.now() < useStore.getState().speedBoostUntil;
    const baseFov = isPortrait ? 64 : isMobile ? 58 : 54;
    const targetFov = baseFov + (isSpeedBoost ? 7 : 0);
    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * safeDelta));
      camera.updateProjectionMatrix();
    }

    if (status === GameStatus.MENU) {
      if (isCustomizing) {
        // Live Wardrobe close-up framing: full head-to-boot view clear of customization panel
        if (isPortrait) {
          _targetPos.set(0.08, 1.48, 4.95);
          _targetLook.set(0, -0.05, 0);
        } else {
          _targetPos.set(0.95, 1.42, 3.85);
          _targetLook.set(0.75, 0.9, 0);
        }
      } else if (isPortrait) {
        _targetPos.set(0.3, 1.9, 6.4);
        _targetLook.set(0, -0.45, -3.5);
      } else if (isMobile) {
        _targetPos.set(0.45, 2.0, 5.6);
        _targetLook.set(0, 0.3, -3.5);
      } else {
        _targetPos.set(0.75, 1.95, 4.5);
        _targetLook.set(0, 0.85, -3.5);
      }
    } else {
      const extraLanes = Math.max(0, laneCount - 3);
      if (isPortrait) {
        // Portrait phones: pull camera back so full runner sits ~58-70% down and all 3 lanes fit horizontally
        _targetPos.set(0, 5.4 + extraLanes * 1.4, 11.6 + extraLanes * 3.8);
        _targetLook.set(0, -0.35, -18);
      } else if (isMobile) {
        _targetPos.set(0, 5.2 + extraLanes * 1.2, 9.8 + extraLanes * 2.8);
        _targetLook.set(0, 0.0, -22);
      } else {
        _targetPos.set(0, 5.1 + extraLanes * 0.45, 8.6 + extraLanes * 1.0);
        _targetLook.set(0, 0.25, -26);
      }
    }

    if (!lookInitialized.current) {
      _currentLook.copy(_targetLook);
      lookInitialized.current = true;
    }

    const damp = 1 - Math.exp(-4.5 * safeDelta);
    camera.position.lerp(_targetPos, damp);
    _currentLook.lerp(_targetLook, damp);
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
    <div className="fixed inset-0 w-full h-[100dvh] bg-[#cfe4f7] overflow-hidden select-none touch-none">
      <HUD />
      <AudioSettingsPanel />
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
