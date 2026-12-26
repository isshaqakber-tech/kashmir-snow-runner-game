/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */


import { create } from 'zustand';
import {
  GameStatus,
  RUN_SPEED_BASE,
  RoadStyle,
  Gender,
  WeatherMode,
  KASHMIR_TARGET,
  PowerUpType,
  POWERUP_DURATIONS,
  OutfitId,
  HeadwearStyle,
  ScarfColorId,
  TimeOfDay,
} from './types';

const STYLE_STORAGE_KEY = 'kashmir_runner_style_v1';
const AUDIO_STORAGE_KEY = 'kashmir_runner_audio_v1';

interface SavedStyle {
  gender?: Gender;
  outfit?: OutfitId;
  headwear?: HeadwearStyle;
  scarfColor?: ScarfColorId;
  timeOfDay?: TimeOfDay;
}

interface SavedAudio {
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  isMusicMuted?: boolean;
  isSfxMuted?: boolean;
}

const loadSavedStyle = (): SavedStyle => {
  try {
    const raw = window.localStorage.getItem(STYLE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedStyle;
  } catch {
    return {};
  }
};

const saveStyle = (style: SavedStyle) => {
  try {
    window.localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(style));
  } catch {
    // Ignore storage quota / private mode failures
  }
};

const loadSavedAudio = (): SavedAudio => {
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedAudio;
  } catch {
    return {};
  }
};

const saveAudio = (prefs: SavedAudio) => {
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / private mode failures
  }
};

const initialStyle = typeof window !== 'undefined' ? loadSavedStyle() : {};
const initialAudio = typeof window !== 'undefined' ? loadSavedAudio() : {};

export const SPEED_BOOST_MULTIPLIER = 1.42;

