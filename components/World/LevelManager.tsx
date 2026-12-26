/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text3D, Center } from '@react-three/drei';
import { v4 as uuidv4 } from 'uuid';
import { useStore, getEffectiveSpeed } from '../../store';
import {
  GameObject,
  ObjectType,
  LANE_WIDTH,
  SPAWN_DISTANCE,
  REMOVE_DISTANCE,
  GameStatus,
  KASHMIR_TARGET,
  KASHMIR_COLORS,
  CarVariant,
  PowerUpType,
  POWERUP_COLORS,
} from '../../types';
import { audio } from '../System/Audio';
import { Car } from './Car';

const CAR_HEIGHT = 1.55;
const BOULDER_HEIGHT = 1.25;

const GEM_GEOMETRY = new THREE.OctahedronGeometry(0.32, 0);
const POWERUP_RING_GEO = new THREE.TorusGeometry(0.62, 0.055, 10, 28);
const POWERUP_INNER_RING_GEO = new THREE.TorusGeometry(0.46, 0.035, 8, 22);
const POWERUP_SHIELD_CORE_GEO = new THREE.IcosahedronGeometry(0.36, 0);
const POWERUP_BOLT_GEO = new THREE.ConeGeometry(0.24, 0.72, 4);
const POWERUP_BEACON_GEO = new THREE.RingGeometry(0.42, 0.68, 24);
const SNOWBALL_GEO = new THREE.IcosahedronGeometry(0.42, 1);
const BOULDER_GEO = new THREE.DodecahedronGeometry(0.75, 0);
const BOULDER_SNOW_GEO = new THREE.SphereGeometry(0.62, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);

// Shadow Geometries
const SHADOW_LETTER_GEO = new THREE.PlaneGeometry(1.9, 0.55);
const SHADOW_GEM_GEO = new THREE.CircleGeometry(0.55, 24);
const SHADOW_CAR_GEO = new THREE.PlaneGeometry(1.75, 3.85);
const SHADOW_BALL_GEO = new THREE.CircleGeometry(0.5, 16);
const SHADOW_DEFAULT_GEO = new THREE.CircleGeometry(0.8, 12);

const PARTICLE_COUNT = 500;
const BASE_LETTER_INTERVAL = 125;
const POWERUP_TYPES: PowerUpType[] = ['SPEED', 'SHIELD', 'DOUBLE_GEMS'];

const CAR_COLORS = ['#c81e3a', '#f2f4f7', '#eab308', '#1d4ed8', '#15803d', '#64748b'];
const CAR_VARIANTS: CarVariant[] = ['suv', 'sedan', 'hatchback'];

const getLetterInterval = (level: number) => {
  return BASE_LETTER_INTERVAL * Math.pow(1.35, Math.max(0, level - 1));
};

const SNOWBALL_SPEED = 24;
const FONT_URL = 'https://cdn.jsdelivr.net/npm/three/examples/fonts/helvetiker_bold.typeface.json';

// Reusable vector (zero GC)
const _playerPos = new THREE.Vector3();

