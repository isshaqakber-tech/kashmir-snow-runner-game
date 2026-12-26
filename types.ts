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
  SHOP_PORTAL = 'SHOP_PORTAL',
  ALIEN = 'ALIEN',
  MISSILE = 'MISSILE'
}

export type CarVariant = 'suv' | 'sedan' | 'hatchback';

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

