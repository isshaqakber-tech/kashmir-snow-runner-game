/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore, getEffectiveSpeed } from '../../store';
import { LANE_WIDTH, WeatherMode } from '../../types';
import { Road } from './Road';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

// Deterministic 2D hash & smooth value noise for natural mountains, clouds, trees & snow
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbmRidged(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.52;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise2(x * freq, y * freq) * 2 - 1);
    value += n * n * amp;
    freq *= 2.05;
    amp *= 0.48;
  }
  return value;
}

interface WeatherVisuals {
  fogColor: string;
  fogNear: number;
  fogFar: number;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  cloudDensity: number;
  cloudColor: string;
  cloudShadow: string;
  sunIntensity: number;
  sunColor: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  snowSpeedMult: number;
  snowWindX: number;
  snowOpacity: number;
  snowVisibleRatio: number;
  mistOpacity: number;
}

const WEATHER_PRESETS: Record<WeatherMode, WeatherVisuals> = {
  snowfall: {
    fogColor: '#cfdce8',
    fogNear: 38,
    fogFar: 170,
    skyTop: '#4e759c',
    skyMid: '#92adc7',
    skyHorizon: '#dce6ef',
    cloudDensity: 0.62,
    cloudColor: '#f1f6fb',
    cloudShadow: '#8ea3b8',
    sunIntensity: 1.55,
    sunColor: '#fff1d9',
    hemiSky: '#a8c6e5',
    hemiGround: '#d8e3ee',
    hemiIntensity: 1.25,
    snowSpeedMult: 1.0,
    snowWindX: 1.15,
    snowOpacity: 0.9,
    snowVisibleRatio: 1.0,
    mistOpacity: 0.24,
  },
  sunny: {
    fogColor: '#d7e8f7',
    fogNear: 56,
    fogFar: 215,
    skyTop: '#1d5ca8',
    skyMid: '#6ba8e2',
    skyHorizon: '#e5f1fb',
    cloudDensity: 0.34,
    cloudColor: '#ffffff',
    cloudShadow: '#b0c8e0',
    sunIntensity: 2.25,
    sunColor: '#fff2d1',
    hemiSky: '#9ecbff',
    hemiGround: '#e4eef8',
    hemiIntensity: 1.22,
    snowSpeedMult: 0.55,
    snowWindX: 0.35,
    snowOpacity: 0.55,
    snowVisibleRatio: 0.28,
    mistOpacity: 0.1,
  },
  blizzard: {
    fogColor: '#c3d0dc',
    fogNear: 20,
    fogFar: 108,
    skyTop: '#637689',
    skyMid: '#92a4b5',
    skyHorizon: '#c9d5e0',
    cloudDensity: 0.88,
    cloudColor: '#dde6ee',
    cloudShadow: '#738596',
    sunIntensity: 0.95,
    sunColor: '#e9eff5',
    hemiSky: '#adc0d2',
    hemiGround: '#ccd6df',
    hemiIntensity: 1.35,
    snowSpeedMult: 1.95,
    snowWindX: 4.8,
    snowOpacity: 0.96,
    snowVisibleRatio: 1.0,
    mistOpacity: 0.44,
  },
};

const NIGHT_WEATHER_PRESETS: Record<WeatherMode, WeatherVisuals> = {
  snowfall: {
    fogColor: '#0e1b30',
    fogNear: 28,
    fogFar: 145,
    skyTop: '#030814',
    skyMid: '#0c1d38',
    skyHorizon: '#1d3659',
    cloudDensity: 0.54,
    cloudColor: '#364d6d',
    cloudShadow: '#0a1628',
    sunIntensity: 1.15,
    sunColor: '#b8d4ff',
    hemiSky: '#476ba0',
    hemiGround: '#1c2c42',
    hemiIntensity: 0.95,
    snowSpeedMult: 1.05,
    snowWindX: 1.2,
    snowOpacity: 0.92,
    snowVisibleRatio: 1.0,
    mistOpacity: 0.2,
  },
  sunny: {
    fogColor: '#0b1729',
    fogNear: 38,
    fogFar: 175,
    skyTop: '#020612',
    skyMid: '#0a1a33',
    skyHorizon: '#193254',
    cloudDensity: 0.22,
    cloudColor: '#3f5a7e',
    cloudShadow: '#0c182c',
    sunIntensity: 1.35,
    sunColor: '#c4dcff',
    hemiSky: '#4e77b3',
    hemiGround: '#1f314a',
    hemiIntensity: 1.0,
    snowSpeedMult: 0.55,
    snowWindX: 0.35,
    snowOpacity: 0.65,
    snowVisibleRatio: 0.32,
    mistOpacity: 0.08,
  },
  blizzard: {
    fogColor: '#0c1626',
    fogNear: 18,
    fogFar: 92,
    skyTop: '#050b16',
    skyMid: '#122138',
    skyHorizon: '#233856',
    cloudDensity: 0.85,
    cloudColor: '#2e4159',
    cloudShadow: '#0c1524',
    sunIntensity: 0.82,
    sunColor: '#9fc0eb',
    hemiSky: '#3b577d',
    hemiGround: '#182436',
    hemiIntensity: 1.05,
    snowSpeedMult: 1.95,
    snowWindX: 4.8,
    snowOpacity: 0.95,
    snowVisibleRatio: 1.0,
    mistOpacity: 0.34,
  },
};

function getPreset(weather: WeatherMode, isNight: boolean): WeatherVisuals {
  return isNight ? NIGHT_WEATHER_PRESETS[weather] : WEATHER_PRESETS[weather];
}

