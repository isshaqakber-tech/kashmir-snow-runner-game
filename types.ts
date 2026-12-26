/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */


export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  SHOP = 'SHOP',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum ObjectType {
  OBSTACLE = 'OBSTACLE',
  GEM = 'GEM',
  LETTER = 'LETTER',
  POWERUP = 'POWERUP',
  SHOP_PORTAL = 'SHOP_PORTAL',
  ALIEN = 'ALIEN',
  MISSILE = 'MISSILE'
}

export type CarVariant = 'suv' | 'sedan' | 'hatchback';
export type PowerUpType = 'SPEED' | 'SHIELD' | 'DOUBLE_GEMS';

export const POWERUP_DURATIONS: Record<PowerUpType, number> = {
  SPEED: 6000,
  SHIELD: 7000,
  DOUBLE_GEMS: 10000,
};

export const POWERUP_COLORS: Record<PowerUpType, string> = {
  SPEED: '#06b6d4',
  SHIELD: '#38bdf8',
  DOUBLE_GEMS: '#f59e0b',
};

export interface GameObject {
  id: string;
  type: ObjectType;
  position: [number, number, number]; // x, y, z
  active: boolean;
  value?: string; // For letters (K, A, S, H, M, I, R)
  color?: string;
  targetIndex?: number; // Index in the KASHMIR target word
  points?: number; // Score value for gems
  hasFired?: boolean; // For fast oncoming vehicles
  carVariant?: CarVariant;
  carColor?: string;
  isSnowBoulder?: boolean;
  speedOffset?: number; // Optional moving speed for lane traffic
  powerUpType?: PowerUpType;
}

export const LANE_WIDTH = 2.2;
export const JUMP_HEIGHT = 2.5;
export const JUMP_DURATION = 0.6; // seconds
export const RUN_SPEED_BASE = 21.0;
export const SPAWN_DISTANCE = 125;
export const REMOVE_DISTANCE = 22; // Behind player

export const KASHMIR_TARGET = ['K', 'A', 'S', 'H', 'M', 'I', 'R'];

// Alpine & Kashmiri jewel tones with strong readability on bright snow
export const KASHMIR_COLORS = [
  '#e11d48', // K - Chinar Crimson
  '#f59e0b', // A - Saffron Gold
  '#0284c7', // S - Glacier Blue
  '#059669', // H - Deodar Emerald
  '#7c3aed', // M - Kashmir Crocus Violet
  '#ea580c', // I - Autumn Amber
  '#be123c', // R - Shalimar Rose
];

export interface ShopItem {
    id: string;
    name: string;
    description: string;
    cost: number;
    icon: any; // Lucide icon component
    oneTime?: boolean; // If true, remove from pool after buying
}

export type RoadStyle = 'gulmarg' | 'sonmarg' | 'pahalgam';
export type Gender = 'male' | 'female';
export type WeatherMode = 'snowfall' | 'sunny' | 'blizzard';
export type TimeOfDay = 'day' | 'night';

export type OutfitId =
  | 'tactical_boy'
  | 'kashmiri_pheran'
  | 'emerald_pheran'
  | 'shawl_overcoat'
  | 'gulmarg_parka'
  | 'alpine_red'
  | 'glacier_ski';

export type GarmentSilhouette = 'tactical' | 'pheran' | 'overcoat' | 'parka';
export type HeadwearStyle = 'auto' | 'hair' | 'karakul' | 'beanie' | 'shawl';
export type ScarfColorId = 'default' | 'ivory' | 'crimson' | 'saffron' | 'indigo' | 'emerald';

export interface OutfitConfig {
  id: OutfitId;
  label: string;
  tag: 'TACTICAL' | 'TRADITIONAL' | 'ALPINE' | 'WINTER';
  silhouette: GarmentSilhouette;
  coatHex: string;
  trimHex: string;
  scarfHex: string;
  scarfStripeHex: string;
  beanieHex: string;
  pantsHex: string;
  bootHex: string;
  gloveHex: string;
  shawlHex?: string;
  defaultHeadwearMale: 'hair' | 'karakul' | 'beanie' | 'shawl';
  defaultHeadwearFemale: 'hair' | 'karakul' | 'beanie' | 'shawl';
}

