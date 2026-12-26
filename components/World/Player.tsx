/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../store';
import { LANE_WIDTH, GameStatus } from '../../types';
import { audio } from '../System/Audio';

const GRAVITY = 50;
const JUMP_FORCE = 16;

// Base sculpted adult human geometries (7.4-head realistic proportions)
const SHADOW_GEO = new THREE.CircleGeometry(0.56, 28);
const HEAD_GEO = new THREE.SphereGeometry(0.145, 24, 20);
const JAW_GEO = new THREE.SphereGeometry(0.105, 16, 12);
const NECK_GEO = new THREE.CylinderGeometry(0.052, 0.068, 0.14, 14);
const NOSE_GEO = new THREE.ConeGeometry(0.019, 0.05, 10);
const EAR_GEO = new THREE.SphereGeometry(0.028, 10, 8);
const BEANIE_GEO = new THREE.SphereGeometry(0.156, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6);
const BEANIE_BRIM_GEO = new THREE.TorusGeometry(0.146, 0.026, 12, 26);
const SCARF_RING_GEO = new THREE.TorusGeometry(0.118, 0.036, 12, 26);
const UPPER_ARM_GEO = new THREE.CapsuleGeometry(0.06, 0.2, 10, 14);
const FOREARM_GEO = new THREE.CapsuleGeometry(0.048, 0.18, 10, 14);
const GLOVE_GEO = new THREE.SphereGeometry(0.053, 12, 10);
const THIGH_GEO = new THREE.CapsuleGeometry(0.078, 0.26, 10, 16);
const CALF_GEO = new THREE.CapsuleGeometry(0.062, 0.26, 10, 16);
const BOOT_BODY_GEO = new THREE.BoxGeometry(0.13, 0.125, 0.26);
const BOOT_SOLE_GEO = new THREE.BoxGeometry(0.145, 0.042, 0.28);
const PONYTAIL_GEO = new THREE.CapsuleGeometry(0.05, 0.27, 10, 14);

// Procedural realistic knit wool texture + bump
function createKnitTexture(baseHex: string, stripeHex?: string): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine knitted ribbing rows
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, y, 4, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 4, y, 4, 6);

      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(x, y, 4, 6);
      bCtx.fillStyle = '#484848';
      bCtx.fillRect(x + 4, y, 4, 6);
    }
  }
  if (stripeHex) {
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, size * 0.42, size, 12);
    ctx.fillRect(0, size * 0.56, size, 5);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);

  return { map, bump };
}