// --- Procedural Outdoor Alpine PMREM Environment Map (Real Sky/Snow Reflections on Cars & Wet Road!) ---
const OutdoorEnvMap: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#9abce0');

    // Sky hemisphere cap
    const skyGeo = new THREE.SphereGeometry(20, 16, 12);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          vec3 ground = vec3(0.76, 0.82, 0.88);
          vec3 horizon = vec3(0.88, 0.92, 0.96);
          vec3 zenith = vec3(0.22, 0.46, 0.78);
          vec3 col = vDir.y >= 0.0
            ? mix(horizon, zenith, pow(vDir.y, 0.6))
            : mix(horizon, ground, min(1.0, -vDir.y * 3.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(skyGeo, skyMat));

    // Bright winter sun softbox panel for authentic clearcoat specular highlights on cars
    const sunPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(4.0, 3.6, 2.9) })
    );
    sunPanel.position.set(10, 12, 8);
    sunPanel.lookAt(0, 0, 0);
    envScene.add(sunPanel);

    // Secondary soft sky bounce panel
    const bouncePanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.65, 2.0) })
    );
    bouncePanel.position.set(-12, 6, -8);
    bouncePanel.lookAt(0, 0, 0);
    envScene.add(bouncePanel);

    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;

    return () => {
      scene.environment = null;
      rt.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
};