// --- Snow & Sparkle Particle Burst System ---
const ParticleSystem: React.FC = () => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(
    () =>
      new Array(PARTICLE_COUNT).fill(0).map(() => ({
        life: 0,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        color: new THREE.Color(),
      })),
    []
  );

  useEffect(() => {
    const handleExplosion = (e: CustomEvent) => {
      const { position, color } = e.detail;
      let spawned = 0;
      const burstAmount = 32;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        if (p.life <= 0) {
          p.life = 0.9 + Math.random() * 0.45;
          p.pos.set(position[0], position[1], position[2]);

          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 2 + Math.random() * 9;

          p.vel
            .set(Math.sin(phi) * Math.cos(theta), Math.sin(phi) * Math.sin(theta) + 0.3, Math.cos(phi))
            .multiplyScalar(speed);

          p.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
          p.rotVel.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5);

          p.color.set(color);

          spawned++;
          if (spawned >= burstAmount) break;
        }
      }
    };

    window.addEventListener('particle-burst', handleExplosion as EventListener);
    return () => window.removeEventListener('particle-burst', handleExplosion as EventListener);
  }, [particles]);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    const safeDelta = Math.min(delta, 0.08);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];
      if (p.life > 0) {
        p.life -= safeDelta * 1.5;
        p.pos.addScaledVector(p.vel, safeDelta);
        p.vel.y -= safeDelta * 7.5;
        p.vel.multiplyScalar(0.97);

        p.rot.x += p.rotVel.x * safeDelta;
        p.rot.y += p.rotVel.y * safeDelta;

        dummy.position.copy(p.pos);
        const scale = Math.max(0, p.life * 0.24);
        dummy.scale.set(scale, scale, scale);
        dummy.rotation.set(p.rot.x, p.rot.y, p.rot.z);
        dummy.updateMatrix();

        mesh.current.setMatrixAt(i, dummy.matrix);
        mesh.current.setColorAt(i, p.color);
      } else {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.current.setMatrixAt(i, dummy.matrix);
      }
    }

    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
      <octahedronGeometry args={[0.42, 0]} />
      <meshBasicMaterial transparent opacity={0.92} />
    </instancedMesh>
  );
};

// Scenic cars visible down the snowy road on the MENU screen
const MenuShowcaseCars: React.FC = () => {
  const status = useStore((state) => state.status);
  if (status !== GameStatus.MENU) return null;

  return (
    <group>
      <group position={[-LANE_WIDTH, 0, -24]}>
        <Car variant="suv" color="#c81e3a" isMoving={false} snowLevel={0.9} />
      </group>
      <group position={[LANE_WIDTH, 0, -40]}>
        <Car variant="sedan" color="#eab308" isMoving={false} snowLevel={0.75} />
      </group>
      <group position={[-LANE_WIDTH, 0, -58]}>
        <Car variant="hatchback" color="#1d4ed8" isMoving={false} snowLevel={0.85} />
      </group>
    </group>
  );
};

const getRandomLane = (laneCount: number) => {
  const max = Math.floor(laneCount / 2);
  return Math.floor(Math.random() * (max * 2 + 1)) - max;
};