export const getEffectiveSpeed = (state: { speed: number; speedBoostUntil: number }) =>
  state.speed > 0 ? state.speed * (Date.now() < state.speedBoostUntil ? SPEED_BOOST_MULTIPLIER : 1.0) : 0;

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
  outfit: OutfitId;
  headwear: HeadwearStyle;
  scarfColor: ScarfColorId;
  isCustomizing: boolean;
  previewRotationOffset: number;
  weather: WeatherMode;
  timeOfDay: TimeOfDay;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  isAudioPanelOpen: boolean;
  snowFlurryBoost: number;
  levelAnnouncement: string | null;
  
  // Inventory / Abilities
  hasDoubleJump: boolean;
  hasImmortality: boolean;
  isImmortalityActive: boolean;

  // Timed track power-ups (Unix ms expiry timestamps; 0 when inactive)
  speedBoostUntil: number;
  shieldUntil: number;
  doubleGemsUntil: number;
  powerUpAnnouncement: string | null;

  // Actions
  startGame: () => void;
  restartGame: () => void;
  takeDamage: () => void;
  addScore: (amount: number) => void;
  collectGem: (value: number) => void;
  collectLetter: (index: number) => void;
  collectPowerUp: (type: PowerUpType) => void;
  syncPowerUpExpiry: () => void;
  clearPowerUpAnnouncement: () => void;
  setStatus: (status: GameStatus) => void;
  setDistance: (dist: number) => void;
  setGender: (gender: Gender) => void;
  setOutfit: (outfit: OutfitId) => void;
  setHeadwear: (headwear: HeadwearStyle) => void;
  setScarfColor: (color: ScarfColorId) => void;
  setIsCustomizing: (open: boolean) => void;
  rotatePreview: (deltaRad: number) => void;
  
  // Shop / Abilities
  buyItem: (type: 'DOUBLE_JUMP' | 'MAX_LIFE' | 'HEAL' | 'IMMORTAL', cost: number) => boolean;
  advanceLevel: () => void;
  openShop: () => void;
  closeShop: () => void;
  activateImmortality: () => void;
  setRoadStyle: (style: RoadStyle) => void;
  cycleRoadStyle: () => void;
  setWeather: (weather: WeatherMode) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  toggleTimeOfDay: () => void;
  toggleMusic: () => void;
  toggleSfxMute: () => void;
  setMasterVolume: (vol: number) => void;
  setMusicVolume: (vol: number) => void;
  setSfxVolume: (vol: number) => void;
  setAudioPanelOpen: (open: boolean) => void;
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
  gender: initialStyle.gender || 'male',
  outfit: initialStyle.outfit || 'tactical_boy',
  headwear: initialStyle.headwear || 'auto',
  scarfColor: initialStyle.scarfColor || 'default',
  isCustomizing: false,
  previewRotationOffset: 0,
  weather: 'sunny',
  timeOfDay: initialStyle.timeOfDay || 'day',
  isMusicMuted: initialAudio.isMusicMuted ?? false,
  isSfxMuted: initialAudio.isSfxMuted ?? false,
  masterVolume: initialAudio.masterVolume ?? 0.85,
  musicVolume: initialAudio.musicVolume ?? 0.72,
  sfxVolume: initialAudio.sfxVolume ?? 0.85,
  isAudioPanelOpen: false,
  snowFlurryBoost: 0,
  levelAnnouncement: null,
  
  hasDoubleJump: false,
  hasImmortality: false,
  isImmortalityActive: false,
  speedBoostUntil: 0,
  shieldUntil: 0,
  doubleGemsUntil: 0,
  powerUpAnnouncement: null,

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
    isImmortalityActive: false,
    isCustomizing: false,
    speedBoostUntil: 0,
    shieldUntil: 0,
    doubleGemsUntil: 0,
    powerUpAnnouncement: null,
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
    isImmortalityActive: false,
    isCustomizing: false,
    speedBoostUntil: 0,
    shieldUntil: 0,
    doubleGemsUntil: 0,
    powerUpAnnouncement: null,
  }),

  takeDamage: () => {
    const { lives, isImmortalityActive, shieldUntil } = get();
    if (isImmortalityActive || Date.now() < shieldUntil) return;

    if (lives > 1) {
      set({ lives: lives - 1 });
    } else {
      set({
        lives: 0,
        status: GameStatus.GAME_OVER,
        speed: 0,
        isImmortalityActive: false,
        speedBoostUntil: 0,
        shieldUntil: 0,
        doubleGemsUntil: 0,
        powerUpAnnouncement: null,
      });
    }
  },

  addScore: (amount) => set((state) => ({ score: state.score + amount })),
  
  collectGem: (value) => set((state) => {
    const mult = Date.now() < state.doubleGemsUntil ? 2 : 1;
    return {
      score: state.score + value * mult,
      gemsCollected: state.gemsCollected + 1,
      snowFlurryBoost: Math.min(1.5, state.snowFlurryBoost + 0.25),
    };
  }),

  collectPowerUp: (type) => {
    const now = Date.now();
    const duration = POWERUP_DURATIONS[type];
    if (type === 'SPEED') {
      set({
        speedBoostUntil: now + duration,
        powerUpAnnouncement: 'SPEED BOOST!',
      });
    } else if (type === 'SHIELD') {
      set({
        shieldUntil: now + duration,
        isImmortalityActive: true,
        powerUpAnnouncement: 'WINTER SHIELD!',
      });
    } else {
      set({
        doubleGemsUntil: now + duration,
        powerUpAnnouncement: '2X GEM MULTIPLIER!',
      });
    }
  },

  syncPowerUpExpiry: () => {
    const now = Date.now();
    const { isImmortalityActive, shieldUntil } = get();
    const shouldBeShielded = now < shieldUntil;
    if (isImmortalityActive !== shouldBeShielded) {
      set({ isImmortalityActive: shouldBeShielded });
    }
  },

  clearPowerUpAnnouncement: () => set({ powerUpAnnouncement: null }),

  setDistance: (dist) => set({ distance: dist }),

  setGender: (gender) => {
    const s = get();
    saveStyle({ gender, outfit: s.outfit, headwear: s.headwear, scarfColor: s.scarfColor, timeOfDay: s.timeOfDay });
    set({ gender });
  },
  setOutfit: (outfit) => {
    const s = get();
    saveStyle({ gender: s.gender, outfit, headwear: s.headwear, scarfColor: s.scarfColor, timeOfDay: s.timeOfDay });
    set({ outfit });
  },
  setHeadwear: (headwear) => {
    const s = get();
    saveStyle({ gender: s.gender, outfit: s.outfit, headwear, scarfColor: s.scarfColor, timeOfDay: s.timeOfDay });
    set({ headwear });
  },
  setScarfColor: (scarfColor) => {
    const s = get();
    saveStyle({ gender: s.gender, outfit: s.outfit, headwear: s.headwear, scarfColor, timeOfDay: s.timeOfDay });
    set({ scarfColor });
  },
  setIsCustomizing: (isCustomizing) =>
    set({ isCustomizing, previewRotationOffset: isCustomizing ? 0 : 0 }),
  rotatePreview: (deltaRad) =>
    set((state) => ({ previewRotationOffset: state.previewRotationOffset + deltaRad })),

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
                score: get().score + 5000,
                isImmortalityActive: false,
                speedBoostUntil: 0,
                shieldUntil: 0,
                doubleGemsUntil: 0,
                powerUpAnnouncement: null,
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
      const { hasImmortality, isImmortalityActive, shieldUntil } = get();
      const now = Date.now();
      if (hasImmortality && !isImmortalityActive && now >= shieldUntil) {
          set({
            isImmortalityActive: true,
            shieldUntil: now + 5000,
            powerUpAnnouncement: 'WINTER SHIELD!',
          });
      }
  },

  setStatus: (status) => set({ status }),
  setRoadStyle: (roadStyle) => set({ roadStyle }),
  setWeather: (weather) => set({ weather }),
  setTimeOfDay: (timeOfDay) => {
    const s = get();
    saveStyle({ gender: s.gender, outfit: s.outfit, headwear: s.headwear, scarfColor: s.scarfColor, timeOfDay });
    set({ timeOfDay });
  },
  toggleTimeOfDay: () => {
    const s = get();
    const next: TimeOfDay = s.timeOfDay === 'night' ? 'day' : 'night';
    saveStyle({ gender: s.gender, outfit: s.outfit, headwear: s.headwear, scarfColor: s.scarfColor, timeOfDay: next });
    set({ timeOfDay: next });
  },
  toggleMusic: () =>
    set((state) => {
      const isMusicMuted = !state.isMusicMuted;
      saveAudio({
        masterVolume: state.masterVolume,
        musicVolume: state.musicVolume,
        sfxVolume: state.sfxVolume,
        isMusicMuted,
        isSfxMuted: state.isSfxMuted,
      });
      return { isMusicMuted };
    }),
  toggleSfxMute: () =>
    set((state) => {
      const isSfxMuted = !state.isSfxMuted;
      saveAudio({
        masterVolume: state.masterVolume,
        musicVolume: state.musicVolume,
        sfxVolume: state.sfxVolume,
        isMusicMuted: state.isMusicMuted,
        isSfxMuted,
      });
      return { isSfxMuted };
    }),
  setMasterVolume: (vol) => {
    const masterVolume = Math.max(0, Math.min(1, vol));
    const s = get();
    saveAudio({
      masterVolume,
      musicVolume: s.musicVolume,
      sfxVolume: s.sfxVolume,
      isMusicMuted: s.isMusicMuted,
      isSfxMuted: s.isSfxMuted,
    });
    set({ masterVolume });
  },
  setMusicVolume: (vol) => {
    const musicVolume = Math.max(0, Math.min(1, vol));
    const s = get();
    saveAudio({
      masterVolume: s.masterVolume,
      musicVolume,
      sfxVolume: s.sfxVolume,
      isMusicMuted: musicVolume === 0 ? true : false,
      isSfxMuted: s.isSfxMuted,
    });
    set({ musicVolume, isMusicMuted: musicVolume === 0 });
  },
  setSfxVolume: (vol) => {
    const sfxVolume = Math.max(0, Math.min(1, vol));
    const s = get();
    saveAudio({
      masterVolume: s.masterVolume,
      musicVolume: s.musicVolume,
      sfxVolume,
      isMusicMuted: s.isMusicMuted,
      isSfxMuted: sfxVolume === 0 ? true : false,
    });
    set({ sfxVolume, isSfxMuted: sfxVolume === 0 });
  },
  setAudioPanelOpen: (isAudioPanelOpen) => set({ isAudioPanelOpen }),
  clearLevelAnnouncement: () => set({ levelAnnouncement: null }),
  cycleRoadStyle: () => {
    const current = get().roadStyle;
    const nextIndex = (ROAD_STYLE_ORDER.indexOf(current) + 1) % ROAD_STYLE_ORDER.length;
    set({ roadStyle: ROAD_STYLE_ORDER[nextIndex] });
  },
}));