// --- Atmospheric Sky Dome with Animated Layered FBM Volumetric Winter Clouds ---
const WinterSkyDome: React.FC = () => {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uNightMix: { value: 0 },
      uTopColor: { value: new THREE.Color(WEATHER_PRESETS.snowfall.skyTop) },
      uMidColor: { value: new THREE.Color(WEATHER_PRESETS.snowfall.skyMid) },
      uHorizonColor: { value: new THREE.Color(WEATHER_PRESETS.snowfall.skyHorizon) },
      uCloudColor: { value: new THREE.Color(WEATHER_PRESETS.snowfall.cloudColor) },
      uCloudShadow: { value: new THREE.Color(WEATHER_PRESETS.snowfall.cloudShadow) },
      uCloudDensity: { value: WEATHER_PRESETS.snowfall.cloudDensity },
      uSunDir: { value: new THREE.Vector3(0.24, 0.28, -0.92).normalize() },
      uSunColor: { value: new THREE.Color('#fff2d2') },
      uMoonColor: { value: new THREE.Color('#dcebff') },
    }),
    []
  );

  useFrame((state, delta) => {
    if (!matRef.current) return;
    const { weather, timeOfDay } = useStore.getState();
    const isNight = timeOfDay === 'night';
    const w = getPreset(weather, isNight);
    const safeDelta = Math.min(delta, 0.05);
    const u = matRef.current.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uNightMix.value = THREE.MathUtils.lerp(u.uNightMix.value, isNight ? 1 : 0, safeDelta * 2.4);
    u.uTopColor.value.lerp(_color.set(w.skyTop), safeDelta * 2.2);
    u.uMidColor.value.lerp(_color.set(w.skyMid), safeDelta * 2.2);
    u.uHorizonColor.value.lerp(_color.set(w.skyHorizon), safeDelta * 2.2);
    u.uCloudColor.value.lerp(_color.set(w.cloudColor), safeDelta * 2.2);
    u.uCloudShadow.value.lerp(_color.set(w.cloudShadow), safeDelta * 2.2);
    u.uCloudDensity.value = THREE.MathUtils.lerp(u.uCloudDensity.value, w.cloudDensity, safeDelta * 2.2);
  });

  return (
    <mesh scale={[420, 420, 420]}>
      <sphereGeometry args={[1, 36, 24]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          varying vec3 vWorldDir;
          uniform float uTime;
          uniform float uNightMix;
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uCloudColor;
          uniform vec3 uCloudShadow;
          uniform float uCloudDensity;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform vec3 uMoonColor;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float vnoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }
          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * vnoise(p);
              p *= 2.04;
              a *= 0.5;
            }
            return v;
          }

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);

            vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
            sky = mix(sky, uTopColor, smoothstep(0.25, 0.85, h));

            // Crisp twinkling Himalayan starfield visible at night above horizon
            if (uNightMix > 0.01 && dir.y > 0.03) {
              vec2 starGrid = dir.xz / (dir.y + 0.35) * 95.0;
              vec2 cell = floor(starGrid);
              vec2 local = fract(starGrid) - 0.5;
              float rnd = hash(cell);
              if (rnd > 0.968) {
                float d = length(local);
                float twinkle = 0.6 + 0.4 * sin(uTime * (2.2 + rnd * 5.0) + rnd * 40.0);
                float star = smoothstep(0.18, 0.0, d) * twinkle;
                float elevMask = smoothstep(0.04, 0.32, dir.y);
                sky += vec3(0.84, 0.91, 1.0) * star * uNightMix * elevMask * (1.25 - uCloudDensity * 0.85);
              }
              // Faint second layer of tiny Milky Way dust stars
              vec2 microGrid = dir.xz / (dir.y + 0.4) * 185.0 + vec2(7.3, 19.1);
              float mr = hash(floor(microGrid));
              if (mr > 0.985) {
                sky += vec3(0.68, 0.8, 1.0) * 0.55 * uNightMix * smoothstep(0.06, 0.35, dir.y) * (1.0 - uCloudDensity * 0.8);
              }
            }

            // Realistic Mie solar scatter (Day) vs crisp full snow moon (Night)
            float sunDot = max(dot(dir, uSunDir), 0.0);
            float sunHalo = pow(sunDot, 10.0) * 0.34;
            float sunDisc = smoothstep(0.996, 0.9992, sunDot) * (1.2 - uCloudDensity * 0.65);
            vec3 dayGlow = uSunColor * (sunHalo + max(sunDisc, 0.0));

            vec3 moonDir = normalize(vec3(-0.22, 0.34, -0.91));
            float moonDot = max(dot(dir, moonDir), 0.0);
            float moonHalo = pow(moonDot, 14.0) * 0.38;
            float moonDisc = smoothstep(0.9982, 0.999, moonDot) * (1.35 - uCloudDensity * 0.6);
            vec3 nightGlow = uMoonColor * (moonHalo + max(moonDisc, 0.0));

            sky += mix(dayGlow, nightGlow, uNightMix);

            // Layered drifting winter clouds projected onto sky dome
            if (dir.y > 0.02) {
              vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45;
              cloudUv += vec2(uTime * 0.012, uTime * 0.004);
              float n = fbm(cloudUv);
              float detail = fbm(cloudUv * 2.1 - vec2(uTime * 0.01, 0.0));
              float cloudShape = n * 0.72 + detail * 0.28;
              float threshold = 1.0 - uCloudDensity * 0.68;
              float mask = smoothstep(threshold - 0.16, threshold + 0.22, cloudShape);
              mask *= smoothstep(0.02, 0.22, dir.y);

              float light = smoothstep(0.28, 0.78, detail + mix(sunDot, moonDot, uNightMix) * 0.35);
              vec3 cCol = mix(uCloudShadow, uCloudColor, light);
              cCol += mix(uSunColor * pow(sunDot, 6.0) * 0.22, uMoonColor * pow(moonDot, 8.0) * 0.26, uNightMix) * (1.0 - mask * 0.35);

              sky = mix(sky, cCol, mask * 0.9);
            }

            gl_FragColor = vec4(sky, 1.0);
          }
        `}
      />
    </mesh>
  );
};

// --- Soft Canvas Cloud/Snow Texture Helper ---
function createSoftPuffTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.42, 'rgba(235,244,252,0.52)');
  grad.addColorStop(1, 'rgba(225,238,250,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- Sculpted Multi-Ridge Himalayan Mountain Range (Real Granite Cliffs vs Snowfields) ---
function buildMountainRidgeGeo(width: number, depth: number, maxHeight: number, seed: number): THREE.BufferGeometry {
  const segX = 76;
  const segZ = 22;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const nz = z / (depth * 0.5);

    // Taper smoothly down at front and back edges so ridge merges seamlessly into valley terrain
    const zEnv = Math.max(0, 1 - Math.abs(nz) * Math.abs(nz));
    const ridgeMain = fbmRidged(x * 0.014 + seed, z * 0.018 + seed * 0.7, 5);
    const ridgeDetail = fbmRidged(x * 0.045 - seed, z * 0.045, 3) * 0.22;
    const saddle = 0.65 + 0.35 * Math.sin(nx * 2.8 + seed);

    const h = Math.max(0, (ridgeMain * 0.92 + ridgeDetail) * maxHeight * zEnv * saddle);
    pos.setY(i, h - 2.0);
  }
  geo.computeVertexNormals();

  // Compute realistic rock-vs-snow vertex colors based on elevation AND slope normal!
  const normals = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const rockDark = new THREE.Color('#344252');
  const rockFrost = new THREE.Color('#6a7e94');
  const snowShade = new THREE.Color('#cfe0f2');
  const snowPure = new THREE.Color('#f6faff');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ny = Math.max(0, normals.getY(i)); // 1 = flat ledge (holds snow!), 0 = vertical cliff (exposed rock!)
    const elev = THREE.MathUtils.clamp(y / (maxHeight * 0.78), 0, 1);

    // Higher slopes & flatter faces collect bright snow; steep rock cliffs stay craggy slate
    const snowFactor = THREE.MathUtils.smoothstep(ny + elev * 0.36, 0.56, 0.86);
    const rockNoise = noise2(pos.getX(i) * 0.08 + seed, y * 0.09);

    tmp.copy(rockDark).lerp(rockFrost, rockNoise * 0.7 + elev * 0.25);
    const snowCol = _color.copy(snowShade).lerp(snowPure, Math.min(1, elev * 0.85 + ny * 0.28));
    tmp.lerp(snowCol, snowFactor);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

const HimalayanMountains: React.FC = () => {
  const ranges = useMemo(() => {
    return {
      // Towering main backdrop wall (Apharwat / Thajiwas snow massif)
      back: buildMountainRidgeGeo(420, 96, 118, 12.4),
      // Closer left valley glacier wall
      left: buildMountainRidgeGeo(260, 74, 72, 33.1),
      // Closer right valley glacier wall
      right: buildMountainRidgeGeo(260, 74, 76, 51.7),
    };
  }, []);

  useEffect(() => {
    return () => {
      ranges.back.dispose();
      ranges.left.dispose();
      ranges.right.dispose();
    };
  }, [ranges]);

  return (
    <group name="HimalayanRange">
      <mesh geometry={ranges.back} position={[0, -2, -172]} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0.04} />
      </mesh>
      <mesh geometry={ranges.left} position={[-108, -2, -105]} rotation={[0, Math.PI / 2 - 0.14, 0]}>
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0.04} />
      </mesh>
      <mesh geometry={ranges.right} position={[108, -2, -105]} rotation={[0, -Math.PI / 2 + 0.14, 0]}>
        <meshStandardMaterial vertexColors roughness={0.92} metalness={0.04} />
      </mesh>
    </group>
  );
};

// --- Procedural Snow Surface Texture & Bump Map for Authentic Powder Ripples ---
function createSnowSurfaceTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#eff5fc';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = hash2(i, 1.3) * size;
    const y = hash2(i, 7.9) * size;
    const r = 1.5 + hash2(i, 4.1) * 10;
    cCtx.fillStyle = hash2(i, 2.7) > 0.48 ? 'rgba(255,255,255,0.45)' : 'rgba(182,205,228,0.22)';
    cCtx.beginPath();
    cCtx.ellipse(x, y, r * 1.4, r * 0.7, 0.25, 0, Math.PI * 2);
    cCtx.fill();

    const bv = Math.floor(105 + hash2(i, 9.2) * 80);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.beginPath();
    bCtx.ellipse(x, y, r * 1.5, r * 0.65, 0.25, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle sunlit crystalline micro-glints
  for (let i = 0; i < 320; i++) {
    cCtx.fillStyle = 'rgba(255,255,255,0.9)';
    cCtx.fillRect(hash2(i, 11.4) * size, hash2(i, 15.8) * size, 1.5, 1.5);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 18);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(22, 18);

  return { map, bumpMap };
}

const SnowValleyTerrain: React.FC = () => {
  const scrollOffset = useRef(0);
  const { terrainGeo, snowTex } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(340, 290, 56, 40);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const distFromRoad = Math.max(0, Math.abs(x) - 10.2);
      const n1 = noise2(x * 0.06, z * 0.05) * 2 - 1;
      const n2 = noise2(x * 0.14 + 9, z * 0.11 - 4) * 2 - 1;
      const hills = Math.min(distFromRoad * 0.24, 19) + (n1 * 2.4 + n2 * 0.8) * Math.min(distFromRoad * 0.09, 1.6);
      pos.setY(i, Math.abs(x) < 9.2 ? -0.45 : -0.05 + Math.max(0, hills));
    }
    geo.computeVertexNormals();
    return { terrainGeo: geo, snowTex: createSnowSurfaceTextures() };
  }, []);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      snowTex.map.dispose();
      snowTex.bumpMap.dispose();
    };
  }, [terrainGeo, snowTex]);

  useFrame((_, delta) => {
    const speed = getEffectiveSpeed(useStore.getState());
    if (speed > 0) {
      scrollOffset.current += speed * Math.min(delta, 0.05) * 0.06;
      snowTex.map.offset.y = scrollOffset.current;
      snowTex.bumpMap.offset.y = scrollOffset.current;
    }
  });

  return (
    <mesh geometry={terrainGeo} position={[0, 0, -90]} receiveShadow>
      <meshStandardMaterial
        color="#f2f7fd"
        map={snowTex.map}
        bumpMap={snowTex.bumpMap}
        bumpScale={0.18}
        roughness={0.86}
        metalness={0.04}
      />
    </mesh>
  );
};

// --- Multi-Layered Organic Snowfall (Intensifies Heavily as Each KASHMIR Gem is Collected 1 by 1!) ---
const FallingSnow: React.FC = () => {
  const count = 3400;
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.PointsMaterial>(null);

  const { positions, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 95;
      pos[i * 3 + 1] = Math.random() * 34;
      pos[i * 3 + 2] = -145 + Math.random() * 168;
      s[i] = Math.random();
    }
    return { positions: pos, seeds: s };
  }, []);

  const flakeTex = useMemo(() => createSoftPuffTexture(), []);
  useEffect(() => () => flakeTex.dispose(), [flakeTex]);

  useFrame((state, delta) => {
    if (!pointsRef.current || !matRef.current) return;
    const safeDelta = Math.min(delta, 0.05);
    const stateData = useStore.getState();
    const { weather, collectedLetters, snowFlurryBoost, timeOfDay } = stateData;
    const isNight = timeOfDay === 'night';
    const speed = getEffectiveSpeed(stateData);
    const w = getPreset(weather, isNight);
    const t = state.clock.elapsedTime;
    const pos = pointsRef.current.geometry.attributes.position.array as Float32Array;

    // Snowfall builds steadily heavier with every single KASHMIR gem collected (0 -> 7)!
    const gemRatio = Math.min(1, collectedLetters.length / 7);
    const weatherIntensity = Math.min(1.65, w.snowVisibleRatio + gemRatio * 0.72 + snowFlurryBoost * 0.18);
    const activeCount = Math.min(count, Math.floor(count * Math.min(1, weatherIntensity)));
    const dynamicSpeed = w.snowSpeedMult * (1 + gemRatio * 0.85 + snowFlurryBoost * 0.25);
    const dynamicWind = w.snowWindX + gemRatio * 2.4;
    const targetOpacity = Math.min(1, w.snowOpacity + gemRatio * 0.28);
    const targetSize = 0.42 + gemRatio * 0.16;

    matRef.current.opacity = THREE.MathUtils.lerp(matRef.current.opacity, targetOpacity, safeDelta * 2.8);
    matRef.current.size = THREE.MathUtils.lerp(matRef.current.size, targetSize, safeDelta * 2.5);
    matRef.current.color.lerp(_color.set(isNight ? '#cfe3ff' : '#ffffff'), safeDelta * 2.5);

    for (let i = 0; i < count; i++) {
      if (i >= activeCount) {
        pos[i * 3 + 1] = -999;
        continue;
      }
      if (pos[i * 3 + 1] < -20) {
        pos[i * 3 + 1] = Math.random() * 32;
      }
      const d = 0.6 + seeds[i] * 1.3;
      const sway = Math.sin(t * (0.85 + seeds[i] * 0.95) + i) * (1.1 + gemRatio * 0.6);
      let x = pos[i * 3] + (sway + dynamicWind) * safeDelta;
      let y = pos[i * 3 + 1] - (2.3 + d * 2.2) * dynamicSpeed * safeDelta;
      let z = pos[i * 3 + 2] + (speed > 0 ? speed * 0.9 : 3.2) * safeDelta;

      if (y < -0.4) {
        y = 26 + Math.random() * 10;
        x = (Math.random() - 0.5) * 95;
      }
      if (z > 24) z = -145 - Math.random() * 20;
      if (x > 48) x = -48;
      if (x < -48) x = 48;

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        map={flakeTex}
        size={0.44}
        color="#ffffff"
        transparent
        opacity={0.85}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
};

// --- Low Drifting Valley Mist Wisps Floating Along Pine Bases ---
const ValleyMist: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const mistTex = useMemo(() => createSoftPuffTexture(), []);
  useEffect(() => () => mistTex.dispose(), [mistTex]);

  const wisps = useMemo(() => {
    const arr: { x: number; y: number; z: number; sx: number; sy: number; speed: number }[] = [];
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      arr.push({
        x: side * (16 + hash2(i, 3.1) * 42),
        y: 3.5 + hash2(i, 8.2) * 8,
        z: -165 + (i / 18) * 165,
        sx: 38 + hash2(i, 2.4) * 32,
        sy: 12 + hash2(i, 5.7) * 9,
        speed: 0.4 + hash2(i, 9.5) * 0.7,
      });
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const { weather, timeOfDay } = useStore.getState();
    const isNight = timeOfDay === 'night';
    const w = getPreset(weather, isNight);
    const t = state.clock.elapsedTime;
    const safeDelta = Math.min(delta, 0.05);

    groupRef.current.children.forEach((child, idx) => {
      const m = wisps[idx];
      if (!m) return;
      child.position.x = m.x + Math.sin(t * 0.08 * m.speed + idx) * 9;
      const mesh = child as THREE.Mesh;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.opacity = THREE.MathUtils.lerp(mat.opacity, w.mistOpacity * (0.65 + (idx % 3) * 0.16), safeDelta * 2);
        mat.color.lerp(_color.set(isNight ? '#243c5e' : '#e7eff7'), safeDelta * 2);
      }
    });
  });

  return (
    <group ref={groupRef} name="ValleyMist">
      {wisps.map((m, i) => (
        <mesh key={`mist-${i}`} position={[m.x, m.y, m.z]}>
          <planeGeometry args={[m.sx, m.sy]} />
          <meshBasicMaterial
            map={mistTex}
            color="#e7eff7"
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

// --- Irregular Organic Pine Bough Geometry (replaces rigid flat cones!) ---
function buildOrganicBoughGeo(radius: number, height: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, 11, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      const flare = 1 + Math.sin(ang * 5 + seed) * 0.16 + Math.cos(ang * 3 - y * 1.4) * 0.1;
      const droop = Math.max(0, (radius - r) * 0.0) - (1 - (y + height / 2) / height) * 0.16 * (0.5 + 0.5 * Math.sin(ang * 5));
      pos.setXYZ(i, x * flare, y + droop, z * flare);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

const TREE_COUNT = 135;
const TREE_SPAN_Z = 215;

const DeodarPineForest: React.FC = () => {
  const laneCount = useStore((state) => state.laneCount);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const b1Ref = useRef<THREE.InstancedMesh>(null);
  const b2Ref = useRef<THREE.InstancedMesh>(null);
  const b3Ref = useRef<THREE.InstancedMesh>(null);
  const b4Ref = useRef<THREE.InstancedMesh>(null);
  const s1Ref = useRef<THREE.InstancedMesh>(null);
  const s2Ref = useRef<THREE.InstancedMesh>(null);
  const s3Ref = useRef<THREE.InstancedMesh>(null);
  const s4Ref = useRef<THREE.InstancedMesh>(null);
  const scrollOffset = useRef(0);

  const treeData = useMemo(() => {
    const arr: { side: number; distOffset: number; z: number; scale: number; rot: number; tint: number }[] = [];
    for (let i = 0; i < TREE_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const band = (i % 7) * 4.5;
      arr.push({
        side,
        distOffset: 4.1 + band + hash2(i, 1.7) * 5.0,
        z: -188 + (i / TREE_COUNT) * TREE_SPAN_Z + (hash2(i, 4.3) - 0.5) * 4,
        scale: 0.72 + hash2(i, 8.8) * 0.92,
        rot: hash2(i, 2.2) * Math.PI * 2,
        tint: 0.8 + hash2(i, 6.1) * 0.36,
      });
    }
    return arr;
  }, []);

  const geos = useMemo(() => ({
    trunk: new THREE.CylinderGeometry(0.16, 0.3, 2.3, 8),
    b1: buildOrganicBoughGeo(2.35, 3.0, 1.1),
    b2: buildOrganicBoughGeo(1.9, 2.7, 2.4),
    b3: buildOrganicBoughGeo(1.42, 2.4, 3.7),
    b4: buildOrganicBoughGeo(0.92, 2.0, 5.1),
    s1: buildOrganicBoughGeo(2.05, 1.25, 1.1),
    s2: buildOrganicBoughGeo(1.66, 1.2, 2.4),
    s3: buildOrganicBoughGeo(1.24, 1.15, 3.7),
    s4: buildOrganicBoughGeo(0.82, 1.12, 5.1),
  }), []);

  useEffect(() => {
    return () => {
      Object.values(geos).forEach((g) => g.dispose());
    };
  }, [geos]);

  // Apply natural forest green tint variation across pine instances
  useEffect(() => {
    const refs = [b1Ref.current, b2Ref.current, b3Ref.current, b4Ref.current];
    const baseColors = ['#1b3b2b', '#1f4532', '#234e39', '#285942'];
    refs.forEach((mesh, tier) => {
      if (!mesh) return;
      const base = new THREE.Color(baseColors[tier]);
      for (let i = 0; i < TREE_COUNT; i++) {
        _color.copy(base).multiplyScalar(treeData[i].tint);
        mesh.setColorAt(i, _color);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [treeData]);

  useFrame((_, delta) => {
    if (!trunkRef.current || !b1Ref.current || !b2Ref.current || !b3Ref.current || !b4Ref.current) return;
    const safeDelta = Math.min(delta, 0.05);
    const speed = getEffectiveSpeed(useStore.getState());
    scrollOffset.current += speed * safeDelta;
    const halfRoad = (laneCount * LANE_WIDTH) / 2 + 1.85;

    for (let i = 0; i < TREE_COUNT; i++) {
      const t = treeData[i];
      const rawZ = t.z + scrollOffset.current;
      const z = -188 + (((rawZ + 188) % TREE_SPAN_Z) + TREE_SPAN_Z) % TREE_SPAN_Z;
      const x = t.side * (halfRoad + t.distOffset);
      const baseY = Math.max(0, (Math.abs(x) - 10.2) * 0.14);
      const s = t.scale;

      _dummy.rotation.set(0, t.rot, 0);
      _dummy.scale.set(s, s, s);

      _dummy.position.set(x, baseY + 1.0 * s, z);
      _dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(x, baseY + 2.65 * s, z);
      _dummy.updateMatrix();
      b1Ref.current.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(x, baseY + 4.15 * s, z);
      _dummy.updateMatrix();
      b2Ref.current.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(x, baseY + 5.55 * s, z);
      _dummy.updateMatrix();
      b3Ref.current.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(x, baseY + 6.8 * s, z);
      _dummy.updateMatrix();
      b4Ref.current.setMatrixAt(i, _dummy.matrix);

      if (s1Ref.current) {
        _dummy.position.set(x, baseY + 3.45 * s, z);
        _dummy.updateMatrix();
        s1Ref.current.setMatrixAt(i, _dummy.matrix);
      }
      if (s2Ref.current) {
        _dummy.position.set(x, baseY + 4.88 * s, z);
        _dummy.updateMatrix();
        s2Ref.current.setMatrixAt(i, _dummy.matrix);
      }
      if (s3Ref.current) {
        _dummy.position.set(x, baseY + 6.2 * s, z);
        _dummy.updateMatrix();
        s3Ref.current.setMatrixAt(i, _dummy.matrix);
      }
      if (s4Ref.current) {
        _dummy.position.set(x, baseY + 7.25 * s, z);
        _dummy.updateMatrix();
        s4Ref.current.setMatrixAt(i, _dummy.matrix);
      }
    }

    trunkRef.current.instanceMatrix.needsUpdate = true;
    b1Ref.current.instanceMatrix.needsUpdate = true;
    b2Ref.current.instanceMatrix.needsUpdate = true;
    b3Ref.current.instanceMatrix.needsUpdate = true;
    b4Ref.current.instanceMatrix.needsUpdate = true;
    if (s1Ref.current) s1Ref.current.instanceMatrix.needsUpdate = true;
    if (s2Ref.current) s2Ref.current.instanceMatrix.needsUpdate = true;
    if (s3Ref.current) s3Ref.current.instanceMatrix.needsUpdate = true;
    if (s4Ref.current) s4Ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="DeodarPineForest">
      <instancedMesh ref={trunkRef} args={[geos.trunk, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#4a3120" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={b1Ref} args={[geos.b1, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={b2Ref} args={[geos.b2, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={b3Ref} args={[geos.b3, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={b4Ref} args={[geos.b4, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#ffffff" roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={s1Ref} args={[geos.s1, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#f2f7fd" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={s2Ref} args={[geos.s2, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#f4f8fd" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={s3Ref} args={[geos.s3, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#f6faff" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={s4Ref} args={[geos.s4, undefined, TREE_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#f8fbff" roughness={0.92} flatShading />
      </instancedMesh>
    </group>
  );
};

// --- Authentic Kashmiri Wooden Mountain Chalets with Chimney Smoke ---
const KashmiriChalets: React.FC = () => {
  const laneCount = useStore((state) => state.laneCount);
  const timeOfDay = useStore((state) => state.timeOfDay);
  const isNight = timeOfDay === 'night';
  const groupRef = useRef<THREE.Group>(null);
  const smokeRef = useRef<THREE.Group>(null);
  const scrollOffset = useRef(0);
  const smokeTex = useMemo(() => createSoftPuffTexture(), []);
  useEffect(() => () => smokeTex.dispose(), [smokeTex]);

  const huts = useMemo(
    () => [
      { side: -1, extraX: 6.4, baseZ: -38, rot: 0.24 },
      { side: 1, extraX: 7.4, baseZ: -86, rot: -0.22 },
      { side: -1, extraX: 6.8, baseZ: -138, rot: 0.16 },
      { side: 1, extraX: 6.9, baseZ: -178, rot: -0.28 },
    ],
    []
  );

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const safeDelta = Math.min(delta, 0.05);
    const speed = getEffectiveSpeed(useStore.getState());
    scrollOffset.current += speed * safeDelta;
    const halfRoad = (laneCount * LANE_WIDTH) / 2 + 2.5;
    const span = 210;
    const t = state.clock.elapsedTime;

    groupRef.current.children.forEach((child, i) => {
      const h = huts[i];
      if (!h) return;
      const rawZ = h.baseZ + scrollOffset.current;
      const z = -185 + (((rawZ + 185) % span) + span) % span;
      child.position.set(h.side * (halfRoad + h.extraX), 0.1, z);

      // Soft gently drifting chimney smoke wisps
      const smokeGroup = child.getObjectByName('ChimneySmoke');
      if (smokeGroup) {
        smokeGroup.children.forEach((puff, pi) => {
          const cycle = (t * 0.45 + pi * 0.33 + i * 0.21) % 1;
          puff.position.set(1.2 + cycle * 1.4, 5.6 + cycle * 3.8, -1.0 + Math.sin(t + pi) * 0.2);
          puff.scale.setScalar(0.8 + cycle * 2.2);
          const mat = (puff as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (mat) mat.opacity = (1 - cycle) * 0.35;
        });
      }
    });
  });

  return (
    <group ref={groupRef} name="KashmiriChalets">
      {huts.map((h, i) => (
        <group key={`hut-${i}`} rotation={[0, h.rot, 0]}>
          {/* Stacked Stone Foundation */}
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.75, 0.78, 5.5]} />
            <meshStandardMaterial color="#58616c" roughness={0.95} />
          </mesh>
          {/* Cedar / Deodar Timber Walls */}
          <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.4, 2.35, 5.2]} />
            <meshStandardMaterial color="#67432a" roughness={0.86} />
          </mesh>
          {/* Dark Timber Corner Beams */}
          {[-2.18, 2.18].map((bx) =>
            [-2.58, 2.58].map((bz) => (
              <mesh key={`beam-${bx}-${bz}`} position={[bx, 1.85, bz]}>
                <boxGeometry args={[0.2, 2.4, 0.2]} />
                <meshStandardMaterial color="#3c2617" roughness={0.9} />
              </mesh>
            ))
          )}
          {/* Steep Snow-Covered Gable Roof */}
          <mesh position={[0, 4.15, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[4.45, 2.85, 4]} />
            <meshStandardMaterial color="#f5f9ff" roughness={0.9} />
          </mesh>
          {/* Wooden Eave Trim */}
          <mesh position={[0, 3.04, 0]}>
            <boxGeometry args={[4.95, 0.16, 5.75]} />
            <meshStandardMaterial color="#422919" roughness={0.88} />
          </mesh>
          {/* Stone Chimney */}
          <mesh position={[1.2, 4.7, -1.0]}>
            <boxGeometry args={[0.65, 1.9, 0.65]} />
            <meshStandardMaterial color="#4f565f" roughness={0.94} />
          </mesh>
          {/* Rising Chimney Smoke Puffs */}
          <group name="ChimneySmoke" ref={i === 0 ? smokeRef : undefined}>
            {[0, 1, 2].map((p) => (
              <mesh key={`sp-${p}`} position={[1.2, 6.0, -1.0]}>
                <planeGeometry args={[1.4, 1.4]} />
                <meshBasicMaterial map={smokeTex} color="#dce3ea" transparent opacity={0.28} depthWrite={false} />
              </mesh>
            ))}
          </group>
          {/* Warm Glowing Multi-Pane Windows */}
          <group position={[0, 1.82, 2.63]}>
            <mesh>
              <boxGeometry args={[1.48, 1.0, 0.08]} />
              <meshStandardMaterial color="#ffe9b3" emissive="#ffb040" emissiveIntensity={isNight ? 3.2 : 1.65} />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[0.07, 1.05, 0.04]} />
              <meshStandardMaterial color="#3c2617" />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <boxGeometry args={[1.52, 0.07, 0.04]} />
              <meshStandardMaterial color="#3c2617" />
            </mesh>
          </group>
          <mesh position={[h.side === -1 ? 2.22 : -2.22, 1.82, 0]}>
            <boxGeometry args={[0.08, 0.96, 1.44]} />
            <meshStandardMaterial color="#ffe9b3" emissive="#ffb040" emissiveIntensity={isNight ? 3.2 : 1.65} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// --- Natural Roadside Snow-Capped Granite Boulders & Silver Birch Winter Trees ---
const BOULDER_COUNT = 48;
const BIRCH_COUNT = 34;

const NaturalValleyDetails: React.FC = () => {
  const laneCount = useStore((state) => state.laneCount);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const rockCapRef = useRef<THREE.InstancedMesh>(null);
  const birchTrunkRef = useRef<THREE.InstancedMesh>(null);
  const birchBranchLRef = useRef<THREE.InstancedMesh>(null);
  const birchBranchRRef = useRef<THREE.InstancedMesh>(null);
  const scrollOffset = useRef(0);

  const boulders = useMemo(() => {
    const arr: { side: number; extraX: number; z: number; sx: number; sy: number; sz: number; rot: number }[] = [];
    for (let i = 0; i < BOULDER_COUNT; i++) {
      arr.push({
        side: i % 2 === 0 ? -1 : 1,
        extraX: 2.3 + hash2(i, 5.2) * 14,
        z: -185 + (i / BOULDER_COUNT) * 210,
        sx: 0.7 + hash2(i, 1.4) * 1.4,
        sy: 0.45 + hash2(i, 2.9) * 0.9,
        sz: 0.7 + hash2(i, 4.1) * 1.25,
        rot: hash2(i, 7.6) * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  const birches = useMemo(() => {
    const arr: { side: number; extraX: number; z: number; scale: number; rot: number }[] = [];
    for (let i = 0; i < BIRCH_COUNT; i++) {
      arr.push({
        side: i % 2 === 0 ? -1 : 1,
        extraX: 3.6 + hash2(i, 9.1) * 12,
        z: -182 + (i / BIRCH_COUNT) * 208,
        scale: 0.8 + hash2(i, 3.8) * 0.85,
        rot: hash2(i, 6.4) * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  const geos = useMemo(
    () => ({
      rock: new THREE.DodecahedronGeometry(0.85, 0),
      rockCap: new THREE.SphereGeometry(0.72, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      birchTrunk: new THREE.CylinderGeometry(0.08, 0.16, 4.4, 7),
      birchBranch: new THREE.CylinderGeometry(0.03, 0.065, 1.9, 6),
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
    scrollOffset.current += speed * safeDelta;
    const halfRoad = (laneCount * LANE_WIDTH) / 2 + 1.85;
    const span = 210;

    if (rockRef.current && rockCapRef.current) {
      for (let i = 0; i < BOULDER_COUNT; i++) {
        const b = boulders[i];
        const rawZ = b.z + scrollOffset.current;
        const z = -185 + (((rawZ + 185) % span) + span) % span;
        const x = b.side * (halfRoad + b.extraX);
        const y = Math.max(0, (Math.abs(x) - 10.2) * 0.14) + 0.15;

        _dummy.position.set(x, y, z);
        _dummy.rotation.set(0.15, b.rot, 0.1);
        _dummy.scale.set(b.sx, b.sy, b.sz);
        _dummy.updateMatrix();
        rockRef.current.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(x, y + 0.34 * b.sy, z);
        _dummy.rotation.set(0, b.rot, 0);
        _dummy.scale.set(b.sx * 0.92, b.sy * 0.72, b.sz * 0.92);
        _dummy.updateMatrix();
        rockCapRef.current.setMatrixAt(i, _dummy.matrix);
      }
      rockRef.current.instanceMatrix.needsUpdate = true;
      rockCapRef.current.instanceMatrix.needsUpdate = true;
    }

    if (birchTrunkRef.current && birchBranchLRef.current && birchBranchRRef.current) {
      for (let i = 0; i < BIRCH_COUNT; i++) {
        const b = birches[i];
        const rawZ = b.z + scrollOffset.current;
        const z = -185 + (((rawZ + 185) % span) + span) % span;
        const x = b.side * (halfRoad + b.extraX);
        const y = Math.max(0, (Math.abs(x) - 10.2) * 0.14);
        const s = b.scale;

        _dummy.position.set(x, y + 2.1 * s, z);
        _dummy.rotation.set(0, b.rot, (i % 3 - 1) * 0.04);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        birchTrunkRef.current.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(x - 0.42 * s, y + 3.8 * s, z);
        _dummy.rotation.set(0.15, b.rot, 0.55);
        _dummy.updateMatrix();
        birchBranchLRef.current.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(x + 0.4 * s, y + 3.55 * s, z);
        _dummy.rotation.set(-0.12, b.rot, -0.5);
        _dummy.updateMatrix();
        birchBranchRRef.current.setMatrixAt(i, _dummy.matrix);
      }
      birchTrunkRef.current.instanceMatrix.needsUpdate = true;
      birchBranchLRef.current.instanceMatrix.needsUpdate = true;
      birchBranchRRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="NaturalValleyDetails">
      <instancedMesh ref={rockRef} args={[geos.rock, undefined, BOULDER_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#55606e" roughness={0.94} flatShading />
      </instancedMesh>
      <instancedMesh ref={rockCapRef} args={[geos.rockCap, undefined, BOULDER_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#f2f7fd" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={birchTrunkRef} args={[geos.birchTrunk, undefined, BIRCH_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#cbc6bd" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={birchBranchLRef} args={[geos.birchBranch, undefined, BIRCH_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#b0a99f" roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={birchBranchRRef} args={[geos.birchBranch, undefined, BIRCH_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color="#b0a99f" roughness={0.94} />
      </instancedMesh>
    </group>
  );
};

// --- Dynamic Weather-Driven & Day/Night Lighting & Fog Controller ---
const DynamicWeatherRig: React.FC = () => {
  const fogRef = useRef<THREE.Fog>(null);
  const bgRef = useRef<THREE.Color>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);

  useFrame((_, delta) => {
    const { weather, collectedLetters, timeOfDay } = useStore.getState();
    const isNight = timeOfDay === 'night';
    const w = getPreset(weather, isNight);
    const gemRatio = Math.min(1, collectedLetters.length / 7);
    const safeDelta = Math.min(delta, 0.05);

    const dynamicFogNear = Math.max(14, w.fogNear - gemRatio * 14);
    const dynamicFogFar = Math.max(76, w.fogFar - gemRatio * 34);

    if (fogRef.current) {
      fogRef.current.color.lerp(_color.set(w.fogColor), safeDelta * 2.5);
      fogRef.current.near = THREE.MathUtils.lerp(fogRef.current.near, dynamicFogNear, safeDelta * 2.5);
      fogRef.current.far = THREE.MathUtils.lerp(fogRef.current.far, dynamicFogFar, safeDelta * 2.5);
    }
    if (bgRef.current) {
      bgRef.current.lerp(_color.set(w.fogColor), safeDelta * 2.5);
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerp(_color.set(w.hemiSky), safeDelta * 2.5);
      hemiRef.current.groundColor.lerp(_color.set(w.hemiGround), safeDelta * 2.5);
      hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, w.hemiIntensity, safeDelta * 2.5);
    }
    if (sunRef.current) {
      sunRef.current.color.lerp(_color.set(w.sunColor), safeDelta * 2.5);
      sunRef.current.intensity = THREE.MathUtils.lerp(
        sunRef.current.intensity,
        w.sunIntensity * (1 - gemRatio * 0.22),
        safeDelta * 2.5
      );
    }
    if (rimRef.current) {
      rimRef.current.color.lerp(_color.set(isNight ? '#7cb4ff' : '#b4d6ff'), safeDelta * 2.5);
      rimRef.current.intensity = THREE.MathUtils.lerp(rimRef.current.intensity, isNight ? 0.78 : 0.68, safeDelta * 2.5);
    }
  });

  return (
    <>
      <color ref={bgRef} attach="background" args={[WEATHER_PRESETS.sunny.fogColor]} />
      <fog ref={fogRef} attach="fog" args={[WEATHER_PRESETS.sunny.fogColor, WEATHER_PRESETS.sunny.fogNear, WEATHER_PRESETS.sunny.fogFar]} />

      <hemisphereLight
        ref={hemiRef}
        args={[WEATHER_PRESETS.sunny.hemiSky, WEATHER_PRESETS.sunny.hemiGround, WEATHER_PRESETS.sunny.hemiIntensity]}
      />
      <directionalLight
        ref={sunRef}
        position={[22, 34, 18]}
        intensity={WEATHER_PRESETS.sunny.sunIntensity}
        color={WEATHER_PRESETS.sunny.sunColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={5}
        shadow-camera-far={95}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.0005}
        shadow-normalBias={0.025}
      />
      <directionalLight ref={rimRef} position={[-14, 16, -24]} intensity={0.68} color="#b4d6ff" />
    </>
  );
};

export const Environment: React.FC = () => {
  return (
    <>
      <OutdoorEnvMap />
      <DynamicWeatherRig />
      <WinterSkyDome />
      <HimalayanMountains />
      <SnowValleyTerrain />
      <Road />
      <DeodarPineForest />
      <NaturalValleyDetails />
      <KashmiriChalets />
      <ValleyMist />
      <FallingSnow />
    </>
  );
};
