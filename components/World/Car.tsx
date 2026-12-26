/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CarVariant } from '../../types';
import { useStore } from '../../store';

interface CarProps {
  variant?: CarVariant;
  color?: string;
  isMoving?: boolean;
  isEmergency?: boolean;
  snowLevel?: number;
}

const WHEEL_GEO = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 18);
const RIM_GEO = new THREE.CylinderGeometry(0.19, 0.19, 0.238, 12);
const HUB_GEO = new THREE.CylinderGeometry(0.06, 0.06, 0.255, 8);
const HEADLIGHT_GEO = new THREE.BoxGeometry(0.3, 0.12, 0.06);
const FOGLIGHT_GEO = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10);
const TAILLIGHT_GEO = new THREE.BoxGeometry(0.32, 0.11, 0.06);
const MIRROR_GEO = new THREE.BoxGeometry(0.18, 0.1, 0.14);
const RAIL_GEO = new THREE.BoxGeometry(0.05, 0.05, 1.6);
const PLATE_GEO = new THREE.BoxGeometry(0.48, 0.12, 0.04);
const BEACON_GEO = new THREE.BoxGeometry(0.46, 0.12, 0.22);
const BEAM_GEO = new THREE.ConeGeometry(0.85, 4.4, 16, 1, true);
const EXHAUST_GEO = new THREE.CylinderGeometry(0.042, 0.042, 0.14, 10);

const TIRE_MAT = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.94, metalness: 0.04 });
const RIM_MAT = new THREE.MeshStandardMaterial({ color: '#d5dde7', roughness: 0.18, metalness: 0.92 });
const BUMPER_MAT = new THREE.MeshStandardMaterial({ color: '#1e222a', roughness: 0.52, metalness: 0.4 });
const CHROME_MAT = new THREE.MeshStandardMaterial({ color: '#e6eef7', roughness: 0.12, metalness: 0.96 });
const SNOW_CAP_MAT = new THREE.MeshStandardMaterial({ color: '#f3f8fe', roughness: 0.9, metalness: 0.02 });
const HEADLIGHT_MAT = new THREE.MeshStandardMaterial({
  color: '#fff8e1',
  emissive: '#ffebb3',
  emissiveIntensity: 2.6,
  roughness: 0.08,
});
const TAILLIGHT_MAT = new THREE.MeshStandardMaterial({
  color: '#ff2b2b',
  emissive: '#ff1414',
  emissiveIntensity: 2.0,
  roughness: 0.15,
});
const PLATE_MAT = new THREE.MeshStandardMaterial({ color: '#f2f4f7', roughness: 0.45 });
const TAXI_PLATE_MAT = new THREE.MeshStandardMaterial({ color: '#f5b700', roughness: 0.4 });
const BEACON_MAT = new THREE.MeshStandardMaterial({
  color: '#ff9500',
  emissive: '#ff7b00',
  emissiveIntensity: 2.6,
});

// Shared procedural windshield texture with realistic snow rim & wiper clear-arcs
function createWindshieldTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark tinted reflective automotive glass gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#101d2e');
  grad.addColorStop(0.45, '#1d324c');
  grad.addColorStop(1, '#0e1724');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal sky reflection highlight streak
  ctx.fillStyle = 'rgba(205, 228, 252, 0.24)';
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(96, 0);
  ctx.lineTo(36, h);
  ctx.lineTo(-10, h);
  ctx.closePath();
  ctx.fill();

  // Frost/snow accumulation along upper & side windshield edges
  ctx.fillStyle = 'rgba(240, 247, 255, 0.72)';
  ctx.fillRect(0, 0, w, 14);
  ctx.fillRect(0, 0, 14, h);
  ctx.fillRect(w - 14, 0, 14, h);
  ctx.fillRect(0, h - 10, w, 10);

  // Subtle cleared wiper arcs
  ctx.strokeStyle = 'rgba(16, 29, 46, 0.45)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(w * 0.34, h + 10, 92, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.7, h + 10, 88, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft volumetric headlight haze cone texture
function createBeamTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,244,205,0)');
  grad.addColorStop(0.75, 'rgba(255,244,205,0.16)');
  grad.addColorStop(1, 'rgba(255,246,214,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Car: React.FC<CarProps> = React.memo(({
  variant = 'suv',
  color = '#f0f4f8',
  isMoving = false,
  isEmergency = false,
  snowLevel = 0.85,
}) => {
  const wheelsRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const beamLeftRef = useRef<THREE.Mesh>(null);
  const beamRightRef = useRef<THREE.Mesh>(null);

  const { glassMat, beamMat, paintMat, windshieldTex, beamTex } = useMemo(() => {
    const wTex = createWindshieldTexture();
    const bTex = createBeamTexture();
    return {
      windshieldTex: wTex,
      beamTex: bTex,
      glassMat: new THREE.MeshPhysicalMaterial({
        map: wTex,
        roughness: 0.08,
        metalness: 0.72,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      }),
      beamMat: new THREE.MeshBasicMaterial({
        map: bTex,
        color: '#fff2cc',
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
      paintMat: new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.24,
        metalness: 0.48,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        reflectivity: 0.9,
      }),
    };
  }, [color]);

  useEffect(() => {
    return () => {
      windshieldTex.dispose();
      beamTex.dispose();
      glassMat.dispose();
      beamMat.dispose();
      paintMat.dispose();
    };
  }, [windshieldTex, beamTex, glassMat, beamMat, paintMat]);

  const dims =
    variant === 'suv'
      ? { length: 3.65, width: 1.58, bodyH: 0.62, cabL: 2.28, cabH: 0.58, cabZ: -0.22, cabW: 1.42, wheelZ: 1.14 }
      : variant === 'hatchback'
      ? { length: 3.05, width: 1.48, bodyH: 0.52, cabL: 1.78, cabH: 0.5, cabZ: -0.28, cabW: 1.34, wheelZ: 0.94 }
      : { length: 3.5, width: 1.52, bodyH: 0.48, cabL: 1.76, cabH: 0.48, cabZ: -0.1, cabW: 1.36, wheelZ: 1.08 };

  const wheelY = 0.32;
  const bodyY = wheelY + 0.14 + dims.bodyH / 2;
  const cabY = bodyY + dims.bodyH / 2 + dims.cabH / 2 - 0.04;
  const wheelX = dims.width / 2 - 0.01;

  useFrame((state, delta) => {
    if (isMoving && wheelsRef.current) {
      const children = wheelsRef.current.children;
      for (let i = 0; i < children.length; i++) {
        children[i].rotation.x += delta * 14;
      }
    }
    if (isEmergency && beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.emissiveIntensity = Math.sin(state.clock.elapsedTime * 12) > 0 ? 3.5 : 0.35;
      }
    }
    const { weather, timeOfDay } = useStore.getState();
    const isNight = timeOfDay === 'night';
    const targetOpacity = isNight
      ? weather === 'blizzard'
        ? 0.78
        : weather === 'snowfall'
        ? 0.68
        : 0.56
      : weather === 'blizzard'
      ? 0.55
      : weather === 'snowfall'
      ? 0.3
      : 0.08;
    const damp = Math.min(delta, 0.05) * 3;
    beamMat.opacity = THREE.MathUtils.lerp(beamMat.opacity, targetOpacity, damp);
    HEADLIGHT_MAT.emissiveIntensity = THREE.MathUtils.lerp(HEADLIGHT_MAT.emissiveIntensity, isNight ? 4.0 : 2.6, damp);
    TAILLIGHT_MAT.emissiveIntensity = THREE.MathUtils.lerp(TAILLIGHT_MAT.emissiveIntensity, isNight ? 3.2 : 2.0, damp);
  });

  const isYellowTaxi = color.toLowerCase() === '#eab308' || color.toLowerCase() === '#f59e0b';

  return (
    <group name="KashmirCar">
      {/* Main Lacquered Clearcoat Lower Chassis */}
      <mesh position={[0, bodyY, 0]} castShadow receiveShadow material={paintMat}>
        <boxGeometry args={[dims.width, dims.bodyH, dims.length]} />
      </mesh>

      {/* Sculpted Hood Slope */}
      <mesh position={[0, bodyY + dims.bodyH / 2 - 0.03, dims.length / 2 - 0.62]} rotation={[0.11, 0, 0]} castShadow material={paintMat}>
        <boxGeometry args={[dims.width - 0.08, 0.1, 1.06]} />
      </mesh>

      {/* Upper Cabin Greenhouse */}
      <mesh position={[0, cabY, dims.cabZ]} castShadow receiveShadow material={paintMat}>
        <boxGeometry args={[dims.cabW, dims.cabH, dims.cabL]} />
      </mesh>

      {/* Front Windshield with Snow-Rim & Wiper Arcs */}
      <mesh position={[0, cabY - 0.01, dims.cabZ + dims.cabL / 2 + 0.02]} rotation={[-0.24, 0, 0]} material={glassMat}>
        <boxGeometry args={[dims.cabW - 0.14, dims.cabH - 0.1, 0.06]} />
      </mesh>

      {/* Rear Window */}
      <mesh position={[0, cabY - 0.01, dims.cabZ - dims.cabL / 2 - 0.02]} rotation={[0.14, 0, 0]} material={glassMat}>
        <boxGeometry args={[dims.cabW - 0.18, dims.cabH - 0.12, 0.06]} />
      </mesh>

      {/* Side Windows */}
      {[-1, 1].map((side) => (
        <mesh key={`win-${side}`} position={[side * (dims.cabW / 2 + 0.01), cabY + 0.02, dims.cabZ]} material={glassMat}>
          <boxGeometry args={[0.04, dims.cabH - 0.18, dims.cabL - 0.34]} />
        </mesh>
      ))}

      {/* Subtle Snow Caps on Roof & Hood */}
      {snowLevel > 0.1 && (
        <>
          <mesh position={[0, cabY + dims.cabH / 2 + 0.038, dims.cabZ - 0.04]} receiveShadow material={SNOW_CAP_MAT}>
            <boxGeometry args={[dims.cabW - 0.12, 0.08 * snowLevel, dims.cabL - 0.14]} />
          </mesh>
          <mesh position={[0, bodyY + dims.bodyH / 2 + 0.03, dims.length / 2 - 0.56]} rotation={[0.11, 0, 0]} receiveShadow material={SNOW_CAP_MAT}>
            <boxGeometry args={[dims.width - 0.24, 0.052 * snowLevel, 0.86]} />
          </mesh>
        </>
      )}

      {/* Roof Luggage / Ski Rails */}
      {(variant === 'suv' || isEmergency) && (
        <group position={[0, cabY + dims.cabH / 2 + 0.075, dims.cabZ - 0.05]}>
          <mesh position={[-0.49, 0, 0]} geometry={RAIL_GEO} material={CHROME_MAT} />
          <mesh position={[0.49, 0, 0]} geometry={RAIL_GEO} material={CHROME_MAT} />
          <mesh position={[0, 0.02, -0.45]} material={BUMPER_MAT}>
            <boxGeometry args={[1.02, 0.04, 0.06]} />
          </mesh>
          <mesh position={[0, 0.02, 0.45]} material={BUMPER_MAT}>
            <boxGeometry args={[1.02, 0.04, 0.06]} />
          </mesh>
        </group>
      )}

      {/* Roof Amber Flashing Lightbar on Fast Mountain Taxi */}
      {isEmergency && (
        <mesh
          ref={beaconRef}
          position={[0, cabY + dims.cabH / 2 + 0.14, dims.cabZ + 0.35]}
          geometry={BEACON_GEO}
          material={BEACON_MAT}
        />
      )}

      {/* Front Grille + Chrome Bars + Bumpers + Fog Lights */}
      <mesh position={[0, bodyY - 0.02, dims.length / 2 + 0.015]} material={BUMPER_MAT}>
        <boxGeometry args={[0.74, 0.22, 0.04]} />
      </mesh>
      <mesh position={[0, bodyY + 0.03, dims.length / 2 + 0.032]} material={CHROME_MAT}>
        <boxGeometry args={[0.68, 0.045, 0.03]} />
      </mesh>
      <mesh position={[0, bodyY - 0.04, dims.length / 2 + 0.032]} material={CHROME_MAT}>
        <boxGeometry args={[0.68, 0.035, 0.03]} />
      </mesh>
      <mesh position={[0, wheelY + 0.14, dims.length / 2 + 0.03]} material={BUMPER_MAT}>
        <boxGeometry args={[dims.width + 0.05, 0.19, 0.15]} />
      </mesh>
      <mesh position={[0, wheelY + 0.14, -dims.length / 2 - 0.03]} material={BUMPER_MAT}>
        <boxGeometry args={[dims.width + 0.05, 0.19, 0.15]} />
      </mesh>
      {/* Exhaust pipe tip */}
      <mesh position={[0.45, wheelY + 0.06, -dims.length / 2 - 0.1]} rotation={[Math.PI / 2, 0, 0]} geometry={EXHAUST_GEO} material={CHROME_MAT} />

      {/* Lower Fog Lights */}
      <mesh position={[-dims.width / 2 + 0.24, wheelY + 0.14, dims.length / 2 + 0.11]} rotation={[Math.PI / 2, 0, 0]} geometry={FOGLIGHT_GEO} material={HEADLIGHT_MAT} />
      <mesh position={[dims.width / 2 - 0.24, wheelY + 0.14, dims.length / 2 + 0.11]} rotation={[Math.PI / 2, 0, 0]} geometry={FOGLIGHT_GEO} material={HEADLIGHT_MAT} />

      {/* License Plates */}
      <mesh
        position={[0, wheelY + 0.14, dims.length / 2 + 0.115]}
        geometry={PLATE_GEO}
        material={isYellowTaxi || isEmergency ? TAXI_PLATE_MAT : PLATE_MAT}
      />
      <mesh
        position={[0, wheelY + 0.14, -dims.length / 2 - 0.115]}
        geometry={PLATE_GEO}
        material={isYellowTaxi || isEmergency ? TAXI_PLATE_MAT : PLATE_MAT}
      />

      {/* Bright Headlights & Soft Volumetric Light Beams Piercing the Snowy Mist */}
      <mesh position={[-dims.width / 2 + 0.24, bodyY + 0.02, dims.length / 2 + 0.01]} geometry={HEADLIGHT_GEO} material={HEADLIGHT_MAT} />
      <mesh position={[dims.width / 2 - 0.24, bodyY + 0.02, dims.length / 2 + 0.01]} geometry={HEADLIGHT_GEO} material={HEADLIGHT_MAT} />

      <mesh
        ref={beamLeftRef}
        position={[-dims.width / 2 + 0.24, bodyY - 0.1, dims.length / 2 + 2.25]}
        rotation={[Math.PI / 2 + 0.08, 0, 0]}
        geometry={BEAM_GEO}
        material={beamMat}
      />
      <mesh
        ref={beamRightRef}
        position={[dims.width / 2 - 0.24, bodyY - 0.1, dims.length / 2 + 2.25]}
        rotation={[Math.PI / 2 + 0.08, 0, 0]}
        geometry={BEAM_GEO}
        material={beamMat}
      />

      {/* Red Rear Taillights */}
      <mesh position={[-dims.width / 2 + 0.25, bodyY + 0.04, -dims.length / 2 - 0.01]} geometry={TAILLIGHT_GEO} material={TAILLIGHT_MAT} />
      <mesh position={[dims.width / 2 - 0.25, bodyY + 0.04, -dims.length / 2 - 0.01]} geometry={TAILLIGHT_GEO} material={TAILLIGHT_MAT} />

      {/* Side Mirrors */}
      {[-1, 1].map((side) => (
        <mesh
          key={`mirror-${side}`}
          position={[side * (dims.width / 2 + 0.08), cabY - 0.14, dims.cabZ + dims.cabL / 2 - 0.08]}
          geometry={MIRROR_GEO}
          material={paintMat}
        />
      ))}

      {/* 4 Detailed Spinning Tires with Alloy Rims & Center Hubs */}
      <group ref={wheelsRef}>
        {[
          [-wheelX, wheelY, dims.wheelZ],
          [wheelX, wheelY, dims.wheelZ],
          [-wheelX, wheelY, -dims.wheelZ],
          [wheelX, wheelY, -dims.wheelZ],
        ].map(([wx, wy, wz], idx) => (
          <group key={`w-${idx}`} position={[wx, wy, wz]}>
            <mesh rotation={[0, 0, Math.PI / 2]} geometry={WHEEL_GEO} material={TIRE_MAT} castShadow />
            <mesh rotation={[0, 0, Math.PI / 2]} geometry={RIM_GEO} material={RIM_MAT} />
            <mesh rotation={[0, 0, Math.PI / 2]} geometry={HUB_GEO} material={BUMPER_MAT} />
          </group>
        ))}
      </group>
    </group>
  );
});
