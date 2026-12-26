/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore, getEffectiveSpeed } from '../../store';
import { LANE_WIDTH, RoadStyle } from '../../types';

const ROAD_LENGTH = 230;
const ROAD_CENTER_Z = -90;
const TILE_WORLD_LENGTH = 10;
const SHOULDER_WIDTH = 1.05;
const DECK_TOP_Y = -0.015;

const POST_SPACING = 11;
const POST_COUNT_PER_SIDE = Math.ceil(ROAD_LENGTH / POST_SPACING) + 2;
const LAMP_SPACING = 22;
const LAMP_COUNT_PER_SIDE = Math.ceil(ROAD_LENGTH / LAMP_SPACING) + 2;

const _dummy = new THREE.Object3D();

interface StyleTextures {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  shoulderMapLeft: THREE.CanvasTexture;
  shoulderMapRight: THREE.CanvasTexture;
}

interface RouteConfig {
  deckColor: string;
  deckMetalness: number;
  shoulderColor: string;
  edgeLineColor: string;
  snowbankColor: string;
  barrierColor: string;
  showReflectorPoles: boolean;
  showTimberPosts: boolean;
  showStreetLamps: boolean;
}

const ROUTE_CONFIGS: Record<RoadStyle, RouteConfig> = {
  gulmarg: {
    deckColor: '#d9e0ea',
    deckMetalness: 0.14,
    shoulderColor: '#eef4fb',
    edgeLineColor: '#f5b83d',
    snowbankColor: '#f2f7fd',
    barrierColor: '#7b8794',
    showReflectorPoles: true,
    showTimberPosts: false,
    showStreetLamps: false,
  },
  sonmarg: {
    deckColor: '#eef4fb',
    deckMetalness: 0.08,
    shoulderColor: '#f6faff',
    edgeLineColor: '#b9d6f2',
    snowbankColor: '#f6faff',
    barrierColor: '#5a5f66',
    showReflectorPoles: false,
    showTimberPosts: true,
    showStreetLamps: false,
  },
  pahalgam: {
    deckColor: '#c9d2de',
    deckMetalness: 0.16,
    shoulderColor: '#ebf2f9',
    edgeLineColor: '#f5f7fa',
    snowbankColor: '#f0f5fc',
    barrierColor: '#6b4a33',
    showReflectorPoles: false,
    showTimberPosts: false,
    showStreetLamps: true,
  },
};

function makeSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(tex: THREE.CanvasTexture, isSRGB: boolean, anisotropy: number) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Sculpted undulating snowbank ridge geometry (replaces boxy straight walls!)
function buildSnowbankGeo(length: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(2.2, 0.95, length, 5, 3, 96);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0) {
      // Soft rounded dome mound cross-section
      const edgeFade = Math.max(0.15, 1 - (x / 1.15) * (x / 1.15));
      const wave =
        Math.sin(z * 0.19 + seed) * 0.18 +
        Math.sin(z * 0.43 - seed * 1.3) * 0.09 +
        Math.cos(x * 2.1 + z * 0.31) * 0.05;
      pos.setY(i, (0.42 + wave) * edgeFade);
    } else {
      pos.setY(i, -0.18);
    }
    // Slight organic edge wobble along X
    pos.setX(i, x + Math.sin(z * 0.15 + seed) * 0.18);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSnowShoulderTexture(style: RoadStyle, anisotropy: number): THREE.CanvasTexture {
  const W = 128;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = makeSeededRandom(style === 'gulmarg' ? 301 : style === 'sonmarg' ? 402 : 503);

  const grad = ctx.createLinearGradient(0, 0, W, 0);
  if (style === 'gulmarg') {
    grad.addColorStop(0, '#f4f8fd');
    grad.addColorStop(0.58, '#e6eff8');
    grad.addColorStop(0.86, '#c2ccd9');
    grad.addColorStop(1, '#7f8998');
  } else if (style === 'sonmarg') {
    grad.addColorStop(0, '#f7fbff');
    grad.addColorStop(0.7, '#edf4fc');
    grad.addColorStop(1, '#d3e1f0');
  } else {
    grad.addColorStop(0, '#f0f5fc');
    grad.addColorStop(0.55, '#e2ebf5');
    grad.addColorStop(1, '#8c96a4');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 1600; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 1 + rng() * 5;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.48)' : 'rgba(170,194,220,0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), true, anisotropy);
}