// Procedural quilted puffer jacket (Male) or Kashmiri embroidered wool pheran (Female)
function createCoatTexture(isFemale: boolean, baseHex: string): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  if (!isFemale) {
    // Horizontal stitched alpine puffer baffles with soft cylindrical highlight shading
    const bands = 6;
    const bh = size / bands;
    for (let i = 0; i < bands; i++) {
      const y = i * bh;
      const g = ctx.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, 'rgba(0,0,0,0.28)');
      g.addColorStop(0.28, 'rgba(255,255,255,0.12)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.03)');
      g.addColorStop(1, 'rgba(0,0,0,0.32)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, size, bh);

      const bg = bCtx.createLinearGradient(0, y, 0, y + bh);
      bg.addColorStop(0, '#222222');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1, '#222222');
      bCtx.fillStyle = bg;
      bCtx.fillRect(0, y, size, bh);
    }
  } else {
    // Woven Kashmiri wool herringbone + delicate gold-thread chinar/floral motif hem
    for (let y = 0; y < size; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, y, size, 3);
      bCtx.fillStyle = y % 12 === 0 ? '#a8a8a8' : '#686868';
      bCtx.fillRect(0, y, size, 3);
    }
    // Delicate Kashmiri gold embroidered border band near bottom edge
    ctx.fillStyle = '#e5b869';
    ctx.fillRect(0, size - 22, size, 5);
    ctx.fillRect(0, size - 10, size, 3);
    for (let x = 8; x < size; x += 24) {
      ctx.beginPath();
      ctx.arc(x, size - 32, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(b);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

// Soft breath / snow-kick puff texture
function createPuffTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.5, 'rgba(235,244,252,0.35)');
  g.addColorStop(1, 'rgba(235,244,252,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Realistic subtle human eye canvas (no oversized anime sclera or sparkle)
function createEyeTexture(): THREE.CanvasTexture {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e7e1db';
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = '#2b1b12';
  ctx.beginPath();
  ctx.arc(s / 2, s / 2 + 2, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#110c09';
  ctx.beginPath();
  ctx.arc(s / 2, s / 2 + 2, 10, 0, Math.PI * 2);
  ctx.fill();
  // Subtle natural upper eyelid shadow
  ctx.fillStyle = 'rgba(28, 18, 14, 0.55)';
  ctx.fillRect(0, 0, s, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const Player: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const modelPivotRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const breathGroupRef = useRef<THREE.Group>(null);
  const sprayGroupRef = useRef<THREE.Group>(null);

  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftCalfRef = useRef<THREE.Group>(null);
  const rightCalfRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const scarfTailRef = useRef<THREE.Group>(null);
  const ponytailRef = useRef<THREE.Group>(null);

  const { status, laneCount, takeDamage, hasDoubleJump, activateImmortality, isImmortalityActive, gender } = useStore();
  const isFemale = gender === 'female';

  const [lane, setLane] = React.useState(0);
  const laneRef = useRef(0);
  const targetX = useRef(0);

  const isJumping = useRef(false);
  const velocityY = useRef(0);
  const jumpsPerformed = useRef(0);
  const spinRotation = useRef(0);

  const touchActive = useRef(false);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const lastTouchX = useRef(0);
  const lastTouchY = useRef(0);
  const touchStartTime = useRef(0);
  const touchMovedAction = useRef(false);
  const touchJumped = useRef(false);

  const isInvincible = useRef(false);
  const lastDamageTime = useRef(0);

  const puffTex = useMemo(() => createPuffTexture(), []);
  const eyeTex = useMemo(() => createEyeTexture(), []);
  useEffect(() => {
    return () => {
      puffTex.dispose();
      eyeTex.dispose();
    };
  }, [puffTex, eyeTex]);

  // Tactile grounded realistic winter fabrics (no bright cartoon/anime hues)
  const resources = useMemo(() => {
    const skinTone = isFemale ? '#d8a482' : '#c48b66';
    const hairColor = isFemale ? '#211410' : '#18110e';
    const coatHex = isImmortalityActive ? '#c9931a' : isFemale ? '#6b1e36' : '#243447';
    const coatTrim = isFemale ? '#c8a35a' : '#8a99ab';
    const scarfHex = isFemale ? '#d8cfc2' : '#6e342d';
    const beanieHex = isFemale ? '#3b242f' : '#262b33';

    const coatTex = createCoatTexture(isFemale, coatHex);
    const scarfTex = createKnitTexture(scarfHex, isFemale ? '#9c8360' : '#414852');
    const beanieTex = createKnitTexture(beanieHex);

    const mats = {
      skin: new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.58, metalness: 0.02 }),
      hair: new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8, metalness: 0.06 }),
      eye: new THREE.MeshStandardMaterial({ map: eyeTex, roughness: 0.14, metalness: 0.04 }),
      lips: new THREE.MeshStandardMaterial({ color: isFemale ? '#9c5a57' : '#8c5a4a', roughness: 0.52 }),
      coat: new THREE.MeshStandardMaterial({
        map: coatTex.map,
        bumpMap: coatTex.bump,
        bumpScale: isFemale ? 0.015 : 0.048,
        roughness: isFemale ? 0.88 : 0.56,
        metalness: isFemale ? 0.03 : 0.1,
      }),
      trim: new THREE.MeshStandardMaterial({
        color: coatTrim,
        roughness: 0.52,
        metalness: isFemale ? 0.35 : 0.12,
      }),
      scarf: new THREE.MeshStandardMaterial({
        map: scarfTex.map,
        bumpMap: scarfTex.bump,
        bumpScale: 0.022,
        roughness: 0.95,
      }),
      beanie: new THREE.MeshStandardMaterial({
        map: beanieTex.map,
        bumpMap: beanieTex.bump,
        bumpScale: 0.028,
        roughness: 0.94,
      }),
      pants: new THREE.MeshStandardMaterial({ color: isFemale ? '#1f232c' : '#24292e', roughness: 0.84 }),
      boot: new THREE.MeshStandardMaterial({ color: isFemale ? '#543524' : '#3d281b', roughness: 0.62, metalness: 0.1 }),
      sole: new THREE.MeshStandardMaterial({ color: '#14161b', roughness: 0.95 }),
      glove: new THREE.MeshStandardMaterial({ color: isFemale ? '#3b1c26' : '#1b1f26', roughness: 0.82 }),
      pack: new THREE.MeshStandardMaterial({ color: isFemale ? '#594e45' : '#313a45', roughness: 0.8 }),
      fur: new THREE.MeshStandardMaterial({ color: '#cfc6ba', roughness: 0.96 }),
      shadow: new THREE.MeshBasicMaterial({ color: '#15263d', opacity: 0.3, transparent: true }),
    };

    return { mats, textures: [coatTex.map, coatTex.bump, scarfTex.map, scarfTex.bump, beanieTex.map, beanieTex.bump] };
  }, [isFemale, isImmortalityActive, eyeTex]);

  useEffect(() => {
    return () => {
      Object.values(resources.mats).forEach((m) => m.dispose());
      resources.textures.forEach((t) => t.dispose());
    };
  }, [resources]);

  const { mats } = resources;

  const stepLane = React.useCallback((deltaLane: number) => {
    const maxLane = Math.floor(laneCount / 2);
    const next = Math.max(Math.min(laneRef.current + deltaLane, maxLane), -maxLane);
    if (next !== laneRef.current) {
      laneRef.current = next;
      setLane(next);
    }
  }, [laneCount]);

  useEffect(() => {
    if (status === GameStatus.PLAYING) {
      isJumping.current = false;
      jumpsPerformed.current = 0;
      velocityY.current = 0;
      spinRotation.current = 0;
      laneRef.current = 0;
      setLane(0);
      if (groupRef.current) {
        groupRef.current.position.set(0, 0, 0);
        groupRef.current.rotation.set(0, 0, 0);
      }
      if (bodyRef.current) bodyRef.current.rotation.x = 0;
    }
  }, [status]);

  useEffect(() => {
    const maxLane = Math.floor(laneCount / 2);
    if (Math.abs(laneRef.current) > maxLane) {
      const clamped = Math.max(Math.min(laneRef.current, maxLane), -maxLane);
      laneRef.current = clamped;
      setLane(clamped);
    }
  }, [laneCount, lane]);

  const triggerJump = () => {
    const maxJumps = hasDoubleJump ? 2 : 1;
    if (!isJumping.current) {
      audio.playJump(false);
      isJumping.current = true;
      jumpsPerformed.current = 1;
      velocityY.current = JUMP_FORCE;
    } else if (jumpsPerformed.current < maxJumps) {
      audio.playJump(true);
      jumpsPerformed.current += 1;
      velocityY.current = JUMP_FORCE;
      spinRotation.current = 0;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (status !== GameStatus.PLAYING) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        stepLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        stepLane(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        triggerJump();
      } else if (e.key === ' ' || e.key === 'Enter') {
        activateImmortality();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, stepLane, hasDoubleJump, activateImmortality]);

  useEffect(() => {
    const SWIPE_X_THRESHOLD = 26;
    const SWIPE_Y_THRESHOLD = 28;

    const isHudTarget = (target: EventTarget | null) => {
      return target instanceof HTMLElement && Boolean(target.closest('button, a, input, [data-hud-control]'));
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (status !== GameStatus.PLAYING || e.touches.length === 0) return;
      if (isHudTarget(e.target)) {
        touchActive.current = false;
        return;
      }
      const touch = e.touches[0];
      touchActive.current = true;
      touchStartX.current = touch.clientX;
      touchStartY.current = touch.clientY;
      lastTouchX.current = touch.clientX;
      lastTouchY.current = touch.clientY;
      touchStartTime.current = performance.now();
      touchMovedAction.current = false;
      touchJumped.current = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (status !== GameStatus.PLAYING || !touchActive.current || e.touches.length === 0) return;
      e.preventDefault(); // Stops mobile scroll/rubber-band from hijacking swipes
      const touch = e.touches[0];
      const dx = touch.clientX - lastTouchX.current;
      const dy = touch.clientY - lastTouchY.current;

      // Instant horizontal lane switch with continuous chaining across lanes
      if (Math.abs(dx) >= SWIPE_X_THRESHOLD && Math.abs(dx) >= Math.abs(dy) * 0.75) {
        stepLane(dx > 0 ? 1 : -1);
        lastTouchX.current = touch.clientX;
        lastTouchY.current = touch.clientY;
        touchMovedAction.current = true;
      } else if (!touchJumped.current && dy <= -SWIPE_Y_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
        triggerJump();
        lastTouchY.current = touch.clientY;
        touchJumped.current = true;
        touchMovedAction.current = true;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (status !== GameStatus.PLAYING || !touchActive.current) return;
      touchActive.current = false;
      if (e.changedTouches.length === 0) return;

      const touch = e.changedTouches[0];
      const totalDx = touch.clientX - touchStartX.current;
      const totalDy = touch.clientY - touchStartY.current;
      const duration = performance.now() - touchStartTime.current;

      // Quick tap on canvas triggers Winter Shield when unlocked
      if (!touchMovedAction.current && Math.abs(totalDx) < 12 && Math.abs(totalDy) < 12 && duration < 280) {
        activateImmortality();
      }
    };

    const handleTouchCancel = () => {
      touchActive.current = false;
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchCancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchCancel);
    };
  }, [status, stepLane, hasDoubleJump, activateImmortality]);

  useEffect(() => {
    const checkHit = () => {
      if (isInvincible.current || isImmortalityActive) return;
      audio.playDamage();
      takeDamage();
      isInvincible.current = true;
      lastDamageTime.current = Date.now();
    };
    window.addEventListener('player-hit', checkHit);
    return () => window.removeEventListener('player-hit', checkHit);
  }, [takeDamage, isImmortalityActive]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const safeDelta = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Animate cold-air breath steam puffs from mouth
    if (breathGroupRef.current) {
      breathGroupRef.current.children.forEach((child, i) => {
        const cycle = (t * 0.55 + i * 0.5) % 1;
        child.position.set(Math.sin(t + i) * 0.03, 1.6 + cycle * 0.25, -0.22 - cycle * 0.22);
        child.scale.setScalar(0.1 + cycle * 0.36);
        const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (m) m.opacity = Math.sin(cycle * Math.PI) * 0.42;
      });
    }

    // Menu live idle showcase
    if (status === GameStatus.MENU) {
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, -0.1, safeDelta * 4);
      groupRef.current.position.y = 0;
      groupRef.current.rotation.set(0, 0, 0);

      if (modelPivotRef.current) {
        const showcaseRot = Math.PI - 0.26 + Math.sin(t * 0.65) * 0.14;
        modelPivotRef.current.rotation.y = THREE.MathUtils.lerp(
          modelPivotRef.current.rotation.y,
          showcaseRot,
          safeDelta * 5
        );
      }

      if (bodyRef.current) {
        bodyRef.current.position.y = 0.94 + Math.sin(t * 2.5) * 0.02;
        bodyRef.current.rotation.set(0, 0, Math.sin(t * 1.3) * 0.015);
      }
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(t * 2.0) * 0.07 + 0.1;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(t * 2.0) * 0.07 + 0.1;
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.35;
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.35;
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0.03;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -0.03;
      if (leftCalfRef.current) leftCalfRef.current.rotation.x = 0.05;
      if (rightCalfRef.current) rightCalfRef.current.rotation.x = 0.05;
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 1.1) * 0.12;
        headRef.current.rotation.x = Math.sin(t * 2.1) * 0.03;
      }
      if (scarfTailRef.current) {
        scarfTailRef.current.rotation.x = 0.32 + Math.sin(t * 4.8) * 0.18;
        scarfTailRef.current.rotation.z = Math.cos(t * 3.5) * 0.12;
      }
      if (ponytailRef.current) {
        ponytailRef.current.rotation.x = 0.16 + Math.sin(t * 3.6) * 0.1;
        ponytailRef.current.rotation.z = Math.sin(t * 2.4) * 0.08;
      }
      if (sprayGroupRef.current) {
        sprayGroupRef.current.visible = false;
      }
      groupRef.current.visible = true;
      return;
    }

    if (status !== GameStatus.PLAYING && status !== GameStatus.SHOP) return;

    if (modelPivotRef.current) {
      modelPivotRef.current.rotation.y = THREE.MathUtils.lerp(modelPivotRef.current.rotation.y, 0, safeDelta * 10);
    }

    targetX.current = laneRef.current * LANE_WIDTH;
    const lateralDamp = 1 - Math.exp(-18 * safeDelta);
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX.current, lateralDamp);

    if (isJumping.current) {
      groupRef.current.position.y += velocityY.current * safeDelta;
      velocityY.current -= GRAVITY * safeDelta;
      if (groupRef.current.position.y <= 0) {
        groupRef.current.position.y = 0;
        isJumping.current = false;
        jumpsPerformed.current = 0;
        velocityY.current = 0;
        if (bodyRef.current) bodyRef.current.rotation.x = 0;
      }
      if (jumpsPerformed.current === 2 && bodyRef.current) {
        spinRotation.current -= safeDelta * 14;
        if (spinRotation.current < -Math.PI * 2) spinRotation.current = -Math.PI * 2;
        bodyRef.current.rotation.x = spinRotation.current;
      }
    }

    const xDiff = targetX.current - groupRef.current.position.x;
    const targetTilt = THREE.MathUtils.clamp(-xDiff * 0.14, -0.32, 0.32);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetTilt, 1 - Math.exp(-14 * safeDelta));
    groupRef.current.rotation.x = isJumping.current ? 0.14 : 0.16;

    const strideFreq = 16.5;
    const phase = t * strideFreq;

    if (!isJumping.current) {
      const swing = Math.sin(phase);
      const swingOpp = Math.sin(phase + Math.PI);

      if (leftLegRef.current) leftLegRef.current.rotation.x = swingOpp * 0.85;
      if (rightLegRef.current) rightLegRef.current.rotation.x = swing * 0.85;
      if (leftCalfRef.current) leftCalfRef.current.rotation.x = Math.max(0.08, (Math.sin(phase + Math.PI * 0.5) + 0.45) * 0.72);
      if (rightCalfRef.current) rightCalfRef.current.rotation.x = Math.max(0.08, (Math.sin(phase - Math.PI * 0.5) + 0.45) * 0.72);
      if (leftArmRef.current) leftArmRef.current.rotation.x = swing * 0.75;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swingOpp * 0.75;
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = -0.95 - Math.max(0, swing) * 0.35;
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = -0.95 - Math.max(0, swingOpp) * 0.35;

      if (bodyRef.current) {
        bodyRef.current.position.y = 0.94 + Math.abs(Math.sin(phase)) * 0.1;
        bodyRef.current.rotation.y = swing * 0.12;
      }
      if (headRef.current) {
        headRef.current.rotation.y = -swing * 0.08;
        headRef.current.rotation.x = -0.1;
      }

      // Subtle snow spray kicked up behind running boots
      if (sprayGroupRef.current) {
        sprayGroupRef.current.visible = true;
        sprayGroupRef.current.children.forEach((p, idx) => {
          const cycle = (t * 5.2 + idx * 0.25) % 1;
          const side = idx % 2 === 0 ? -0.16 : 0.16;
          p.position.set(side + Math.sin(t * 7 + idx) * 0.08, 0.08 + cycle * 0.34, 0.24 + cycle * 0.9);
          p.scale.setScalar(0.18 + cycle * 0.38);
          const m = (p as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (m) m.opacity = (1 - cycle) * 0.52;
        });
      }
    } else {
      const blend = safeDelta * 11;
      if (leftArmRef.current) leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -1.65, blend);
      if (rightArmRef.current) rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -1.2, blend);
      if (leftForearmRef.current) leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.7, blend);
      if (rightForearmRef.current) rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.9, blend);
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -0.65, blend);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0.45, blend);
      if (leftCalfRef.current) leftCalfRef.current.rotation.x = THREE.MathUtils.lerp(leftCalfRef.current.rotation.x, 0.85, blend);
      if (rightCalfRef.current) rightCalfRef.current.rotation.x = THREE.MathUtils.lerp(rightCalfRef.current.rotation.x, 0.65, blend);
      if (bodyRef.current && jumpsPerformed.current !== 2) {
        bodyRef.current.position.y = 0.98;
      }
      if (sprayGroupRef.current) sprayGroupRef.current.visible = false;
    }

    if (scarfTailRef.current) {
      scarfTailRef.current.rotation.x = 0.72 + Math.sin(t * 14) * 0.24;
      scarfTailRef.current.rotation.z = Math.sin(t * 9.5) * 0.16;
    }
    if (ponytailRef.current) {
      ponytailRef.current.rotation.x = 0.52 + Math.sin(t * 16) * 0.18;
      ponytailRef.current.rotation.z = Math.sin(t * 8.2) * 0.12;
    }

    if (shadowRef.current) {
      const height = groupRef.current.position.y;
      const scale = Math.max(0.25, 1 - (height / 2.6) * 0.5);
      const runStretch = isJumping.current ? 1 : 1 + Math.abs(Math.sin(phase)) * 0.2;
      shadowRef.current.scale.set(scale, scale, scale * runStretch);
      mats.shadow.opacity = Math.max(0.08, 0.32 - (height / 2.6) * 0.22);
    }

    if (isInvincible.current) {
      if (Date.now() - lastDamageTime.current > 1500) {
        isInvincible.current = false;
        groupRef.current.visible = true;
      } else {
        groupRef.current.visible = Math.floor(Date.now() / 55) % 2 === 0;
      }
    } else {
      groupRef.current.visible = true;
    }
  });

  const shoulderHalf = isFemale ? 0.215 : 0.258;
  const hipHalf = isFemale ? 0.115 : 0.105;
  const torsoTopR = isFemale ? 0.185 : 0.232;
  const torsoBotR = isFemale ? 0.155 : 0.19;

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <group ref={modelPivotRef}>
        <group ref={bodyRef} position={[0, 0.94, 0]}>
          {/* Textured Winter Coat / Quilted Puffer Jacket */}
          <mesh position={[0, 0.26, 0]} castShadow receiveShadow material={mats.coat}>
            <cylinderGeometry args={[torsoTopR, torsoBotR, 0.54, 18]} />
          </mesh>
          <mesh position={[0, 0.49, 0]} scale={[1.15, 0.52, 0.72]} castShadow material={mats.coat}>
            <sphereGeometry args={[torsoTopR, 18, 12]} />
          </mesh>

          {isFemale ? (
            <>
              <mesh position={[0, -0.1, 0]} castShadow receiveShadow material={mats.coat}>
                <cylinderGeometry args={[0.16, 0.268, 0.35, 18]} />
              </mesh>
              <mesh position={[0, -0.24, 0]} material={mats.trim}>
                <cylinderGeometry args={[0.256, 0.272, 0.04, 18]} />
              </mesh>
              <mesh position={[0, 0.04, 0]} material={mats.trim}>
                <cylinderGeometry args={[0.163, 0.166, 0.045, 18]} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, -0.02, 0]} castShadow material={mats.coat}>
              <cylinderGeometry args={[0.19, 0.2, 0.12, 18]} />
            </mesh>
          )}

          {/* Front zipper/placket */}
          <mesh position={[0, 0.24, -(torsoTopR - 0.01)]} material={mats.trim}>
            <boxGeometry args={[0.032, 0.5, 0.03]} />
          </mesh>

          {/* Compact Alpine Backpack */}
          <group position={[0, 0.28, 0.185]}>
            <mesh castShadow receiveShadow material={mats.pack}>
              <boxGeometry args={[isFemale ? 0.26 : 0.3, 0.38, 0.14]} />
            </mesh>
            <mesh position={[0, 0.08, 0.072]} material={mats.trim}>
              <boxGeometry args={[isFemale ? 0.2 : 0.24, 0.05, 0.02]} />
            </mesh>
          </group>

          {/* Faux-Fur Collar */}
          <mesh position={[0, 0.535, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.fur}>
            <torusGeometry args={[0.132, 0.042, 10, 24]} />
          </mesh>

          {/* Knitted Wool Scarf + Fluttering Tail */}
          <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={SCARF_RING_GEO} material={mats.scarf} />
          <group ref={scarfTailRef} position={[0.09, 0.53, 0.11]}>
            <mesh position={[0, -0.18, 0.02]} castShadow material={mats.scarf}>
              <boxGeometry args={[0.082, 0.39, 0.032]} />
            </mesh>
            <mesh position={[-0.06, -0.14, 0.05]} rotation={[0.12, 0, -0.14]} castShadow material={mats.scarf}>
              <boxGeometry args={[0.072, 0.3, 0.028]} />
            </mesh>
          </group>

          {/* Neck & Realistic Adult Sculpted Head (7.4-head proportions) */}
          <mesh position={[0, 0.59, 0]} geometry={NECK_GEO} material={mats.skin} />
          <group ref={headRef} position={[0, 0.755, 0]} scale={[0.84, 1.0, 0.9]}>
            {/* Cranium */}
            <mesh castShadow receiveShadow geometry={HEAD_GEO} material={mats.skin} />
            {/* Subtle sculpted adult jaw/chin taper */}
            <mesh position={[0, -0.055, -0.025]} scale={[0.92, 1.05, 0.92]} geometry={JAW_GEO} material={mats.skin} />
            {/* Ears */}
            <mesh position={[-0.14, -0.005, 0.015]} geometry={EAR_GEO} material={mats.skin} />
            <mesh position={[0.14, -0.005, 0.015]} geometry={EAR_GEO} material={mats.skin} />

            {/* Realistic Natural Almond Eyes (no cartoon oversized whites!) */}
            <mesh position={[-0.05, 0.018, -0.132]} rotation={[0, Math.PI, 0]} scale={[1.15, 0.72, 1]} material={mats.eye}>
              <circleGeometry args={[0.017, 14]} />
            </mesh>
            <mesh position={[0.05, 0.018, -0.132]} rotation={[0, Math.PI, 0]} scale={[1.15, 0.72, 1]} material={mats.eye}>
              <circleGeometry args={[0.017, 14]} />
            </mesh>
            {/* Subtle Natural Eyebrows */}
            <mesh position={[-0.052, 0.046, -0.13]} rotation={[0, 0, 0.06]} material={mats.hair}>
              <boxGeometry args={[0.044, 0.009, 0.01]} />
            </mesh>
            <mesh position={[0.052, 0.046, -0.13]} rotation={[0, 0, -0.06]} material={mats.hair}>
              <boxGeometry args={[0.044, 0.009, 0.01]} />
            </mesh>
            {/* Proportional Nose Bridge & Natural Lips */}
            <mesh position={[0, -0.016, -0.15]} rotation={[-Math.PI / 2, 0, 0]} geometry={NOSE_GEO} material={mats.skin} />
            <mesh position={[0, -0.068, -0.128]} material={mats.lips}>
              <boxGeometry args={[0.048, 0.012, 0.014]} />
            </mesh>

            {/* Hair */}
            <mesh position={[0, 0.018, 0.042]} material={mats.hair}>
              <sphereGeometry args={[0.142, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.72]} />
            </mesh>

            {isFemale && (
              <group ref={ponytailRef} position={[0, -0.01, 0.13]}>
                <mesh position={[0, -0.16, 0.03]} rotation={[-0.18, 0, 0]} castShadow geometry={PONYTAIL_GEO} material={mats.hair} />
                <mesh position={[-0.118, -0.1, -0.15]} rotation={[0.06, 0, 0.1]} material={mats.hair}>
                  <capsuleGeometry args={[0.022, 0.15, 6, 8]} />
                </mesh>
                <mesh position={[0.118, -0.1, -0.15]} rotation={[0.06, 0, -0.1]} material={mats.hair}>
                  <capsuleGeometry args={[0.022, 0.15, 6, 8]} />
                </mesh>
              </group>
            )}

            {/* Fitted Knit Winter Watch Cap / Beanie (no cartoon pom-pom) */}
            <mesh position={[0, 0.044, 0.005]} rotation={[0.12, 0, 0]} castShadow geometry={BEANIE_GEO} material={mats.beanie} />
            <mesh position={[0, 0.052, 0.005]} rotation={[Math.PI / 2 + 0.12, 0, 0]} geometry={BEANIE_BRIM_GEO} material={mats.beanie} />
          </group>

          {/* Articulated Arms */}
          <group ref={rightArmRef} position={[shoulderHalf, 0.45, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow geometry={UPPER_ARM_GEO} material={mats.coat} />
            <group ref={rightForearmRef} position={[0, -0.29, 0]}>
              <mesh position={[0, -0.13, 0]} castShadow geometry={FOREARM_GEO} material={mats.coat} />
              <mesh position={[0, -0.27, 0]} geometry={GLOVE_GEO} material={mats.glove} />
            </group>
          </group>

          <group ref={leftArmRef} position={[-shoulderHalf, 0.45, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow geometry={UPPER_ARM_GEO} material={mats.coat} />
            <group ref={leftForearmRef} position={[0, -0.29, 0]}>
              <mesh position={[0, -0.13, 0]} castShadow geometry={FOREARM_GEO} material={mats.coat} />
              <mesh position={[0, -0.27, 0]} geometry={GLOVE_GEO} material={mats.glove} />
            </group>
          </group>

          {/* Articulated Legs & Boots */}
          <group ref={rightLegRef} position={[hipHalf, -0.04, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow geometry={THIGH_GEO} material={mats.pants} />
            <group ref={rightCalfRef} position={[0, -0.42, 0]}>
              <mesh position={[0, -0.19, 0]} castShadow geometry={CALF_GEO} material={mats.pants} />
              <mesh position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.fur}>
                <torusGeometry args={[0.068, 0.022, 8, 16]} />
              </mesh>
              <mesh position={[0, -0.42, -0.05]} castShadow geometry={BOOT_BODY_GEO} material={mats.boot} />
              <mesh position={[0, -0.48, -0.05]} geometry={BOOT_SOLE_GEO} material={mats.sole} />
            </group>
          </group>

          <group ref={leftLegRef} position={[-hipHalf, -0.04, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow geometry={THIGH_GEO} material={mats.pants} />
            <group ref={leftCalfRef} position={[0, -0.42, 0]}>
              <mesh position={[0, -0.19, 0]} castShadow geometry={CALF_GEO} material={mats.pants} />
              <mesh position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.fur}>
                <torusGeometry args={[0.068, 0.022, 8, 16]} />
              </mesh>
              <mesh position={[0, -0.42, -0.05]} castShadow geometry={BOOT_BODY_GEO} material={mats.boot} />
              <mesh position={[0, -0.48, -0.05]} geometry={BOOT_SOLE_GEO} material={mats.sole} />
            </group>
          </group>
        </group>

        {/* Cold-Air Breath Steam Puffs */}
        <group ref={breathGroupRef}>
          {[0, 1].map((i) => (
            <mesh key={`br-${i}`}>
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial map={puffTex} color="#f5faff" transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Running Boot Snow-Kick Spray */}
      <group ref={sprayGroupRef}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={`sp-${i}`}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={puffTex} color="#eef5fc" transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>

      <mesh ref={shadowRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={SHADOW_GEO} material={mats.shadow} />
    </group>
  );
};