export const OUTFIT_OPTIONS: OutfitConfig[] = [
  {
    id: 'tactical_boy',
    label: 'Ranger Tactical',
    tag: 'TACTICAL',
    silhouette: 'tactical',
    coatHex: '#2c343d',
    trimHex: '#d97706',
    scarfHex: '#3f473e',
    scarfStripeHex: '#d97706',
    beanieHex: '#1f252c',
    pantsHex: '#3a3f38',
    bootHex: '#24201c',
    gloveHex: '#1a1d21',
    defaultHeadwearMale: 'hair',
    defaultHeadwearFemale: 'hair',
  },
  {
    id: 'kashmiri_pheran',
    label: 'Royal Pheran',
    tag: 'TRADITIONAL',
    silhouette: 'pheran',
    coatHex: '#6b1e36',
    trimHex: '#d4af57',
    scarfHex: '#e6dcc8',
    scarfStripeHex: '#a37e49',
    beanieHex: '#2b1c20',
    pantsHex: '#1f232c',
    bootHex: '#4b2d1d',
    gloveHex: '#3b1c26',
    shawlHex: '#e6dcc8',
    defaultHeadwearMale: 'karakul',
    defaultHeadwearFemale: 'shawl',
  },
  {
    id: 'emerald_pheran',
    label: 'Emerald Pheran',
    tag: 'TRADITIONAL',
    silhouette: 'pheran',
    coatHex: '#1c4d3a',
    trimHex: '#e0b85c',
    scarfHex: '#8b2635',
    scarfStripeHex: '#d4af57',
    beanieHex: '#1f2822',
    pantsHex: '#1c2420',
    bootHex: '#4d3020',
    gloveHex: '#28362f',
    shawlHex: '#8b2635',
    defaultHeadwearMale: 'karakul',
    defaultHeadwearFemale: 'shawl',
  },
  {
    id: 'shawl_overcoat',
    label: 'Pashmina Coat',
    tag: 'TRADITIONAL',
    silhouette: 'overcoat',
    coatHex: '#6e5038',
    trimHex: '#c9a66b',
    scarfHex: '#c9a66b',
    scarfStripeHex: '#7d2633',
    beanieHex: '#2c2623',
    pantsHex: '#242120',
    bootHex: '#3a2416',
    gloveHex: '#3b2b20',
    shawlHex: '#d8c5a3',
    defaultHeadwearMale: 'karakul',
    defaultHeadwearFemale: 'shawl',
  },
  {
    id: 'gulmarg_parka',
    label: 'Gulmarg Parka',
    tag: 'ALPINE',
    silhouette: 'parka',
    coatHex: '#243447',
    trimHex: '#8a99ab',
    scarfHex: '#6e342d',
    scarfStripeHex: '#414852',
    beanieHex: '#262b33',
    pantsHex: '#24292e',
    bootHex: '#3d281b',
    gloveHex: '#1b1f26',
    defaultHeadwearMale: 'beanie',
    defaultHeadwearFemale: 'beanie',
  },
  {
    id: 'alpine_red',
    label: 'Rescue Parka',
    tag: 'ALPINE',
    silhouette: 'parka',
    coatHex: '#8c242b',
    trimHex: '#cbd5e1',
    scarfHex: '#475569',
    scarfStripeHex: '#94a3b8',
    beanieHex: '#1e293b',
    pantsHex: '#1f242c',
    bootHex: '#3b2618',
    gloveHex: '#1e2228',
    defaultHeadwearMale: 'beanie',
    defaultHeadwearFemale: 'beanie',
  },
  {
    id: 'glacier_ski',
    label: 'Glacier Jacket',
    tag: 'WINTER',
    silhouette: 'parka',
    coatHex: '#1f5666',
    trimHex: '#bae6fd',
    scarfHex: '#d4dce4',
    scarfStripeHex: '#476b78',
    beanieHex: '#1b2d36',
    pantsHex: '#1e2930',
    bootHex: '#2d2926',
    gloveHex: '#18242b',
    defaultHeadwearMale: 'beanie',
    defaultHeadwearFemale: 'beanie',
  },
];

export const SCARF_COLOR_OPTIONS: { id: ScarfColorId; label: string; hex: string | null; stripe: string | null }[] = [
  { id: 'default', label: 'Match', hex: null, stripe: null },
  { id: 'ivory', label: 'Ivory', hex: '#e6dcc8', stripe: '#a37e49' },
  { id: 'crimson', label: 'Crimson', hex: '#8b2635', stripe: '#d4af57' },
  { id: 'saffron', label: 'Saffron', hex: '#c88719', stripe: '#5c2c16' },
  { id: 'indigo', label: 'Indigo', hex: '#283f6b', stripe: '#cbd5e1' },
  { id: 'emerald', label: 'Emerald', hex: '#1e5c45', stripe: '#d4af57' },
];