function generateSnowRoadTextures(style: RoadStyle, anisotropy: number): StyleTextures {
  const W = 256;
  const H = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rng = makeSeededRandom(style === 'gulmarg' ? 101 : style === 'sonmarg' ? 202 : 303);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, W, H);

  if (style === 'gulmarg') {
    cCtx.fillStyle = '#3b424f';
    cCtx.fillRect(0, 0, W, H);
    rCtx.fillStyle = 'rgb(185,185,185)';
    rCtx.fillRect(0, 0, W, H);

    // Coarse wet mountain tarmac grain + bump height
    for (let i = 0; i < 7000; i++) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * H);
      const shade = Math.floor(46 + rng() * 40);
      cCtx.fillStyle = `rgb(${shade},${shade + 4},${shade + 12})`;
      cCtx.fillRect(x, y, 2, 2);

      const bv = Math.floor(85 + rng() * 90);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 2, 2);
    }

    // Packed snow dusting along lane center & edges
    [
      { cx: W * 0.5, w: 78, alpha: 0.68 },
      { cx: 0, w: 58, alpha: 0.78 },
      { cx: W, w: 58, alpha: 0.78 },
    ].forEach((b) => {
      const g = cCtx.createLinearGradient(b.cx - b.w / 2, 0, b.cx + b.w / 2, 0);
      g.addColorStop(0, 'rgba(235,243,252,0)');
      g.addColorStop(0.5, `rgba(240,246,253,${b.alpha})`);
      g.addColorStop(1, 'rgba(235,243,252,0)');
      cCtx.fillStyle = g;
      cCtx.fillRect(b.cx - b.w / 2, 0, b.w, H);
    });

    // Glossy wet glistening tire ruts reflecting the real sky!
    [W * 0.27, W * 0.73].forEach((tx) => {
      const tg = cCtx.createLinearGradient(tx - 26, 0, tx + 26, 0);
      tg.addColorStop(0, 'rgba(24,29,39,0)');
      tg.addColorStop(0.5, 'rgba(22,27,36,0.62)');
      tg.addColorStop(1, 'rgba(24,29,39,0)');
      cCtx.fillStyle = tg;
      cCtx.fillRect(tx - 26, 0, 52, H);

      // Very low roughness = authentic wet snowmelt reflection!
      const rg = rCtx.createLinearGradient(tx - 24, 0, tx + 24, 0);
      rg.addColorStop(0, 'rgba(180,180,180,0)');
      rg.addColorStop(0.5, 'rgba(42,42,42,0.92)');
      rg.addColorStop(1, 'rgba(180,180,180,0)');
      rCtx.fillStyle = rg;
      rCtx.fillRect(tx - 24, 0, 48, H);
    });

    // Subtle organic snow patches
    for (let i = 0; i < 420; i++) {
      const x = rng() * W;
      const y = rng() * H;
      cCtx.fillStyle = `rgba(236,244,252,${0.08 + rng() * 0.16})`;
      cCtx.beginPath();
      cCtx.ellipse(x, y, 4 + rng() * 14, 12 + rng() * 34, 0, 0, Math.PI * 2);
      cCtx.fill();
    }

    // Faded white highway lane dashes
    [
      [30, 195],
      [285, 450],
    ].forEach(([y0, y1]) => {
      cCtx.fillStyle = 'rgba(248, 250, 252, 0.88)';
      cCtx.fillRect(0, y0, 6, y1 - y0);
      cCtx.fillRect(W - 6, y0, 6, y1 - y0);
    });
  } else if (style === 'sonmarg') {
    cCtx.fillStyle = '#e7eff8';
    cCtx.fillRect(0, 0, W, H);
    rCtx.fillStyle = 'rgb(225,225,225)';
    rCtx.fillRect(0, 0, W, H);

    for (let i = 0; i < 2800; i++) {
      const x = rng() * W;
      const y = rng() * H;
      const r = 1 + rng() * 4;
      cCtx.fillStyle = rng() > 0.4 ? 'rgba(255,255,255,0.65)' : 'rgba(176,202,230,0.28)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      const bv = Math.floor(100 + rng() * 75);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
      bCtx.fillRect(x, y, r, r);
    }

    // Deeply carved glossy icy wheel ruts
    [W * 0.28, W * 0.72].forEach((tx) => {
      const g = cCtx.createLinearGradient(tx - 28, 0, tx + 28, 0);
      g.addColorStop(0, 'rgba(115,134,158,0)');
      g.addColorStop(0.5, 'rgba(65,82,106,0.78)');
      g.addColorStop(1, 'rgba(115,134,158,0)');
      cCtx.fillStyle = g;
      cCtx.fillRect(tx - 28, 0, 56, H);

      const rg = rCtx.createLinearGradient(tx - 22, 0, tx + 22, 0);
      rg.addColorStop(0, 'rgba(220,220,220,0)');
      rg.addColorStop(0.5, 'rgba(38,38,38,0.95)');
      rg.addColorStop(1, 'rgba(220,220,220,0)');
      rCtx.fillStyle = rg;
      rCtx.fillRect(tx - 22, 0, 44, H);

      // Recessed tire-rut bump indentation
      bCtx.fillStyle = 'rgba(55,55,55,0.75)';
      bCtx.fillRect(tx - 15, 0, 30, H);

      // Tire tread texture
      cCtx.fillStyle = 'rgba(155,175,200,0.34)';
      for (let y = 0; y < H; y += 22) {
        cCtx.fillRect(tx - 10, y, 20, 4);
      }
    });

    cCtx.fillStyle = 'rgba(202,220,240,0.65)';
    cCtx.fillRect(0, 0, 7, H);
    cCtx.fillRect(W - 7, 0, 7, H);
    cCtx.fillStyle = 'rgba(255,255,255,0.92)';
    cCtx.fillRect(0, 0, 3, H);
    cCtx.fillRect(W - 3, 0, 3, H);
  } else {
    cCtx.fillStyle = '#333b49';
    cCtx.fillRect(0, 0, W, H);
    rCtx.fillStyle = 'rgb(150,150,150)';
    rCtx.fillRect(0, 0, W, H);

    for (let i = 0; i < 6200; i++) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * H);
      const v = Math.floor(40 + rng() * 34);
      cCtx.fillStyle = `rgb(${v},${v + 5},${v + 14})`;
      cCtx.fillRect(x, y, 2, 2);

      const bv = Math.floor(85 + rng() * 88);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 2, 2);
    }

    // Wet rain/snowmelt track sheen
    [W * 0.28, W * 0.72].forEach((tx) => {
      const rg = rCtx.createLinearGradient(tx - 24, 0, tx + 24, 0);
      rg.addColorStop(0, 'rgba(155,155,155,0)');
      rg.addColorStop(0.5, 'rgba(38,38,38,0.9)');
      rg.addColorStop(1, 'rgba(155,155,155,0)');
      rCtx.fillStyle = rg;
      rCtx.fillRect(tx - 24, 0, 48, H);
    });

    for (let i = 0; i < 320; i++) {
      const x = rng() * W;
      const y = rng() * H;
      cCtx.fillStyle = `rgba(225,238,252,${0.06 + rng() * 0.14})`;
      cCtx.beginPath();
      cCtx.ellipse(x, y, 4 + rng() * 12, 10 + rng() * 26, 0, 0, Math.PI * 2);
      cCtx.fill();
    }

    [
      [32, 196],
      [288, 452],
    ].forEach(([y0, y1]) => {
      cCtx.fillStyle = '#f5c04f';
      cCtx.fillRect(0, y0, 6, y1 - y0);
      cCtx.fillRect(W - 6, y0, 6, y1 - y0);
    });
  }

  const shoulderMapLeft = createSnowShoulderTexture(style, anisotropy);
  const shoulderMapRight = shoulderMapLeft.clone();
  shoulderMapRight.needsUpdate = true;
  shoulderMapRight.offset.x = 1;

  return {
    map: configureTexture(new THREE.CanvasTexture(colorCanvas), true, anisotropy),
    roughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), false, anisotropy),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), false, anisotropy),
    shoulderMapLeft,
    shoulderMapRight,
  };
}

