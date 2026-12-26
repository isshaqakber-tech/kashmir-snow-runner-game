/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */


import { create } from 'zustand';
import { GameStatus, RUN_SPEED_BASE, RoadStyle, Gender, WeatherMode, KASHMIR_TARGET } from './types';

interface GameState {
  status: GameStatus;
  score: number;
  lives: number;
  maxLives: number;
  speed: number;
  collectedLetters: number[]; 
  level: number;
  laneCount: number;
  gemsCollected: number;
  distance: number;
  roadStyle: RoadStyle;
  gender: Gender;
  weather: WeatherMode;
  isMusicMuted: boolean;
  snowFlurryBoost: number;
  levelAnnouncement: string | null;
  
  // Inventory / Abilities
  hasDoubleJump: boolean;
  hasImmortality: boolean;
  isImmortalityActive: boolean;

  // Actions
  startGame: () => void;
  restartGame: () => void;
  takeDamage: () => void;
  addScore: (amount: number) => void;
  collectGem: (value: number) => void;
  collectLetter: (index: number) => void;
  setStatus: (status: GameStatus) => void;
  setDistance: (dist: number) => void;
  setGender: (gender: Gender) => void;
  
  // Shop / Abilities
  buyItem: (type: 'DOUBLE_JUMP' | 'MAX_LIFE' | 'HEAL' | 'IMMORTAL', cost: number) => boolean;
  advanceLevel: () => void;
  openShop: () => void;
  closeShop: () => void;
  activateImmortality: () => void;
  setRoadStyle: (style: RoadStyle) => void;
  cycleRoadStyle: () => void;
  setWeather: (weather: WeatherMode) => void;
  toggleMusic: () => void;
  clearLevelAnnouncement: () => void;
}

const ROAD_STYLE_ORDER: RoadStyle[] = ['gulmarg', 'sonmarg', 'pahalgam'];
const MAX_LEVEL = 3;