export const LevelManager: React.FC = () => {
  const {
    status,
    collectGem,
    collectLetter,
    collectPowerUp,
    syncPowerUpExpiry,
    collectedLetters,
    laneCount,
    setDistance,
    openShop,
    level,
  } = useStore();

  const objectsRef = useRef<GameObject[]>([]);
  const [, setRenderTrigger] = useState(0);
  const prevStatus = useRef(status);
  const prevLevel = useRef(level);

  const playerObjRef = useRef<THREE.Object3D | null>(null);
  const distanceTraveled = useRef(0);
  const nextLetterDistance = useRef(BASE_LETTER_INTERVAL);
  const nextPowerUpDistance = useRef(85);
  const gemStreakRef = useRef({ count: 0, lastMs: 0 });
  const nearMissRef = useRef<Set<string>>(new Set());

  // Handle resets and level-ups
  useEffect(() => {
    const isRestart = status === GameStatus.PLAYING && prevStatus.current === GameStatus.GAME_OVER;
    const isMenuReset = status === GameStatus.MENU;
    const isLevelUp = level !== prevLevel.current && status === GameStatus.PLAYING;
    const isVictoryReset = status === GameStatus.PLAYING && prevStatus.current === GameStatus.VICTORY;
    const isFreshStart = status === GameStatus.PLAYING && prevStatus.current === GameStatus.MENU;

    if (isMenuReset || isRestart || isVictoryReset || isFreshStart) {
      objectsRef.current = [];
      if (isFreshStart || isRestart || isVictoryReset) {
        // Place welcoming cars visible ahead immediately so the snowy highway feels alive from second 1!
        objectsRef.current.push(
          {
            id: uuidv4(),
            type: ObjectType.OBSTACLE,
            position: [-LANE_WIDTH, 0, -48],
            active: true,
            carVariant: 'suv',
            carColor: '#c81e3a',
            speedOffset: 4,
          },
          {
            id: uuidv4(),
            type: ObjectType.GEM,
            position: [0, 1.15, -32],
            active: true,
            color: '#f59e0b',
            points: 50,
          },
          {
            id: uuidv4(),
            type: ObjectType.OBSTACLE,
            position: [LANE_WIDTH, 0, -72],
            active: true,
            carVariant: 'sedan',
            carColor: '#eab308',
            speedOffset: 0,
          },
          {
            id: uuidv4(),
            type: ObjectType.POWERUP,
            position: [0, 1.25, -56],
            active: true,
            powerUpType: 'SPEED',
            color: POWERUP_COLORS.SPEED,
          }
        );
      }
      setRenderTrigger((t) => t + 1);
      distanceTraveled.current = 0;
      nextLetterDistance.current = 60;
      nextPowerUpDistance.current = 115;
      gemStreakRef.current = { count: 0, lastMs: 0 };
      nearMissRef.current.clear();
    } else if (isLevelUp && level > 1) {
      audio.playLevelUp();
      objectsRef.current = objectsRef.current.filter((obj) => obj.position[2] > -75);

      objectsRef.current.push({
        id: uuidv4(),
        type: ObjectType.SHOP_PORTAL,
        position: [0, 0, -96],
        active: true,
      });

      nextLetterDistance.current = distanceTraveled.current - SPAWN_DISTANCE + getLetterInterval(level);
      setRenderTrigger((t) => t + 1);
    } else if (status === GameStatus.GAME_OVER || status === GameStatus.VICTORY) {
      setDistance(Math.floor(distanceTraveled.current));
    }

    prevStatus.current = status;
    prevLevel.current = level;
  }, [status, level, setDistance]);

  useFrame((state) => {
    if (!playerObjRef.current) {
      const group = state.scene.getObjectByName('PlayerGroup');
      if (group && group.children.length > 0) {
        playerObjRef.current = group.children[0];
      }
    }
  });

  useFrame((_, delta) => {
    if (status !== GameStatus.PLAYING) return;

    syncPowerUpExpiry();
    const state = useStore.getState();
    const speed = getEffectiveSpeed(state);

    const safeDelta = Math.min(delta, 0.05);
    const dist = speed * safeDelta;
    distanceTraveled.current += dist;

    let hasChanges = false;
    _playerPos.set(0, 0, 0);
    if (playerObjRef.current) {
      playerObjRef.current.getWorldPosition(_playerPos);
    }

    const currentObjects = objectsRef.current;
    const keptObjects: GameObject[] = [];
    const newSpawns: GameObject[] = [];

    for (const obj of currentObjects) {
      let moveAmount = dist;
      if (obj.speedOffset) {
        moveAmount += obj.speedOffset * safeDelta;
      }
      if (obj.type === ObjectType.MISSILE) {
        moveAmount += SNOWBALL_SPEED * safeDelta;
      }

      const prevZ = obj.position[2];
      obj.position[2] += moveAmount;

      // Level 2+ fast mountain taxi launches a rolling snowball ahead
      if (obj.type === ObjectType.ALIEN && obj.active && !obj.hasFired) {
        if (obj.position[2] > -90) {
          obj.hasFired = true;
          newSpawns.push({
            id: uuidv4(),
            type: ObjectType.MISSILE,
            position: [obj.position[0], 0.9, obj.position[2] + 2.5],
            active: true,
            color: '#e8f4ff',
          });
          hasChanges = true;
          window.dispatchEvent(
            new CustomEvent('particle-burst', {
              detail: { position: [obj.position[0], 1.1, obj.position[2] + 2.2], color: '#ffffff' },
            })
          );
        }
      }

      let keep = true;
      if (obj.active) {
        const zThreshold = obj.type === ObjectType.OBSTACLE && !obj.isSnowBoulder ? 2.15 : 1.7;
        const inZZone = prevZ < _playerPos.z + zThreshold && obj.position[2] > _playerPos.z - zThreshold;

        if (obj.type === ObjectType.SHOP_PORTAL) {
          if (Math.abs(obj.position[2] - _playerPos.z) < 2) {
            openShop();
            obj.active = false;
            hasChanges = true;
            keep = false;
          }
        } else if (inZZone) {
          const dx = Math.abs(obj.position[0] - _playerPos.x);
          if (dx < 0.92) {
            const isDamageSource =
              obj.type === ObjectType.OBSTACLE || obj.type === ObjectType.ALIEN || obj.type === ObjectType.MISSILE;

            if (isDamageSource) {
              const playerBottom = _playerPos.y;
              const playerTop = _playerPos.y + 1.75;

              let objBottom = 0;
              let objTop = CAR_HEIGHT;

              if (obj.type === ObjectType.OBSTACLE && obj.isSnowBoulder) {
                objTop = BOULDER_HEIGHT;
              } else if (obj.type === ObjectType.MISSILE) {
                objBottom = 0.35;
                objTop = 1.35;
              }

              const isHit = playerBottom < objTop && playerTop > objBottom;
              if (isHit) {
                const isShielded = Date.now() < useStore.getState().shieldUntil;
                if (isShielded) {
                  audio.playShieldBlock();
                  obj.active = false;
                  hasChanges = true;
                  window.dispatchEvent(
                    new CustomEvent('particle-burst', {
                      detail: { position: [obj.position[0], 1.15, obj.position[2]], color: '#38bdf8' },
                    })
                  );
                } else {
                  if (obj.type === ObjectType.MISSILE) {
                    audio.playSnowballHit();
                  } else if (obj.type === ObjectType.OBSTACLE && obj.isSnowBoulder) {
                    audio.playBoulderHit();
                  } else {
                    audio.playCarHit();
                  }
                  window.dispatchEvent(new CustomEvent('player-hit', { detail: { silentAudio: true } }));
                  obj.active = false;
                  hasChanges = true;
                  window.dispatchEvent(
                    new CustomEvent('particle-burst', {
                      detail: { position: [obj.position[0], 1.0, obj.position[2]], color: '#e2effc' },
                    })
                  );
                }
              }
            } else {
              const dy = Math.abs(obj.position[1] - _playerPos.y);
              if (dy < 2.5) {
                if (obj.type === ObjectType.GEM) {
                  const now = Date.now();
                  const isDouble = now < useStore.getState().doubleGemsUntil;
                  if (now - gemStreakRef.current.lastMs < 2400) {
                    gemStreakRef.current.count = Math.min(gemStreakRef.current.count + 1, 8);
                  } else {
                    gemStreakRef.current.count = 0;
                  }
                  gemStreakRef.current.lastMs = now;
                  collectGem(obj.points || 50);
                  audio.playGemCollect(gemStreakRef.current.count, isDouble);
                } else if (obj.type === ObjectType.LETTER && obj.targetIndex !== undefined) {
                  collectLetter(obj.targetIndex);
                  audio.playLetterCollect();
                } else if (obj.type === ObjectType.POWERUP && obj.powerUpType) {
                  collectPowerUp(obj.powerUpType);
                  audio.playPowerUp(obj.powerUpType);
                }

                window.dispatchEvent(
                  new CustomEvent('particle-burst', {
                    detail: {
                      position: obj.position,
                      color:
                        obj.type === ObjectType.POWERUP && obj.powerUpType
                          ? POWERUP_COLORS[obj.powerUpType]
                          : obj.color || '#ffffff',
                    },
                  })
                );

                obj.active = false;
                hasChanges = true;
              }
            }
          } else if (
            dx >= 0.92 &&
            dx < LANE_WIDTH + 0.65 &&
            (obj.type === ObjectType.OBSTACLE || obj.type === ObjectType.ALIEN || obj.type === ObjectType.MISSILE) &&
            !nearMissRef.current.has(obj.id)
          ) {
            nearMissRef.current.add(obj.id);
            audio.playNearMiss();
          }
        }
      }

      if (obj.position[2] > REMOVE_DISTANCE) {
        keep = false;
        hasChanges = true;
      }

      if (keep) keptObjects.push(obj);
    }

    if (newSpawns.length > 0) keptObjects.push(...newSpawns);

    // Spawning new cars, boulders, gems, and KASHMIR letters
    const staticObjects = keptObjects.filter((o) => o.type !== ObjectType.MISSILE);
    const furthestZ = staticObjects.length > 0 ? Math.min(...staticObjects.map((o) => o.position[2])) : -20;

    if (furthestZ > -SPAWN_DISTANCE) {
      const minGap = 15 + speed * 0.42;
      const spawnZ = Math.min(furthestZ - minGap, -SPAWN_DISTANCE);

      const isLetterDue = distanceTraveled.current >= nextLetterDistance.current;
      const isPowerUpDue = distanceTraveled.current >= nextPowerUpDistance.current;

      if (isLetterDue) {
        const lane = getRandomLane(laneCount);
        const availableIndices = KASHMIR_TARGET.map((_, i) => i).filter((i) => !collectedLetters.includes(i));

        if (availableIndices.length > 0) {
          const chosenIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
          keptObjects.push({
            id: uuidv4(),
            type: ObjectType.LETTER,
            position: [lane * LANE_WIDTH, 1.1, spawnZ],
            active: true,
            color: KASHMIR_COLORS[chosenIndex],
            value: KASHMIR_TARGET[chosenIndex],
            targetIndex: chosenIndex,
          });
          nextLetterDistance.current += getLetterInterval(level);
          hasChanges = true;
        } else {
          keptObjects.push({
            id: uuidv4(),
            type: ObjectType.GEM,
            position: [lane * LANE_WIDTH, 1.15, spawnZ],
            active: true,
            color: '#f59e0b',
            points: 50,
          });
          hasChanges = true;
        }
      } else if (isPowerUpDue) {
        const lane = getRandomLane(laneCount);
        const pType = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
        keptObjects.push({
          id: uuidv4(),
          type: ObjectType.POWERUP,
          position: [lane * LANE_WIDTH, 1.28, spawnZ],
          active: true,
          powerUpType: pType,
          color: POWERUP_COLORS[pType],
        });
        nextPowerUpDistance.current = distanceTraveled.current + 92 + Math.random() * 52;
        hasChanges = true;
      } else if (Math.random() > 0.08) {
        const isObstacle = Math.random() > 0.22;

        if (isObstacle) {
          const spawnFastTaxi = level >= 2 && Math.random() < 0.24;

          const availableLanes: number[] = [];
          const maxLane = Math.floor(laneCount / 2);
          for (let i = -maxLane; i <= maxLane; i++) availableLanes.push(i);
          availableLanes.sort(() => Math.random() - 0.5);

          if (spawnFastTaxi) {
            const lane = availableLanes[0];
            keptObjects.push({
              id: uuidv4(),
              type: ObjectType.ALIEN,
              position: [lane * LANE_WIDTH, 0, spawnZ],
              active: true,
              carVariant: 'suv',
              carColor: '#eab308',
              speedOffset: 6,
              hasFired: false,
            });
          } else {
            // Never block every lane — always leave at least 1 clear lane!
            const maxSpawn = Math.max(1, availableLanes.length - 1);
            const p = Math.random();
            const countToSpawn = Math.min(maxSpawn, p > 0.72 ? 2 : 1);

            for (let i = 0; i < countToSpawn; i++) {
              const lane = availableLanes[i];
              const laneX = lane * LANE_WIDTH;
              const isSnowBoulder = Math.random() < 0.22;

              if (isSnowBoulder) {
                keptObjects.push({
                  id: uuidv4(),
                  type: ObjectType.OBSTACLE,
                  position: [laneX, 0, spawnZ],
                  active: true,
                  isSnowBoulder: true,
                });
              } else {
                const carVariant = CAR_VARIANTS[Math.floor(Math.random() * CAR_VARIANTS.length)];
                const carColor = CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)];
                const isMovingCar = Math.random() < 0.55;
                keptObjects.push({
                  id: uuidv4(),
                  type: ObjectType.OBSTACLE,
                  position: [laneX, 0, spawnZ],
                  active: true,
                  carVariant,
                  carColor,
                  speedOffset: isMovingCar ? 4 + Math.random() * 5 : 0,
                });
              }

              // Bonus gem floating above the obstacle/car roof for daring jumpers!
              if (Math.random() < 0.35) {
                keptObjects.push({
                  id: uuidv4(),
                  type: ObjectType.GEM,
                  position: [laneX, CAR_HEIGHT + 1.0, spawnZ],
                  active: true,
                  color: '#f59e0b',
                  points: 100,
                });
              }
            }
          }
        } else {
          // Ground Gem Pickup
          const lane = getRandomLane(laneCount);
          keptObjects.push({
            id: uuidv4(),
            type: ObjectType.GEM,
            position: [lane * LANE_WIDTH, 1.15, spawnZ],
            active: true,
            color: Math.random() > 0.4 ? '#0284c7' : '#f59e0b',
            points: 50,
          });
        }
        hasChanges = true;
      }
    }

    if (hasChanges) {
      objectsRef.current = keptObjects;
      setRenderTrigger((t) => t + 1);
    }
  });

  return (
    <group>
      <ParticleSystem />
      <MenuShowcaseCars />
      {objectsRef.current.map((obj) => {
        if (!obj.active) return null;
        return <GameEntity key={obj.id} data={obj} />;
      })}
    </group>
  );
};

