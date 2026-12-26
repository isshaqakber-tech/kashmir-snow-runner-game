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
  Shirt,
  RotateCcw,
  RotateCw,
  Check,
  X,
  SlidersHorizontal,
  Moon,
} from 'lucide-react';
import { useStore, SPEED_BOOST_MULTIPLIER } from '../../store';
import {
  GameStatus,
  KASHMIR_TARGET,
  KASHMIR_COLORS,
  ShopItem,
  RUN_SPEED_BASE,
  RoadStyle,
  Gender,
  WeatherMode,
  POWERUP_DURATIONS,
  OUTFIT_OPTIONS,
  SCARF_COLOR_OPTIONS,
  HeadwearStyle,
} from '../../types';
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
    outfit,
    setOutfit,
    headwear,
    setHeadwear,
    scarfColor,
    setScarfColor,
    isCustomizing,
    setIsCustomizing,
    rotatePreview,
    weather,
    setWeather,
    timeOfDay,
    toggleTimeOfDay,
    isMusicMuted,
    toggleMusic,
    isSfxMuted,
    masterVolume,
    musicVolume,
    sfxVolume,
    setAudioPanelOpen,
    levelAnnouncement,
    clearLevelAnnouncement,
    speedBoostUntil,
    shieldUntil,
    doubleGemsUntil,
    powerUpAnnouncement,
    clearPowerUpAnnouncement,
  } = useStore();

  const [nowTs, setNowTs] = useState(() => Date.now());
  const hasAnyPowerUp = nowTs < speedBoostUntil || nowTs < shieldUntil || nowTs < doubleGemsUntil;

  useEffect(() => {
    if (speedBoostUntil === 0 && shieldUntil === 0 && doubleGemsUntil === 0) return;
    setNowTs(Date.now());
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowTs(current);
      if (current >= speedBoostUntil && current >= shieldUntil && current >= doubleGemsUntil) {
        window.clearInterval(id);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [speedBoostUntil, shieldUntil, doubleGemsUntil]);

  useEffect(() => {
    audio.setVolumes({
      masterVolume,
      musicVolume,
      sfxVolume,
      isMusicMuted,
      isSfxMuted,
    });
  }, [masterVolume, musicVolume, sfxVolume, isMusicMuted, isSfxMuted]);

  useEffect(() => {
    if (!levelAnnouncement) return;
    const id = window.setTimeout(() => clearLevelAnnouncement(), 3200);
    return () => clearTimeout(id);
  }, [levelAnnouncement, clearLevelAnnouncement]);

  useEffect(() => {
    if (!powerUpAnnouncement) return;
    const id = window.setTimeout(() => clearPowerUpAnnouncement(), 1800);
    return () => clearTimeout(id);
  }, [powerUpAnnouncement, clearPowerUpAnnouncement]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (status !== GameStatus.PLAYING) return;
      if (e.key === 'r' || e.key === 'R') {
        cycleRoadStyle();
      }
      if (e.key === 'm' || e.key === 'M') {
        toggleMusic();
      }
      if (e.key === 'n' || e.key === 'N') {
        toggleTimeOfDay();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [status, cycleRoadStyle, toggleMusic, toggleTimeOfDay]);

  const containerClass =
    'absolute inset-0 pointer-events-none flex flex-col justify-between px-3 sm:px-4 md:px-6 pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.45rem,env(safe-area-inset-bottom))] z-50';

  if (status === GameStatus.SHOP) {
    return <ShopScreen />;
  }

  // --- LIVE 3D KASHMIR MENU WITH WARDROBE CUSTOMIZATION, GENDER & ROUTE SELECTION ---
  if (status === GameStatus.MENU) {
    const genderOptions: { id: Gender; label: string }[] = [
      { id: 'male', label: 'MALE' },
      { id: 'female', label: 'FEMALE' },
    ];
    const headwearOptions: { id: HeadwearStyle; label: string }[] = [
      { id: 'auto', label: 'AUTO' },
      { id: 'hair', label: 'HAIR' },
      { id: 'karakul', label: 'KARAKUL' },
      { id: 'beanie', label: 'BEANIE' },
      { id: 'shawl', label: 'SHAWL' },
    ];
    const currentOutfit = OUTFIT_OPTIONS.find((o) => o.id === outfit) || OUTFIT_OPTIONS[0];

    if (isCustomizing) {
      return (
        <div className="absolute inset-0 pointer-events-none flex flex-col justify-between md:flex-row md:items-center md:justify-end px-3 sm:px-5 md:px-8 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.65rem,env(safe-area-inset-bottom))] z-[100]">
          {/* Compact Top Bar on Mobile / Left Floating Controls */}
          <div className="flex justify-between items-start w-full md:absolute md:top-6 md:left-6 md:right-auto md:w-auto gap-2">
            <div className="bg-[#0e223d]/90 border border-white/25 rounded-xl px-3 py-1.5 text-white shadow-md">
              <div className="text-[10px] font-mono tracking-[0.22em] text-amber-300 uppercase">
                LIVE PREVIEW
              </div>
              <div className="text-sm sm:text-base font-cyber font-bold leading-tight">
                {currentOutfit.label}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => rotatePreview(-Math.PI / 3)}
                title="Rotate Left"
                className="bg-[#0e223d]/90 hover:bg-[#17365d] border border-white/25 text-sky-100 p-2 rounded-xl cursor-pointer shadow-md"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => rotatePreview(Math.PI / 3)}
                title="Rotate Right"
                className="bg-[#0e223d]/90 hover:bg-[#17365d] border border-white/25 text-sky-100 p-2 rounded-xl cursor-pointer shadow-md"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Sleek Wardrobe Panel (bottom drawer on mobile, side card on desktop) */}
          <div className="pointer-events-auto w-full md:w-[370px] max-h-[54dvh] md:max-h-[86dvh] overflow-y-auto bg-[#0e223d]/95 border border-white/25 rounded-2xl p-3.5 sm:p-4 text-white shadow-[0_16px_42px_rgba(9,25,48,0.55)]">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <Shirt className="w-4 h-4 text-amber-300" />
                <h2 className="text-sm sm:text-base font-cyber font-bold tracking-widest text-white">
                  KASHMIR WARDROBE
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomizing(false)}
                className="text-sky-200/80 hover:text-white p-1 rounded-lg cursor-pointer"
                title="Close Wardrobe"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Male / Female */}
            <div className="grid grid-cols-2 gap-1.5 bg-[#09172b] p-1 rounded-lg border border-white/10 mb-3">
              {genderOptions.map((opt) => {
                const active = gender === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGender(opt.id)}
                    className={`py-1.5 rounded-md text-[11px] font-bold tracking-wider transition-colors cursor-pointer ${
                      active ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white' : 'text-sky-200/75 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Outfits Grid (Traditional Kashmiri & Winter Alpine) */}
            <div className="text-[10px] font-mono tracking-widest text-sky-200/80 uppercase mb-1.5">
              WINTER &amp; TRADITIONAL OUTFITS
            </div>
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              {OUTFIT_OPTIONS.map((item) => {
                const active = outfit === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOutfit(item.id)}
                    className={`text-left p-2 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1a3558] border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                        : 'bg-[#09172b] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/40 inline-block"
                          style={{ backgroundColor: item.coatHex }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30 inline-block"
                          style={{ backgroundColor: item.trimHex }}
                        />
                      </div>
                      {active && <Check className="w-3.5 h-3.5 text-amber-300" />}
                    </div>
                    <div className="text-[11px] font-bold text-white leading-tight">{item.label}</div>
                    <div
                      className={`text-[9px] font-mono tracking-wider mt-0.5 ${
                        item.tag === 'TACTICAL'
                          ? 'text-cyan-300'
                          : item.tag === 'TRADITIONAL'
                          ? 'text-amber-300'
                          : 'text-sky-300/80'
                      }`}
                    >
                      {item.tag}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Headwear Style */}
            <div className="text-[10px] font-mono tracking-widest text-sky-200/80 uppercase mb-1.5">
              HEADWEAR
            </div>
            <div className="grid grid-cols-5 gap-1 bg-[#09172b] p-1 rounded-lg border border-white/10 mb-3">
              {headwearOptions.map((opt) => {
                const active = headwear === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHeadwear(opt.id)}
                    className={`py-1.5 px-1 rounded-md text-[9px] sm:text-[10px] font-bold tracking-wide transition-colors cursor-pointer ${
                      active ? 'bg-sky-500/35 text-white border border-sky-300/70' : 'text-sky-200/70 hover:text-white border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Scarf / Pashmina Dye Swatches */}
            <div className="text-[10px] font-mono tracking-widest text-sky-200/80 uppercase mb-1.5">
              SCARF &amp; PASHMINA COLOR
            </div>
            <div className="flex items-center justify-between gap-1.5 bg-[#09172b] p-2 rounded-xl border border-white/10 mb-3.5">
              {SCARF_COLOR_OPTIONS.map((swatch) => {
                const active = scarfColor === swatch.id;
                const fill = swatch.hex || currentOutfit.scarfHex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    title={swatch.label}
                    onClick={() => setScarfColor(swatch.id)}
                    className={`flex flex-col items-center gap-0.5 cursor-pointer flex-1`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        active ? 'border-amber-300 scale-110 shadow-[0_0_8px_rgba(251,191,36,0.6)]' : 'border-white/30'
                      }`}
                      style={{ backgroundColor: fill }}
                    />
                    <span className={`text-[8px] font-mono ${active ? 'text-amber-300 font-bold' : 'text-sky-200/70'}`}>
                      {swatch.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsCustomizing(false)}
                className="py-2.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-xs tracking-wider rounded-xl cursor-pointer"
              >
                DONE
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.init();
                  startGame();
                }}
                className="py-2.5 bg-gradient-to-r from-amber-500 to-rose-600 hover:brightness-110 text-white font-black text-xs font-cyber tracking-wider rounded-xl flex items-center justify-center cursor-pointer"
              >
                PLAY <Play className="ml-1.5 w-3.5 h-3.5 fill-white" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between items-center px-3.5 sm:px-5 md:px-8 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] z-[100]">
        {/* Floating Top-Right Day/Night & Audio Settings Controls on Menu */}
        <div className="absolute top-[max(0.8rem,env(safe-area-inset-top))] right-3.5 sm:right-5 md:right-8 pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            data-hud-control="true"
            onClick={toggleTimeOfDay}
            title={timeOfDay === 'night' ? 'Switch to Day View' : 'Switch to Night View'}
            className={`border p-2 rounded-xl cursor-pointer shadow-md flex items-center gap-1 text-[10px] font-mono font-bold transition-colors ${
              timeOfDay === 'night'
                ? 'bg-indigo-950/90 border-indigo-300/60 text-indigo-200 hover:bg-indigo-900'
                : 'bg-[#0e223d]/90 border-white/25 text-amber-200 hover:bg-[#17365d]'
            }`}
          >
            {timeOfDay === 'night' ? <Moon className="w-4 h-4 text-sky-200" /> : <Sun className="w-4 h-4 text-amber-300" />}
            <span className="hidden sm:inline">{timeOfDay === 'night' ? 'NIGHT' : 'DAY'}</span>
          </button>
          <button
            type="button"
            data-hud-control="true"
            onClick={() => {
              audio.init();
              toggleMusic();
            }}
            title={isMusicMuted ? 'Unmute Kashmiri Music' : 'Mute Kashmiri Music'}
            className="bg-[#0e223d]/90 hover:bg-[#17365d] border border-white/25 p-2 rounded-xl text-sky-200 hover:text-amber-300 cursor-pointer shadow-md"
          >
            {isMusicMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
          </button>
          <button
            type="button"
            data-hud-control="true"
            onClick={() => {
              audio.init();
              setAudioPanelOpen(true);
            }}
            title="Audio Settings"
            className="bg-[#0e223d]/90 hover:bg-[#17365d] border border-white/25 p-2 rounded-xl text-sky-200 hover:text-amber-300 cursor-pointer shadow-md"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Crisp Floating Top Title over Live Snowy Himalayan Sky */}
        <div className="flex flex-col items-center text-center mt-0.5 md:mt-3">
          <div
            className={`text-[10px] md:text-xs font-mono tracking-[0.3em] md:tracking-[0.35em] font-bold uppercase mb-0.5 md:mb-1 ${
              timeOfDay === 'night'
                ? 'text-sky-200 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]'
                : 'text-[#17365d] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]'
            }`}
          >
            GULMARG &bull; SONMARG &bull; PAHALGAM
          </div>
          <h1
            className={`text-3xl sm:text-5xl md:text-6xl font-black font-cyber tracking-widest ${
              timeOfDay === 'night'
                ? 'text-white drop-shadow-[0_2px_14px_rgba(147,197,253,0.65)]'
                : 'text-[#0f2544] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]'
            }`}
          >
            KASHMIR
          </h1>
          <div
            className={`text-[11px] md:text-sm font-bold tracking-[0.26em] mt-0.5 ${
              timeOfDay === 'night'
                ? 'text-amber-300 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]'
                : 'text-[#be123c] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]'
            }`}
          >
            SNOW RUNNER {timeOfDay === 'night' ? '• NIGHT' : ''}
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

          <div className="grid grid-cols-[auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => setIsCustomizing(true)}
              className="px-3.5 sm:px-4 py-3.5 bg-[#163052] hover:bg-[#1e406d] border border-amber-300/50 text-amber-200 font-bold text-xs sm:text-sm tracking-wider rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Shirt className="w-4 h-4 text-amber-300" /> OUTFITS
            </button>

            <button
              type="button"
              onClick={() => {
                audio.init();
                startGame();
              }}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 hover:brightness-110 text-white font-black text-base sm:text-lg font-cyber tracking-[0.16em] sm:tracking-[0.18em] rounded-xl transition-transform active:scale-[0.98] flex items-center justify-center cursor-pointer shadow-[0_6px_22px_rgba(245,158,11,0.35)]"
            >
              START RUN <Play className="ml-2 w-5 h-5 fill-white" />
            </button>
          </div>

          <p className="text-sky-200/75 text-[10px] md:text-[11px] font-mono mt-2.5 text-center tracking-wider">
            OUTFIT: {currentOutfit.label.toUpperCase()} &bull; N NIGHT &bull; R ROAD &bull; M MUSIC
          </p>
          <p className="text-amber-200/95 text-[11px] md:text-xs font-semibold mt-1 text-center tracking-wide">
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

  const speedRemaining = Math.max(0, speedBoostUntil - nowTs);
  const shieldRemaining = Math.max(0, shieldUntil - nowTs);
  const doubleRemaining = Math.max(0, doubleGemsUntil - nowTs);
  const isSpeedBoost = speedRemaining > 0;
  const isShieldBoost = shieldRemaining > 0 || isImmortalityActive;
  const isDoubleBoost = doubleRemaining > 0;
  const displaySpeedPct = Math.round(((speed * (isSpeedBoost ? SPEED_BOOST_MULTIPLIER : 1)) / RUN_SPEED_BASE) * 100);

  // --- ACTIVE GAMEPLAY HUD ---
  return (
    <div className={containerClass}>
      {/* Top Stack: zero overlap on mobile & desktop, KASHMIR stays in its sweet spot */}
      <div className="flex flex-col items-center w-full gap-1.5 sm:gap-2">
        {/* Row 1: Score (+ mobile speed) | Level Pill (desktop only) | Mute + Hearts */}
        <div className="flex justify-between items-center w-full gap-2">
          <div
            className={`flex items-center gap-1.5 bg-[#0e223d]/90 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border shadow-md transition-colors ${
              isDoubleBoost ? 'border-amber-300 shadow-[0_0_14px_rgba(245,158,11,0.55)]' : 'border-white/25'
            }`}
          >
            <div className="text-xl sm:text-2xl md:text-4xl font-bold text-amber-300 font-cyber leading-none">
              {score.toLocaleString()}
            </div>
            {isDoubleBoost && (
              <span className="text-[10px] sm:text-xs font-black font-mono text-amber-950 bg-amber-300 px-1.5 py-0.5 rounded-md leading-none">
                2X
              </span>
            )}
            <div
              className={`flex sm:hidden items-center gap-0.5 text-[10px] font-mono font-bold border-l border-white/20 pl-1.5 ml-0.5 ${
                isSpeedBoost ? 'text-cyan-300' : 'text-sky-100'
              }`}
            >
              <Zap className={`w-3 h-3 ${isSpeedBoost ? 'text-cyan-300' : 'text-amber-300'}`} />
              {displaySpeedPct}%
            </div>
          </div>

          <div className="hidden sm:flex items-center text-xs text-white font-bold tracking-wider font-mono bg-[#0e223d]/90 px-3.5 py-1.5 rounded-full border border-white/25 shadow-md whitespace-nowrap">
            LVL {level}/3 &bull; {weather.toUpperCase()} &bull; {collectedLetters.length}/7 GEMS
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2">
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

            <button
              type="button"
              data-hud-control="true"
              onClick={() => {
                audio.init();
                setAudioPanelOpen(true);
              }}
              title="Audio Volume Settings"
              className="pointer-events-auto bg-[#0e223d]/90 p-1.5 sm:p-2 rounded-xl border border-white/25 text-sky-200 hover:text-amber-300 transition-colors cursor-pointer shadow-md"
            >
              <SlidersHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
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

        {/* Power-Up Pickup Flash Toast */}
        {powerUpAnnouncement && (
          <div className="bg-[#0e223d]/95 border border-cyan-300/70 text-white px-4 py-1 rounded-full font-cyber font-bold text-[11px] sm:text-xs tracking-widest shadow-lg whitespace-nowrap">
            {powerUpAnnouncement}
          </div>
        )}

        {/* Active Power-Up Countdown Pills with Progress Bars */}
        {(hasAnyPowerUp || isShieldBoost) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {isSpeedBoost && (
              <div className="bg-[#0e223d]/90 border border-cyan-300/70 rounded-lg px-2.5 py-1 min-w-[82px] shadow-md">
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono font-bold text-cyan-200">
                  <span className="flex items-center gap-0.5">
                    <Zap className="w-3 h-3 text-cyan-300" /> SPEED
                  </span>
                  <span>{(speedRemaining / 1000).toFixed(1)}s</span>
                </div>
                <div className="w-full h-1 bg-white/15 rounded-full mt-0.5 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-100"
                    style={{ width: `${Math.min(100, (speedRemaining / POWERUP_DURATIONS.SPEED) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {isShieldBoost && (
              <div className="bg-[#0e223d]/90 border border-sky-300/70 rounded-lg px-2.5 py-1 min-w-[82px] shadow-md">
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono font-bold text-sky-200">
                  <span className="flex items-center gap-0.5">
                    <Shield className="w-3 h-3 text-sky-300" /> SHIELD
                  </span>
                  <span>{(shieldRemaining / 1000).toFixed(1)}s</span>
                </div>
                <div className="w-full h-1 bg-white/15 rounded-full mt-0.5 overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-100"
                    style={{ width: `${Math.min(100, (shieldRemaining / POWERUP_DURATIONS.SHIELD) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {isDoubleBoost && (
              <div className="bg-[#0e223d]/90 border border-amber-300/80 rounded-lg px-2.5 py-1 min-w-[86px] shadow-md">
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono font-bold text-amber-200">
                  <span className="flex items-center gap-0.5">
                    <Diamond className="w-3 h-3 text-amber-300" /> 2X GEMS
                  </span>
                  <span>{(doubleRemaining / 1000).toFixed(1)}s</span>
                </div>
                <div className="w-full h-1 bg-white/15 rounded-full mt-0.5 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.min(100, (doubleRemaining / POWERUP_DURATIONS.DOUBLE_GEMS) * 100)}%` }}
                  />
                </div>
              </div>
            )}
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
              <button
                type="button"
                data-hud-control="true"
                onClick={toggleTimeOfDay}
                title={timeOfDay === 'night' ? 'Switch to Day View (N)' : 'Switch to Night View (N)'}
                className={`px-1.5 sm:px-2 py-0.5 sm:py-1 text-[9px] sm:text-[10px] md:text-xs font-mono font-bold rounded flex items-center gap-1 transition-colors cursor-pointer ${
                  timeOfDay === 'night'
                    ? 'bg-indigo-500/40 text-indigo-100 border border-indigo-300/70'
                    : 'text-amber-200 hover:text-white border border-transparent'
                }`}
              >
                {timeOfDay === 'night' ? <Moon className="w-3 h-3 text-sky-200" /> : <Sun className="w-3 h-3 text-amber-300" />}
                <span className="hidden md:inline">{timeOfDay === 'night' ? 'NIGHT' : 'DAY'}</span>
              </button>
            </div>
          </div>

          <div
            className={`hidden sm:flex items-center space-x-2 text-white bg-[#0e223d]/90 px-3 py-1.5 rounded-lg border shadow-md transition-colors ${
              isSpeedBoost ? 'border-cyan-300/80 shadow-[0_0_12px_rgba(34,211,238,0.45)]' : 'border-white/20'
            }`}
          >
            <Zap className={`w-4 h-4 md:w-5 md:h-5 ${isSpeedBoost ? 'text-cyan-300' : 'text-amber-300'}`} />
            <span className={`font-mono text-sm md:text-base font-bold ${isSpeedBoost ? 'text-cyan-200' : ''}`}>
              {displaySpeedPct}%
            </span>
          </div>
        </div>

        <div
          className={`w-full text-center text-[10px] md:text-[11px] font-semibold tracking-wide leading-tight ${
            timeOfDay === 'night'
              ? 'text-sky-100/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]'
              : 'text-[#0f2544] drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)]'
          }`}
        >
          Game developed by &copy; Isshaq Akber Ganaie
        </div>
      </div>
    </div>
  );
};