export const Road: React.FC = () => {
  const { gl } = useThree();
  const laneCount = useStore((state) => state.laneCount);
  const roadStyle = useStore((state) => state.roadStyle);
  const timeOfDay = useStore((state) => state.timeOfDay);
  const isNight = timeOfDay === 'night';

  const offsetRef = useRef(0);
  const postsLeftRef = useRef<THREE.InstancedMesh>(null);
  const postsRightRef = useRef<THREE.InstancedMesh>(null);
  const tipsLeftRef = useRef<THREE.InstancedMesh>(null);
  const tipsRightRef = useRef<THREE.InstancedMesh>(null);
  const lampsLeftRef = useRef<THREE.InstancedMesh>(null);
  const lampsRightRef = useRef<THREE.InstancedMesh>(null);
  const bulbsLeftRef = useRef<THREE.InstancedMesh>(null);
  const bulbsRightRef = useRef<THREE.InstancedMesh>(null);
  const poolsLeftRef = useRef<THREE.InstancedMesh>(null);
  const poolsRightRef = useRef<THREE.InstancedMesh>(null);

  const cfg = ROUTE_CONFIGS[roadStyle];
  const showLamps = cfg.showStreetLamps || isNight;
  const playableWidth = laneCount * LANE_WIDTH;
  const bankX = playableWidth / 2 + SHOULDER_WIDTH + 0.8;
  const barrierX = playableWidth / 2 + SHOULDER_WIDTH - 0.12;

  const maxAnisotropy = useMemo(() => {
    return Math.min(gl.capabilities.getMaxAnisotropy?.() ?? 4, 8);
  }, [gl]);

  const textures = useMemo(() => generateSnowRoadTextures(roadStyle, maxAnisotropy), [roadStyle, maxAnisotropy]);

  const bankGeos = useMemo(
    () => ({
      left: buildSnowbankGeo(ROAD_LENGTH, 1.7),
      right: buildSnowbankGeo(ROAD_LENGTH, 5.3),
    }),
    []
  );

  useEffect(() => {
    return () => {
      textures.map.dispose();
      textures.roughnessMap.dispose();
      textures.bumpMap.dispose();
      textures.shoulderMapLeft.dispose();
      textures.shoulderMapRight.dispose();
    };
  }, [textures]);

  useEffect(() => {
    return () => {
      bankGeos.left.dispose();
      bankGeos.right.dispose();
    };
  }, [bankGeos]);

  useEffect(() => {
    const vRepeat = ROAD_LENGTH / TILE_WORLD_LENGTH;
    textures.map.repeat.set(laneCount, vRepeat);
    textures.roughnessMap.repeat.set(laneCount, vRepeat);
    textures.bumpMap.repeat.set(laneCount, vRepeat);
    textures.shoulderMapLeft.repeat.set(1, vRepeat);
    textures.shoulderMapRight.repeat.set(-1, vRepeat);
    textures.shoulderMapRight.offset.x = 1;
  }, [textures, laneCount]);

  const lampPoolTex = useMemo(() => {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255, 224, 150, 0.52)');
    g.addColorStop(0.55, 'rgba(255, 198, 105, 0.16)');
    g.addColorStop(1, 'rgba(255, 180, 80, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useEffect(() => () => lampPoolTex.dispose(), [lampPoolTex]);

  const geos = useMemo(
    () => ({
      pole: new THREE.CylinderGeometry(0.045, 0.055, 1.38, 8),
      poleTip: new THREE.CylinderGeometry(0.05, 0.05, 0.24, 8),
      timberPost: new THREE.BoxGeometry(0.18, 1.15, 0.18),
      timberSnowCap: new THREE.BoxGeometry(0.24, 0.12, 0.24),
      lampPole: new THREE.CylinderGeometry(0.06, 0.088, 4.4, 8),
      lampBulb: new THREE.BoxGeometry(0.65, 0.16, 0.24),
      lampPool: new THREE.PlaneGeometry(5.8, 5.8),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  useFrame((_, delta) => {
    const safeDelta = Math.min(delta, 0.05);
    const speed = getEffectiveSpeed(useStore.getState());
    offsetRef.current += speed * safeDelta;

    const texOffset = offsetRef.current / TILE_WORLD_LENGTH;
    textures.map.offset.y = texOffset;
    textures.roughnessMap.offset.y = texOffset;
    textures.bumpMap.offset.y = texOffset;
    textures.shoulderMapLeft.offset.y = texOffset;
    textures.shoulderMapRight.offset.y = texOffset;

    const minZ = ROAD_CENTER_Z - ROAD_LENGTH / 2;

    if ((cfg.showReflectorPoles || cfg.showTimberPosts) && postsLeftRef.current && postsRightRef.current) {
      const span = POST_COUNT_PER_SIDE * POST_SPACING;
      const scrollZ = offsetRef.current % POST_SPACING;
      const px = barrierX + 0.05;
      const postY = cfg.showReflectorPoles ? 0.68 : 0.56;
      const tipY = cfg.showReflectorPoles ? 1.2 : 1.18;

      for (let i = 0; i < POST_COUNT_PER_SIDE; i++) {
        const z = minZ + ((i * POST_SPACING + scrollZ) % span);
        _dummy.position.set(-px, postY, z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        postsLeftRef.current.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(px, postY, z);
        _dummy.updateMatrix();
        postsRightRef.current.setMatrixAt(i, _dummy.matrix);

        if (tipsLeftRef.current && tipsRightRef.current) {
          _dummy.position.set(-px, tipY, z);
          _dummy.updateMatrix();
          tipsLeftRef.current.setMatrixAt(i, _dummy.matrix);

          _dummy.position.set(px, tipY, z);
          _dummy.updateMatrix();
          tipsRightRef.current.setMatrixAt(i, _dummy.matrix);
        }
      }
      postsLeftRef.current.instanceMatrix.needsUpdate = true;
      postsRightRef.current.instanceMatrix.needsUpdate = true;
      if (tipsLeftRef.current) tipsLeftRef.current.instanceMatrix.needsUpdate = true;
      if (tipsRightRef.current) tipsRightRef.current.instanceMatrix.needsUpdate = true;
    }

    if (showLamps && lampsLeftRef.current && lampsRightRef.current) {
      const span = LAMP_COUNT_PER_SIDE * LAMP_SPACING;
      const scrollZ = offsetRef.current % LAMP_SPACING;
      const lx = barrierX + 0.42;

      for (let i = 0; i < LAMP_COUNT_PER_SIDE; i++) {
        const z = minZ + ((i * LAMP_SPACING + scrollZ) % span);
        _dummy.position.set(-lx, 2.2, z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        lampsLeftRef.current.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(lx, 2.2, z);
        _dummy.updateMatrix();
        lampsRightRef.current.setMatrixAt(i, _dummy.matrix);

        if (bulbsLeftRef.current && bulbsRightRef.current) {
          _dummy.position.set(-lx + 0.34, 4.35, z);
          _dummy.updateMatrix();
          bulbsLeftRef.current.setMatrixAt(i, _dummy.matrix);

          _dummy.position.set(lx - 0.34, 4.35, z);
          _dummy.updateMatrix();
          bulbsRightRef.current.setMatrixAt(i, _dummy.matrix);
        }

        if (poolsLeftRef.current && poolsRightRef.current) {
          _dummy.rotation.set(-Math.PI / 2, 0, 0);
          _dummy.position.set(-lx + 1.35, DECK_TOP_Y + 0.02, z);
          _dummy.updateMatrix();
          poolsLeftRef.current.setMatrixAt(i, _dummy.matrix);

          _dummy.position.set(lx - 1.35, DECK_TOP_Y + 0.02, z);
          _dummy.updateMatrix();
          poolsRightRef.current.setMatrixAt(i, _dummy.matrix);
        }
      }
      lampsLeftRef.current.instanceMatrix.needsUpdate = true;
      lampsRightRef.current.instanceMatrix.needsUpdate = true;
      if (bulbsLeftRef.current) bulbsLeftRef.current.instanceMatrix.needsUpdate = true;
      if (bulbsRightRef.current) bulbsRightRef.current.instanceMatrix.needsUpdate = true;
      if (poolsLeftRef.current) poolsLeftRef.current.instanceMatrix.needsUpdate = true;
      if (poolsRightRef.current) poolsRightRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="KashmirSnowRoad">
      {/* Main Textured Snowy Highway Surface with Real Bump & Wet Tire-Rut Reflections */}
      <mesh position={[0, DECK_TOP_Y, ROAD_CENTER_Z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[playableWidth, ROAD_LENGTH]} />
        <meshStandardMaterial
          color={cfg.deckColor}
          map={textures.map}
          roughnessMap={textures.roughnessMap}
          bumpMap={textures.bumpMap}
          bumpScale={0.07}
          roughness={1.0}
          metalness={cfg.deckMetalness}
        />
      </mesh>

      {/* Snow-Packed Road Shoulders */}
      {[-1, 1].map((side) => (
        <mesh
          key={`shoulder-${side}`}
          position={[side * (playableWidth / 2 + SHOULDER_WIDTH / 2), DECK_TOP_Y + 0.005, ROAD_CENTER_Z]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[SHOULDER_WIDTH, ROAD_LENGTH]} />
          <meshStandardMaterial
            color={cfg.shoulderColor}
            map={side === -1 ? textures.shoulderMapLeft : textures.shoulderMapRight}
            roughness={0.9}
            metalness={0.02}
          />
        </mesh>
      ))}

      {/* Painted Edge Line */}
      {[-1, 1].map((side) => (
        <mesh
          key={`edge-${side}`}
          position={[side * (playableWidth / 2 + 0.03), DECK_TOP_Y + 0.01, ROAD_CENTER_Z]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.13, ROAD_LENGTH]} />
          <meshStandardMaterial color={cfg.edgeLineColor} roughness={0.62} />
        </mesh>
      ))}

      {/* Sculpted Organic Rolling Snowdrifts Along Both Sides of the Highway */}
      <mesh position={[-bankX, 0.05, ROAD_CENTER_Z]} geometry={bankGeos.left} receiveShadow>
        <meshStandardMaterial color={cfg.snowbankColor} roughness={0.9} metalness={0.03} />
      </mesh>
      <mesh position={[bankX, 0.05, ROAD_CENTER_Z]} geometry={bankGeos.right} receiveShadow>
        <meshStandardMaterial color={cfg.snowbankColor} roughness={0.9} metalness={0.03} />
      </mesh>

      {/* Highway Guardrail / Stone Wall with Snow Dusting */}
      {[-1, 1].map((side) => (
        <group key={`rail-${side}`}>
          <mesh position={[side * barrierX, roadStyle === 'sonmarg' ? 0.24 : 0.42, ROAD_CENTER_Z]} receiveShadow castShadow>
            <boxGeometry
              args={[
                roadStyle === 'sonmarg' ? 0.38 : 0.14,
                roadStyle === 'sonmarg' ? 0.48 : 0.2,
                ROAD_LENGTH,
              ]}
            />
            <meshStandardMaterial
              color={cfg.barrierColor}
              roughness={roadStyle === 'gulmarg' ? 0.42 : 0.72}
              metalness={roadStyle === 'gulmarg' ? 0.75 : 0.08}
            />
          </mesh>
          <mesh position={[side * barrierX, roadStyle === 'sonmarg' ? 0.51 : 0.54, ROAD_CENTER_Z]}>
            <boxGeometry args={[roadStyle === 'sonmarg' ? 0.4 : 0.16, 0.065, ROAD_LENGTH]} />
            <meshStandardMaterial color="#f5f9ff" roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* GULMARG: Red-White Mountain Snow-Depth Reflector Poles */}
      {cfg.showReflectorPoles && (
        <>
          <instancedMesh ref={postsLeftRef} args={[geos.pole, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#dce4ee" roughness={0.38} metalness={0.55} />
          </instancedMesh>
          <instancedMesh ref={postsRightRef} args={[geos.pole, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#dce4ee" roughness={0.38} metalness={0.55} />
          </instancedMesh>
          <instancedMesh ref={tipsLeftRef} args={[geos.poleTip, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#e11d48" emissive="#be123c" emissiveIntensity={isNight ? 2.1 : 0.65} roughness={0.3} />
          </instancedMesh>
          <instancedMesh ref={tipsRightRef} args={[geos.poleTip, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#e11d48" emissive="#be123c" emissiveIntensity={isNight ? 2.1 : 0.65} roughness={0.3} />
          </instancedMesh>
        </>
      )}

      {/* SONMARG: Rustic Snow-Capped Timber Guide Posts */}
      {cfg.showTimberPosts && (
        <>
          <instancedMesh ref={postsLeftRef} args={[geos.timberPost, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#583b27" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={postsRightRef} args={[geos.timberPost, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#583b27" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={tipsLeftRef} args={[geos.timberSnowCap, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#f5f9ff" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={tipsRightRef} args={[geos.timberSnowCap, undefined, POST_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#f5f9ff" roughness={0.92} />
          </instancedMesh>
        </>
      )}

      {/* Warm Vintage Mountain Streetlamps (Always on Pahalgam & all routes at night!) */}
      {showLamps && (
        <>
          <instancedMesh ref={lampsLeftRef} args={[geos.lampPole, undefined, LAMP_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#272e38" roughness={0.42} metalness={0.78} />
          </instancedMesh>
          <instancedMesh ref={lampsRightRef} args={[geos.lampPole, undefined, LAMP_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#272e38" roughness={0.42} metalness={0.78} />
          </instancedMesh>
          <instancedMesh ref={bulbsLeftRef} args={[geos.lampBulb, undefined, LAMP_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#fff3cf" emissive="#ffd166" emissiveIntensity={isNight ? 3.2 : 1.9} />
          </instancedMesh>
          <instancedMesh ref={bulbsRightRef} args={[geos.lampBulb, undefined, LAMP_COUNT_PER_SIDE]} frustumCulled={false}>
            <meshStandardMaterial color="#fff3cf" emissive="#ffd166" emissiveIntensity={isNight ? 3.2 : 1.9} />
          </instancedMesh>
          {isNight && (
            <>
              <instancedMesh ref={poolsLeftRef} args={[geos.lampPool, undefined, LAMP_COUNT_PER_SIDE]} frustumCulled={false}>
                <meshBasicMaterial
                  map={lampPoolTex}
                  color="#ffd580"
                  transparent
                  opacity={0.75}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </instancedMesh>
              <instancedMesh ref={poolsRightRef} args={[geos.lampPool, undefined, LAMP_COUNT_PER_SIDE]} frustumCulled={false}>
                <meshBasicMaterial
                  map={lampPoolTex}
                  color="#ffd580"
                  transparent
                  opacity={0.75}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </instancedMesh>
            </>
          )}
        </>
      )}
    </group>
  );
};
