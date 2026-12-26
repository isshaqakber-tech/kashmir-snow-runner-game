/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Volume2, VolumeX, Music, Sparkles, SlidersHorizontal, X, Diamond, Zap, Car } from 'lucide-react';
import { useStore } from '../../store';
import { audio } from '../System/Audio';

export const AudioSettingsPanel: React.FC = () => {
  const {
    isAudioPanelOpen,
    setAudioPanelOpen,
    masterVolume,
    musicVolume,
    sfxVolume,
    isMusicMuted,
    isSfxMuted,
    setMasterVolume,
    setMusicVolume,
    setSfxVolume,
    toggleMusic,
    toggleSfxMute,
  } = useStore();

  if (!isAudioPanelOpen) return null;

  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div
      data-hud-control="true"
      className="fixed inset-0 z-[140] bg-[#071324]/70 flex items-center justify-center p-4 pointer-events-auto"
      onClick={() => setAudioPanelOpen(false)}
    >
      <div
        data-hud-control="true"
        className="w-full max-w-sm bg-[#0e223d] border border-white/25 rounded-2xl p-4 sm:p-5 text-white shadow-[0_20px_50px_rgba(4,12,24,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-amber-300" />
            <h2 className="text-sm sm:text-base font-cyber font-bold tracking-widest text-white">
              AUDIO SETTINGS
            </h2>
          </div>
          <button
            type="button"
            data-hud-control="true"
            onClick={() => setAudioPanelOpen(false)}
            className="text-sky-200/80 hover:text-white p-1 rounded-lg cursor-pointer"
            title="Close Audio Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Master Volume */}
        <div className="bg-[#09172b] border border-white/10 rounded-xl p-3 mb-2.5">
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-100">
              <Volume2 className="w-4 h-4 text-amber-300" /> MASTER VOLUME
            </span>
            <span className="text-xs font-mono font-bold text-amber-300">{pct(masterVolume)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(masterVolume * 100)}
            onChange={(e) => {
              audio.init();
              setMasterVolume(Number(e.target.value) / 100);
            }}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>

        {/* Kashmiri Music Volume */}
        <div className="bg-[#09172b] border border-white/10 rounded-xl p-3 mb-2.5">
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-100">
              <Music className="w-4 h-4 text-sky-300" /> KASHMIRI MUSIC
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-sky-200">
                {isMusicMuted ? 'OFF' : pct(musicVolume)}
              </span>
              <button
                type="button"
                data-hud-control="true"
                onClick={() => {
                  audio.init();
                  toggleMusic();
                }}
                className={`p-1 rounded-md border cursor-pointer transition-colors ${
                  isMusicMuted
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                    : 'bg-white/10 border-white/20 text-amber-300'
                }`}
                title={isMusicMuted ? 'Unmute Music' : 'Mute Music'}
              >
                {isMusicMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={isMusicMuted ? 0 : Math.round(musicVolume * 100)}
            onChange={(e) => {
              audio.init();
              setMusicVolume(Number(e.target.value) / 100);
            }}
            className="w-full accent-sky-400 cursor-pointer"
          />
          <p className="text-[10px] font-mono text-sky-200/65 mt-1.5 tracking-wide">
            Santoor &bull; Bansuri Flute &bull; Rabab &bull; Tumbaknari
          </p>
        </div>

        {/* Sound Effects Volume */}
        <div className="bg-[#09172b] border border-white/10 rounded-xl p-3 mb-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-100">
              <Sparkles className="w-4 h-4 text-emerald-300" /> SOUND EFFECTS
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-emerald-200">
                {isSfxMuted ? 'OFF' : pct(sfxVolume)}
              </span>
              <button
                type="button"
                data-hud-control="true"
                onClick={() => {
                  audio.init();
                  toggleSfxMute();
                }}
                className={`p-1 rounded-md border cursor-pointer transition-colors ${
                  isSfxMuted
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                    : 'bg-white/10 border-white/20 text-emerald-300'
                }`}
                title={isSfxMuted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
              >
                {isSfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={isSfxMuted ? 0 : Math.round(sfxVolume * 100)}
            onChange={(e) => {
              audio.init();
              setSfxVolume(Number(e.target.value) / 100);
            }}
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>

        {/* Quick Sound Test Buttons */}
        <div className="text-[10px] font-mono tracking-widest text-sky-200/75 uppercase mb-1.5">
          PREVIEW SOUNDS
        </div>
        <div className="grid grid-cols-3 gap-1.5 mb-3.5">
          <button
            type="button"
            data-hud-control="true"
            onClick={() => {
              audio.init();
              audio.playGemCollect(2, true);
            }}
            className="py-2 bg-[#163052] hover:bg-[#1e406d] border border-amber-300/35 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer"
          >
            <Diamond className="w-3.5 h-3.5 text-amber-300" />
            GEM
          </button>
          <button
            type="button"
            data-hud-control="true"
            onClick={() => {
              audio.init();
              audio.playPowerUp('SPEED');
            }}
            className="py-2 bg-[#163052] hover:bg-[#1e406d] border border-cyan-300/35 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-cyan-300" />
            BOOST
          </button>
          <button
            type="button"
            data-hud-control="true"
            onClick={() => {
              audio.init();
              audio.playCarHit();
            }}
            className="py-2 bg-[#163052] hover:bg-[#1e406d] border border-rose-300/35 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 cursor-pointer"
          >
            <Car className="w-3.5 h-3.5 text-rose-300" />
            HIT
          </button>
        </div>

        <button
          type="button"
          data-hud-control="true"
          onClick={() => setAudioPanelOpen(false)}
          className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-rose-600 hover:brightness-110 text-white font-bold text-xs font-cyber tracking-widest rounded-xl cursor-pointer"
        >
          DONE
        </button>
      </div>
    </div>
  );
};
