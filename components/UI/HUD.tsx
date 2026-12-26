/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Heart,
  Zap,
  Trophy,
  MapPin,
  Diamond,
  Mountain,
  ArrowUpCircle,
  Shield,
  Activity,
  PlusCircle,
  Play,
  Layers,
  User,
  CloudSnow,
  Sun,
  CloudFog,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStore } from '../../store';
import { GameStatus, KASHMIR_TARGET, KASHMIR_COLORS, ShopItem, RUN_SPEED_BASE, RoadStyle, Gender, WeatherMode } from '../../types';
import { audio } from '../System/Audio';

const ROAD_STYLE_OPTIONS: { id: RoadStyle; label: string; accent: string }[] = [
  { id: 'gulmarg', label: 'GULMARG', accent: '#f59e0b' },
  { id: 'sonmarg', label: 'SONMARG', accent: '#38bdf8' },
  { id: 'pahalgam', label: 'PAHALGAM', accent: '#34d399' },
];

const WEATHER_OPTIONS: { id: WeatherMode; label: string; icon: any }[] = [
  { id: 'snowfall', label: 'SNOW', icon: CloudSnow },
  { id: 'sunny', label: 'SUNNY', icon: Sun },
  { id: 'blizzard', label: 'MIST', icon: CloudFog },
];

const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'DOUBLE_JUMP',
    name: 'DOUBLE JUMP',
    description: 'Leap higher in mid-air to clear SUVs and snowdrifts.',
    cost: 1000,
    icon: ArrowUpCircle,
    oneTime: true,
  },
  {
    id: 'MAX_LIFE',
    name: 'MAX STAMINA',
    description: 'Adds a permanent extra heart slot and heals you.',
    cost: 1500,
    icon: Activity,
  },
  {
    id: 'HEAL',
    name: 'HOT KAHWA',
    description: 'Warms you up and restores 1 Heart instantly.',
    cost: 1000,
    icon: PlusCircle,
  },
  {
    id: 'IMMORTAL',
    name: 'WINTER SHIELD',
    description: 'Press Space/Tap to become invincible for 5 seconds.',
    cost: 3000,
    icon: Shield,
    oneTime: true,
  },
];

const ShopScreen: React.FC = () => {
  const { score, buyItem, closeShop, hasDoubleJump, hasImmortality } = useStore();
  const [items, setItems] = useState<ShopItem[]>([]);

  useEffect(() => {
    let pool = SHOP_ITEMS.filter((item) => {
      if (item.id === 'DOUBLE_JUMP' && hasDoubleJump) return false;
      if (item.id === 'IMMORTAL' && hasImmortality) return false;
      return true;
    });
    pool = pool.sort(() => 0.5 - Math.random());
    setItems(pool.slice(0, 3));
  }, [hasDoubleJump, hasImmortality]);

  return (
    <div className="absolute inset-0 bg-[#0d1f35]/90 z-[100] text-white pointer-events-auto overflow-y-auto">
      <div className="flex flex-col items-center justify-center min-h-full py-8 px-4">
        <h2 className="text-3xl md:text-4xl font-black text-amber-300 mb-2 font-cyber tracking-widest text-center">
          KASHMIR BAZAAR
        </h2>
        <div className="flex items-center text-sky-200 mb-6 md:mb-8">
          <span className="text-base md:text-lg mr-2">SCORE CREDITS:</span>
          <span className="text-xl md:text-2xl font-bold text-amber-300">{score.toLocaleString()}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl w-full mb-8">
          {items.map((item) => {
            const Icon = item.icon;
            const canAfford = score >= item.cost;
            return (
              <div
                key={item.id}
                className="bg-[#162b46] border border-white/15 p-4 md:p-6 rounded-xl flex flex-col items-center text-center hover:border-amber-400 transition-colors"
              >
                <div className="bg-[#0d1f35] p-3 md:p-4 rounded-full mb-3 md:mb-4">
                  <Icon className="w-6 h-6 md:w-8 md:h-8 text-amber-300" />
                </div>
                <h3 className="text-lg md:text-xl font-bold mb-2">{item.name}</h3>
                <p className="text-sky-100/80 text-xs md:text-sm mb-4 h-10 md:h-12 flex items-center justify-center">
                  {item.description}
                </p>
                <button
                  onClick={() => buyItem(item.id as any, item.cost)}
                  disabled={!canAfford}
                  className={`px-4 md:px-6 py-2 rounded font-bold w-full text-sm md:text-base cursor-pointer ${
                    canAfford
                      ? 'bg-gradient-to-r from-amber-500 to-rose-600 hover:brightness-110 text-white'
                      : 'bg-slate-700 cursor-not-allowed opacity-50'
                  }`}
                >
                  {item.cost} PTS
                </button>
              </div>
            );
          })}
        </div>

        <button
          onClick={closeShop}
          className="flex items-center px-8 md:px-10 py-3 md:py-4 bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-bold text-lg md:text-xl rounded-lg hover:scale-105 transition-all cursor-pointer"
        >
          CONTINUE RUN <Play className="ml-2 w-5 h-5" fill="white" />
        </button>
      </div>
    </div>
  );
};