const GameEntity: React.FC<{ data: GameObject }> = React.memo(({ data }) => {
  const groupRef = useRef<THREE.Group>(null);
  const visualRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const { laneCount } = useStore();

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.position.set(data.position[0], 0, data.position[2]);
    }
    if (visualRef.current) {
      const baseHeight = data.position[1];
      if (data.type === ObjectType.MISSILE) {
        visualRef.current.rotation.x += delta * 14;
        visualRef.current.rotation.z += delta * 6;
        visualRef.current.position.y = baseHeight;
      } else if (data.type === ObjectType.GEM || data.type === ObjectType.LETTER) {
        visualRef.current.rotation.y += delta * 2.8;
        const bobOffset = Math.sin(state.clock.elapsedTime * 3.8 + data.position[0]) * 0.1;
        visualRef.current.position.y = baseHeight + bobOffset;
        if (shadowRef.current) {
          shadowRef.current.scale.setScalar(1 - bobOffset * 0.8);
        }
      } else if (data.type === ObjectType.POWERUP) {
        visualRef.current.rotation.y += delta * 2.4;
        const bobOffset = Math.sin(state.clock.elapsedTime * 4.2 + data.position[0]) * 0.14;
        visualRef.current.position.y = baseHeight + bobOffset;
        if (shadowRef.current) {
          shadowRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 6.0) * 0.12);
        }
      } else {
        visualRef.current.position.y = baseHeight;
      }
    }
  });

  const shadowGeo = useMemo(() => {
    if (data.type === ObjectType.LETTER) return SHADOW_LETTER_GEO;
    if (data.type === ObjectType.GEM) return SHADOW_GEM_GEO;
    if (data.type === ObjectType.POWERUP) return POWERUP_BEACON_GEO;
    if (data.type === ObjectType.SHOP_PORTAL) return null;
    if (data.type === ObjectType.MISSILE) return SHADOW_BALL_GEO;
    if (data.type === ObjectType.OBSTACLE && !data.isSnowBoulder) return SHADOW_CAR_GEO;
    if (data.type === ObjectType.ALIEN) return SHADOW_CAR_GEO;
    return SHADOW_DEFAULT_GEO;
  }, [data.type, data.isSnowBoulder]);

  const isCar = (data.type === ObjectType.OBSTACLE && !data.isSnowBoulder) || data.type === ObjectType.ALIEN;
  const powerColor = data.powerUpType ? POWERUP_COLORS[data.powerUpType] : '#38bdf8';

  return (
    <group ref={groupRef} position={[data.position[0], 0, data.position[2]]}>
      {data.type !== ObjectType.SHOP_PORTAL && shadowGeo && (
        <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} geometry={shadowGeo}>
          <meshBasicMaterial
            color={data.type === ObjectType.POWERUP ? powerColor : '#1a2c44'}
            opacity={data.type === ObjectType.POWERUP ? 0.72 : isCar ? 0.34 : 0.25}
            transparent
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      <group ref={visualRef} position={[0, data.position[1], 0]}>
        {/* --- KASHMIR TIMBER LODGE SHOP ARCH --- */}
        {data.type === ObjectType.SHOP_PORTAL && (
          <group>
            {/* Left & Right Wooden Pillars */}
            <mesh position={[-(laneCount * LANE_WIDTH) / 2 - 0.6, 2.7, 0]} castShadow>
              <boxGeometry args={[0.7, 5.4, 0.9]} />
              <meshStandardMaterial color="#5e3c24" roughness={0.86} />
            </mesh>
            <mesh position={[(laneCount * LANE_WIDTH) / 2 + 0.6, 2.7, 0]} castShadow>
              <boxGeometry args={[0.7, 5.4, 0.9]} />
              <meshStandardMaterial color="#5e3c24" roughness={0.86} />
            </mesh>
            {/* Overhead Timber Beam */}
            <mesh position={[0, 5.2, 0]} castShadow>
              <boxGeometry args={[laneCount * LANE_WIDTH + 2.6, 1.1, 1.2]} />
              <meshStandardMaterial color="#4e301b" roughness={0.84} />
            </mesh>
            {/* Snow-covered roof ledge */}
            <mesh position={[0, 5.9, 0]}>
              <boxGeometry args={[laneCount * LANE_WIDTH + 3.0, 0.35, 1.45]} />
              <meshStandardMaterial color="#f5f9ff" roughness={0.92} />
            </mesh>
            {/* Glowing Sign */}
            <Center position={[0, 5.2, 0.7]}>
              <Text3D font={FONT_URL} size={0.78} height={0.14}>
                KASHMIR SHOP
                <meshStandardMaterial color="#ffd166" emissive="#f59e0b" emissiveIntensity={1.2} />
              </Text3D>
            </Center>
            {/* Warm welcoming floor glow */}
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[laneCount * LANE_WIDTH, 2.4]} />
              <meshBasicMaterial color="#fde68a" transparent opacity={0.35} />
            </mesh>
          </group>
        )}

        {/* --- CAR OBSTACLE (Parked or Cruising Himalayan Vehicles) --- */}
        {data.type === ObjectType.OBSTACLE && !data.isSnowBoulder && (
          <Car
            variant={data.carVariant || 'suv'}
            color={data.carColor || '#c81e3a'}
            isMoving={(data.speedOffset || 0) > 0}
            snowLevel={0.85}
          />
        )}

        {/* --- SNOW-COVERED BOULDER OBSTACLE --- */}
        {data.type === ObjectType.OBSTACLE && data.isSnowBoulder && (
          <group position={[0, 0.52, 0]}>
            <mesh castShadow receiveShadow geometry={BOULDER_GEO}>
              <meshStandardMaterial color="#586370" roughness={0.92} flatShading />
            </mesh>
            <mesh position={[0, 0.28, 0]} geometry={BOULDER_SNOW_GEO}>
              <meshStandardMaterial color="#f4f8fd" roughness={0.92} />
            </mesh>
          </group>
        )}

        {/* --- LEVEL 2+ FAST KASHMIR TOURIST 4x4 TAXI --- */}
        {data.type === ObjectType.ALIEN && (
          <Car variant="suv" color="#eab308" isMoving isEmergency snowLevel={0.5} />
        )}

        {/* --- ROLLING SNOWBALL --- */}
        {data.type === ObjectType.MISSILE && (
          <mesh castShadow geometry={SNOWBALL_GEO}>
            <meshStandardMaterial color="#f4f9ff" roughness={0.85} emissive="#cfe6ff" emissiveIntensity={0.25} />
          </mesh>
        )}

        {/* --- ALPINE CRYSTAL / SAFFRON GEM --- */}
        {data.type === ObjectType.GEM && (
          <mesh castShadow geometry={GEM_GEOMETRY}>
            <meshStandardMaterial
              color={data.color}
              roughness={0.12}
              metalness={0.75}
              emissive={data.color}
              emissiveIntensity={0.9}
            />
          </mesh>
        )}

        {/* --- COLLECTIBLE SNOW TRACK POWER-UPS --- */}
        {data.type === ObjectType.POWERUP && (
          <group>
            {/* Outer glowing halo ring */}
            <mesh geometry={POWERUP_RING_GEO}>
              <meshStandardMaterial
                color={powerColor}
                emissive={powerColor}
                emissiveIntensity={1.6}
                roughness={0.18}
                metalness={0.5}
              />
            </mesh>
            {/* Tilted inner orbital ring */}
            <mesh rotation={[Math.PI / 3, Math.PI / 4, 0]} geometry={POWERUP_INNER_RING_GEO}>
              <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
            </mesh>

            {data.powerUpType === 'SPEED' && (
              <group rotation={[0.25, 0, -0.35]}>
                <mesh position={[0, 0.14, 0]} geometry={POWERUP_BOLT_GEO}>
                  <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.9} metalness={0.6} roughness={0.15} />
                </mesh>
                <mesh position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]} geometry={POWERUP_BOLT_GEO}>
                  <meshStandardMaterial color="#cffafe" emissive="#06b6d4" emissiveIntensity={1.4} metalness={0.4} roughness={0.2} />
                </mesh>
              </group>
            )}

            {data.powerUpType === 'SHIELD' && (
              <mesh geometry={POWERUP_SHIELD_CORE_GEO}>
                <meshStandardMaterial
                  color="#bae6fd"
                  emissive="#38bdf8"
                  emissiveIntensity={1.6}
                  roughness={0.12}
                  metalness={0.35}
                  transparent
                  opacity={0.9}
                />
              </mesh>
            )}

            {data.powerUpType === 'DOUBLE_GEMS' && (
              <group>
                <mesh position={[-0.22, 0.06, 0]} scale={0.78} geometry={GEM_GEOMETRY}>
                  <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.8} metalness={0.8} roughness={0.1} />
                </mesh>
                <mesh position={[0.22, -0.06, 0]} scale={0.78} geometry={GEM_GEOMETRY}>
                  <meshStandardMaterial color="#fbbf24" emissive="#ea580c" emissiveIntensity={1.8} metalness={0.8} roughness={0.1} />
                </mesh>
              </group>
            )}
          </group>
        )}

        {/* --- KASHMIR 3D COLLECTIBLE LETTER --- */}
        {data.type === ObjectType.LETTER && (
          <group scale={[1.45, 1.45, 1.45]}>
            <Center>
              <Text3D
                font={FONT_URL}
                size={0.82}
                height={0.36}
                bevelEnabled
                bevelThickness={0.03}
                bevelSize={0.025}
                bevelSegments={4}
              >
                {data.value}
                <meshStandardMaterial
                  color={data.color}
                  emissive={data.color}
                  emissiveIntensity={0.65}
                  roughness={0.22}
                  metalness={0.35}
                />
              </Text3D>
            </Center>
          </group>
        )}
      </group>
    </group>
  );
});