export const useStore = create<GameState>((set, get) => ({
  status: GameStatus.MENU,
  score: 0,
  lives: 3,
  maxLives: 3,
  speed: 0,
  collectedLetters: [],
  level: 1,
  laneCount: 3,
  gemsCollected: 0,
  distance: 0,
  roadStyle: 'gulmarg',
  gender: 'male',
  weather: 'sunny',
  isMusicMuted: false,
  snowFlurryBoost: 0,
  levelAnnouncement: null,
  
  hasDoubleJump: false,
  hasImmortality: false,
  isImmortalityActive: false,

  startGame: () => set({ 
    status: GameStatus.PLAYING, 
    score: 0, 
    lives: 3, 
    maxLives: 3,
    speed: RUN_SPEED_BASE,
    collectedLetters: [],
    level: 1,
    laneCount: 3,
    gemsCollected: 0,
    distance: 0,
    weather: 'sunny',
    roadStyle: 'gulmarg',
    snowFlurryBoost: 0,
    levelAnnouncement: 'LEVEL 1 • GULMARG SUNNY PASS',
    hasDoubleJump: false,
    hasImmortality: false,
    isImmortalityActive: false
  }),

  restartGame: () => set({ 
    status: GameStatus.PLAYING, 
    score: 0, 
    lives: 3, 
    maxLives: 3,
    speed: RUN_SPEED_BASE,
    collectedLetters: [],
    level: 1,
    laneCount: 3,
    gemsCollected: 0,
    distance: 0,
    weather: 'sunny',
    roadStyle: 'gulmarg',
    snowFlurryBoost: 0,
    levelAnnouncement: 'LEVEL 1 • GULMARG SUNNY PASS',
    hasDoubleJump: false,
    hasImmortality: false,
    isImmortalityActive: false
  }),

  takeDamage: () => {
    const { lives, isImmortalityActive } = get();
    if (isImmortalityActive) return;

    if (lives > 1) {
      set({ lives: lives - 1 });
    } else {
      set({ lives: 0, status: GameStatus.GAME_OVER, speed: 0 });
    }
  },

  addScore: (amount) => set((state) => ({ score: state.score + amount })),
  
  collectGem: (value) => set((state) => ({ 
    score: state.score + value, 
    gemsCollected: state.gemsCollected + 1,
    snowFlurryBoost: Math.min(1.5, state.snowFlurryBoost + 0.25),
  })),

  setDistance: (dist) => set({ distance: dist }),

  setGender: (gender) => set({ gender }),

  collectLetter: (index) => {
    const { collectedLetters, level, speed } = get();
    
    if (!collectedLetters.includes(index)) {
      const newLetters = [...collectedLetters, index];
      
      const speedIncrease = RUN_SPEED_BASE * 0.08;
      const nextSpeed = speed + speedIncrease;

      // Each KASHMIR letter intensifies the snowfall gradually!
      set({ 
        collectedLetters: newLetters,
        speed: nextSpeed,
        snowFlurryBoost: Math.min(1.8, 0.35 + newLetters.length * 0.22),
      });

      // Check if full word KASHMIR collected -> advance to next weather level
      if (newLetters.length === KASHMIR_TARGET.length) {
        if (level < MAX_LEVEL) {
            get().advanceLevel();
        } else {
            set({
                status: GameStatus.VICTORY,
                score: get().score + 5000
            });
        }
      }
    }
  },

  advanceLevel: () => {
      const { level, laneCount, speed } = get();
      const nextLevel = level + 1;
      const speedIncrease = RUN_SPEED_BASE * 0.32;
      const newSpeed = speed + speedIncrease;

      // Weather progresses naturally on each completed KASHMIR word:
      // Level 1: Sunny Gulmarg -> Level 2: Heavy Snowfall Sonmarg -> Level 3: Blizzard Mist Pahalgam
      const nextWeather: WeatherMode = nextLevel === 2 ? 'snowfall' : 'blizzard';
      const nextRoad: RoadStyle = nextLevel === 2 ? 'sonmarg' : 'pahalgam';
      const announcement =
        nextLevel === 2
          ? 'LEVEL 2 • SONMARG SNOWFALL'
          : 'LEVEL 3 • PAHALGAM BLIZZARD';

      set({
          level: nextLevel,
          laneCount: Math.min(laneCount + 2, 7),
          status: GameStatus.PLAYING,
          speed: newSpeed,
          weather: nextWeather,
          roadStyle: nextRoad,
          collectedLetters: [],
          snowFlurryBoost: nextLevel === 2 ? 0.55 : 1.0,
          levelAnnouncement: announcement,
      });
  },

  openShop: () => set({ status: GameStatus.SHOP }),
  
  closeShop: () => set({ status: GameStatus.PLAYING }),

  buyItem: (type, cost) => {
      const { score, maxLives, lives } = get();
      
      if (score >= cost) {
          set({ score: score - cost });
          
          switch (type) {
              case 'DOUBLE_JUMP':
                  set({ hasDoubleJump: true });
                  break;
              case 'MAX_LIFE':
                  set({ maxLives: maxLives + 1, lives: lives + 1 });
                  break;
              case 'HEAL':
                  set({ lives: Math.min(lives + 1, maxLives) });
                  break;
              case 'IMMORTAL':
                  set({ hasImmortality: true });
                  break;
          }
          return true;
      }
      return false;
  },

  activateImmortality: () => {
      const { hasImmortality, isImmortalityActive } = get();
      if (hasImmortality && !isImmortalityActive) {
          set({ isImmortalityActive: true });
          setTimeout(() => {
              set({ isImmortalityActive: false });
          }, 5000);
      }
  },

  setStatus: (status) => set({ status }),
  setRoadStyle: (roadStyle) => set({ roadStyle }),
  setWeather: (weather) => set({ weather }),
  toggleMusic: () => set((state) => ({ isMusicMuted: !state.isMusicMuted })),
  clearLevelAnnouncement: () => set({ levelAnnouncement: null }),
  cycleRoadStyle: () => {
    const current = get().roadStyle;
    const nextIndex = (ROAD_STYLE_ORDER.indexOf(current) + 1) % ROAD_STYLE_ORDER.length;
    set({ roadStyle: ROAD_STYLE_ORDER[nextIndex] });
  },
}));