export const HUD: React.FC = () => {
  const {
    score,
    lives,
    maxLives,
    collectedLetters,
    status,
    level,
    restartGame,
    startGame,
    gemsCollected,
    distance,
    isImmortalityActive,
    speed,
    roadStyle,
    setRoadStyle,
    cycleRoadStyle,
    gender,
    setGender,
    weather,
    setWeather,
    isMusicMuted,
    toggleMusic,
    levelAnnouncement,
    clearLevelAnnouncement,
  } = useStore();

  useEffect(() => {
    audio.setMusicMuted(isMusicMuted);
  }, [isMusicMuted]);

  useEffect(() => {
    if (!levelAnnouncement) return;
    const id = window.setTimeout(() => clearLevelAnnouncement(), 3200);
    return () => clearTimeout(id);
  }, [levelAnnouncement, clearLevelAnnouncement]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (status !== GameStatus.PLAYING) return;
      if (e.key === 'r' || e.key === 'R') {
        cycleRoadStyle();
      }
      if (e.key === 'm' || e.key === 'M') {
        toggleMusic();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [status, cycleRoadStyle, toggleMusic]);

  const containerClass =
    'absolute inset-0 pointer-events-none flex flex-col justify-between px-3 sm:px-4 md:px-6 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.45rem,env(safe-area-inset-bottom))] z-50';

  if (status === GameStatus.SHOP) {
    return <ShopScreen />;
  }

  // --- LIVE 3D KASHMIR MENU WITH GENDER & ROUTE SELECTION ---
  if (status === GameStatus.MENU) {
    const genderOptions: { id: Gender; label: string }[] = [
      { id: 'male', label: 'MALE' },
      { id: 'female', label: 'FEMALE' },
    ];

    return (
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between items-center px-3.5 sm:px-5 md:px-8 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] z-[100]">
        {/* Crisp Floating Top Title over Live Snowy Himalayan Sky */}
        <div className="flex flex-col items-center text-center mt-0.5 md:mt-3">
          <div className="text-[10px] md:text-xs font-mono tracking-[0.3em] md:tracking-[0.35em] text-[#17365d] font-bold uppercase mb-0.5 md:mb-1 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]">
            GULMARG &bull; SONMARG &bull; PAHALGAM
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black font-cyber tracking-widest text-[#0f2544] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]">
            KASHMIR
          </h1>
          <div className="text-[11px] md:text-sm font-bold tracking-[0.26em] text-[#be123c] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)] mt-0.5">
            SNOW RUNNER
          </div>
        </div>

        {/* Sleek Bottom Dock — keeps the 3D Human Runner & Snowy Road 100% visible */}
        <div className="pointer-events-auto w-full max-w-2xl bg-[#0e223d]/90 border border-white/25 rounded-2xl p-3 sm:p-4 md:p-5 text-white shadow-[0_16px_40px_rgba(9,25,48,0.45)]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 mb-2.5 sm:mb-3.5">
            {/* Gender Selection */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center text-[10px] font-mono tracking-widest text-sky-200/80 uppercase">
                <User className="w-3.5 h-3.5 mr-1.5 text-amber-300" /> RUNNER
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-[#09172b] p-1 rounded-lg border border-white/10">
                {genderOptions.map((opt) => {
                  const active = gender === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGender(opt.id)}
                      className={`py-2 px-2 rounded-md text-xs font-bold tracking-wider transition-colors cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white'
                          : 'text-sky-200/75 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Snowy Route Selection */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center text-[10px] font-mono tracking-widest text-sky-200/80 uppercase">
                <Layers className="w-3.5 h-3.5 mr-1.5 text-sky-300" /> SNOW ROAD
              </div>
              <div className="grid grid-cols-3 gap-1 bg-[#09172b] p-1 rounded-lg border border-white/10">
                {ROAD_STYLE_OPTIONS.map((opt) => {
                  const active = roadStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRoadStyle(opt.id)}
                      className={`py-2 px-1 rounded-md text-[10px] font-bold tracking-wide transition-colors cursor-pointer ${
                        active ? 'bg-white/15 text-white border border-white/30' : 'text-sky-200/70 hover:text-white border border-transparent'
                      }`}
                      style={active ? { color: opt.accent, borderColor: opt.accent } : undefined}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Weather Selection */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center text-[10px] font-mono tracking-widest text-sky-200/80 uppercase">
                <CloudSnow className="w-3.5 h-3.5 mr-1.5 text-sky-200" /> WEATHER
              </div>
              <div className="grid grid-cols-3 gap-1 bg-[#09172b] p-1 rounded-lg border border-white/10">
                {WEATHER_OPTIONS.map((opt) => {
                  const active = weather === opt.id;
                  const WIcon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setWeather(opt.id)}
                      className={`py-2 px-1 rounded-md text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        active ? 'bg-sky-500/30 text-white border border-sky-300/60' : 'text-sky-200/70 hover:text-white border border-transparent'
                      }`}
                    >
                      <WIcon className="w-3 h-3" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audio.init();
              startGame();
            }}
            className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 hover:brightness-110 text-white font-black text-lg font-cyber tracking-[0.18em] rounded-xl transition-transform active:scale-[0.98] flex items-center justify-center cursor-pointer shadow-[0_6px_22px_rgba(245,158,11,0.35)]"
          >
            START RUN <Play className="ml-2 w-5 h-5 fill-white" />
          </button>

          <p className="text-sky-200/75 text-[10px] md:text-[11px] font-mono mt-2.5 text-center tracking-wider">
            COLLECT ALL 7 KASHMIR GEMS FOR NEXT WEATHER &bull; R ROAD &bull; M MUSIC
          </p>
          <p className="text-amber-200/95 text-[11px] md:text-xs font-semibold mt-1.5 text-center tracking-wide">
            Game developed by &copy; Isshaq Akber Ganaie
          </p>
        </div>
      </div>
    );
  }

  if (status === GameStatus.GAME_OVER) {
    return (
      <div className="absolute inset-0 bg-[#0c1e35]/90 z-[100] text-white pointer-events-auto overflow-y-auto">
        <div className="flex flex-col items-center justify-center min-h-full py-8 px-4">
          <h1 className="text-4xl md:text-6xl font-black text-white mb-6 drop-shadow-[0_0_12px_rgba(225,29,72,0.75)] font-cyber text-center">
            RUN ENDED
          </h1>

          <div className="grid grid-cols-1 gap-3 md:gap-4 text-center mb-8 w-full max-w-md">
            <div className="bg-[#162b46] p-3 md:p-4 rounded-lg border border-white/15 flex items-center justify-between">
              <div className="flex items-center text-amber-300 text-sm md:text-base">
                <Trophy className="mr-2 w-4 h-4 md:w-5 md:h-5" /> LEVEL
              </div>
              <div className="text-xl md:text-2xl font-bold font-mono">{level} / 3</div>
            </div>
            <div className="bg-[#162b46] p-3 md:p-4 rounded-lg border border-white/15 flex items-center justify-between">
              <div className="flex items-center text-sky-300 text-sm md:text-base">
                <Diamond className="mr-2 w-4 h-4 md:w-5 md:h-5" /> GEMS COLLECTED
              </div>
              <div className="text-xl md:text-2xl font-bold font-mono">{gemsCollected}</div>
            </div>
            <div className="bg-[#162b46] p-3 md:p-4 rounded-lg border border-white/15 flex items-center justify-between">
              <div className="flex items-center text-emerald-300 text-sm md:text-base">
                <MapPin className="mr-2 w-4 h-4 md:w-5 md:h-5" /> DISTANCE
              </div>
              <div className="text-xl md:text-2xl font-bold font-mono">{Math.floor(distance)} M</div>
            </div>
            <div className="bg-[#1d3657] p-3 md:p-4 rounded-lg flex items-center justify-between mt-1">
              <div className="flex items-center text-white text-sm md:text-base font-bold">TOTAL SCORE</div>
              <div className="text-2xl md:text-3xl font-bold font-cyber text-amber-300">{score.toLocaleString()}</div>
            </div>
          </div>

          <button
            onClick={() => {
              audio.init();
              restartGame();
            }}
            className="px-8 md:px-10 py-3 md:py-4 bg-gradient-to-r from-amber-500 to-rose-600 text-white font-bold text-lg md:text-xl rounded-xl hover:scale-105 transition-all cursor-pointer"
          >
            RUN AGAIN
          </button>
          <p className="text-amber-200/90 text-xs font-semibold mt-6 tracking-wide text-center">
            Game developed by &copy; Isshaq Akber Ganaie
          </p>
        </div>
      </div>
    );
  }

  if (status === GameStatus.VICTORY) {
    return (
      <div className="absolute inset-0 bg-gradient-to-b from-[#17365d]/90 to-[#0b192c]/95 z-[100] text-white pointer-events-auto overflow-y-auto">
        <div className="flex flex-col items-center justify-center min-h-full py-8 px-4">
          <Mountain className="w-16 h-16 md:w-24 md:h-24 text-amber-300 mb-4" />
          <h1 className="text-3xl md:text-6xl font-black text-amber-300 mb-2 font-cyber text-center leading-tight">
            PARADISE REACHED
          </h1>
          <p className="text-sky-200 text-sm md:text-xl font-mono mb-8 tracking-widest text-center">
            YOU CONQUERED THE SNOWY ROADS OF KASHMIR
          </p>

          <div className="grid grid-cols-1 gap-4 text-center mb-8 w-full max-w-md">
            <div className="bg-[#0e223d] p-6 rounded-xl border border-amber-400/35">
              <div className="text-xs md:text-sm text-sky-200/75 mb-1 tracking-wider">FINAL SCORE</div>
              <div className="text-3xl md:text-4xl font-bold font-cyber text-amber-300">{score.toLocaleString()}</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#0e223d] p-4 rounded-lg border border-white/15">
                <div className="text-xs text-sky-200/75">GEMS</div>
                <div className="text-xl md:text-2xl font-bold text-sky-300">{gemsCollected}</div>
              </div>
              <div className="bg-[#0e223d] p-4 rounded-lg border border-white/15">
                <div className="text-xs text-sky-200/75">DISTANCE</div>
                <div className="text-xl md:text-2xl font-bold text-emerald-300">{Math.floor(distance)} M</div>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              audio.init();
              restartGame();
            }}
            className="px-8 md:px-12 py-4 bg-white text-[#0f2544] font-black text-lg md:text-xl rounded-xl hover:scale-105 transition-all tracking-widest cursor-pointer"
          >
            PLAY AGAIN
          </button>
          <p className="text-amber-200/90 text-xs font-semibold mt-6 tracking-wide text-center">
            Game developed by &copy; Isshaq Akber Ganaie
          </p>
        </div>
      </div>
    );
  }

  // --- ACTIVE GAMEPLAY HUD ---
  return (
    <div className={containerClass}>
      {/* Top Stack: zero overlap on mobile & desktop, KASHMIR stays in its sweet spot */}
      <div className="flex flex-col items-center w-full gap-1.5 sm:gap-2">
        {/* Row 1: Score (+ mobile speed) | Level Pill (desktop only) | Mute + Hearts */}
        <div className="flex justify-between items-center w-full gap-2">
          <div className="flex items-center gap-1.5 bg-[#0e223d]/90 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border border-white/25 shadow-md">
            <div className="text-xl sm:text-2xl md:text-4xl font-bold text-amber-300 font-cyber leading-none">
              {score.toLocaleString()}
            </div>
            <div className="flex sm:hidden items-center gap-0.5 text-[10px] font-mono font-bold text-sky-100 border-l border-white/20 pl-1.5 ml-0.5">
              <Zap className="w-3 h-3 text-amber-300" />
              {Math.round((speed / RUN_SPEED_BASE) * 100)}%
            </div>
          </div>

          <div className="hidden sm:flex items-center text-xs text-white font-bold tracking-wider font-mono bg-[#0e223d]/90 px-3.5 py-1.5 rounded-full border border-white/25 shadow-md whitespace-nowrap">
            LVL {level}/3 &bull; {weather.toUpperCase()} &bull; {collectedLetters.length}/7 GEMS
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-hud-control="true"
              onClick={() => {
                audio.init();
                toggleMusic();
              }}
              title={isMusicMuted ? 'Unmute Kashmiri Music (M)' : 'Mute Kashmiri Music (M)'}
              className="pointer-events-auto bg-[#0e223d]/90 p-1.5 sm:p-2 rounded-xl border border-white/25 text-sky-200 hover:text-amber-300 transition-colors cursor-pointer shadow-md"
            >
              {isMusicMuted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />}
            </button>

            <div className="flex items-center space-x-1 sm:space-x-1.5 md:space-x-2 bg-[#0e223d]/90 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-white/25 shadow-md">
              {[...Array(maxLives)].map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 sm:w-5 sm:h-5 md:w-7 md:h-7 ${
                    i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-600 fill-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: KASHMIR Collection Letters */}
        <div className="flex items-center justify-center space-x-1 sm:space-x-1.5 md:space-x-2">
          {KASHMIR_TARGET.map((char, idx) => {
            const isCollected = collectedLetters.includes(idx);
            const color = KASHMIR_COLORS[idx];

            return (
              <div
                key={idx}
                style={{
                  borderColor: isCollected ? '#ffffff' : 'rgba(255, 255, 255, 0.35)',
                  color: isCollected ? '#ffffff' : 'rgba(226, 238, 252, 0.72)',
                  backgroundColor: isCollected ? color : 'rgba(14, 34, 61, 0.88)',
                  boxShadow: isCollected ? `0 2px 12px ${color}` : 'none',
                }}
                className="w-7 h-8 sm:w-8 sm:h-9 md:w-9 md:h-11 flex items-center justify-center border-2 font-black text-sm sm:text-base md:text-lg font-cyber rounded-lg transition-colors duration-200"
              >
                {char}
              </div>
            );
          })}
        </div>

        {/* Row 3: Compact mobile Level/Weather/Gems status pill tucked cleanly under KASHMIR */}
        <div className="flex sm:hidden items-center text-[10px] text-white font-bold tracking-wider font-mono bg-[#0e223d]/90 px-2.5 py-0.5 rounded-full border border-white/20 shadow-md whitespace-nowrap">
          LVL {level}/3 &bull; {weather.toUpperCase()} &bull; {collectedLetters.length}/7 GEMS
        </div>

        {/* Weather Level Transition Banner */}
        {levelAnnouncement && (
          <div className="bg-[#0e223d]/95 border border-amber-300/60 text-amber-200 px-4 py-1.5 rounded-xl font-cyber font-bold text-[11px] sm:text-xs md:text-sm tracking-widest shadow-lg whitespace-nowrap">
            {levelAnnouncement}
          </div>
        )}

        {/* Active Shield Indicator */}
        {isImmortalityActive && (
          <div className="bg-amber-500 text-white px-3.5 py-1 rounded-full font-bold text-xs sm:text-sm md:text-base flex items-center shadow-lg">
            <Shield className="mr-1.5 w-4 h-4 fill-white" /> WINTER SHIELD
          </div>
        )}
      </div>

      {/* Bottom Overlay: slim single row on mobile so runner stays 100% uncovered */}
      <div className="w-full flex flex-col gap-1">
        <div className="w-full flex flex-nowrap sm:flex-wrap justify-center sm:justify-between items-center gap-1.5 sm:gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 flex-nowrap" data-hud-control="true">
            <div className="flex items-center bg-[#0e223d]/90 border border-white/20 rounded-lg p-0.5 sm:p-1 gap-0.5 sm:gap-1 shadow-md">
              <span className="hidden md:flex items-center text-[10px] font-mono text-sky-200/80 px-1.5 tracking-wider">
                <Layers className="w-3.5 h-3.5 mr-1 text-amber-300" /> ROAD
              </span>
              {ROAD_STYLE_OPTIONS.map((opt) => {
                const active = roadStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-hud-control="true"
                    onClick={() => setRoadStyle(opt.id)}
                    title={`Switch road to ${opt.label} (R)`}
                    className={`px-1.5 sm:px-2 py-0.5 sm:py-1 text-[9px] sm:text-[10px] md:text-xs font-mono font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white/15 text-white border border-white/30'
                        : 'text-sky-200/75 hover:text-white border border-transparent'
                    }`}
                    style={active ? { color: opt.accent, borderColor: opt.accent } : undefined}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center bg-[#0e223d]/90 border border-white/20 rounded-lg p-0.5 sm:p-1 gap-0.5 sm:gap-1 shadow-md">
              {WEATHER_OPTIONS.map((opt) => {
                const active = weather === opt.id;
                const WIcon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-hud-control="true"
                    onClick={() => setWeather(opt.id)}
                    title={`Switch weather to ${opt.label}`}
                    className={`px-1.5 sm:px-2 py-0.5 sm:py-1 text-[9px] sm:text-[10px] md:text-xs font-mono font-bold rounded flex items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500/30 text-white border border-sky-300/60'
                        : 'text-sky-200/75 hover:text-white border border-transparent'
                    }`}
                  >
                    <WIcon className="w-3 h-3" />
                    <span className="hidden md:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden sm:flex items-center space-x-2 text-white bg-[#0e223d]/90 px-3 py-1.5 rounded-lg border border-white/20 shadow-md">
            <Zap className="w-4 h-4 md:w-5 md:h-5 text-amber-300" />
            <span className="font-mono text-sm md:text-base font-bold">
              {Math.round((speed / RUN_SPEED_BASE) * 100)}%
            </span>
          </div>
        </div>

        <div className="w-full text-center text-[10px] md:text-[11px] font-semibold tracking-wide text-[#0f2544] drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] leading-tight">
          Game developed by &copy; Isshaq Akber Ganaie
        </div>
      </div>
    </div>
  );
};
