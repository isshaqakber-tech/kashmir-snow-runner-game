/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Authentic Kashmiri Raag Pahadi / Rouf & Wanvun folk frequencies (D base tonic with warm modal intervals)
const PAHADI_HZ: Record<string, number> = {
  D3: 146.83,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
};

// 48-step flowing Kashmiri Santoor composition (Section A: Valley Dawn + Section B: High Meadow Rouf lift)
// Uses 6-beat folk grouping (Dadra / Kashmiri Rouf lilt)
const SANTOOR_PHRASE: (string | null)[] = [
  // Section A — gentle flowing Kashmiri sunrise
  'D4', 'Fs4', 'A4', 'B4', 'A4', null,
  'G4', 'Fs4', 'E4', 'D4', null, 'E4',
  'Fs4', 'A4', 'D5', 'Cs5', 'B4', 'A4',
  'G4', 'Fs4', 'E4', 'D4', null, null,
  // Section B — soaring Pahadi phrase (high meadow warmth)
  'A4', 'B4', 'D5', null, 'E5', 'D5',
  'Cs5', 'B4', 'A4', 'B4', 'A4', 'G4',
  'Fs4', 'G4', 'A4', 'B4', 'A4', 'Fs4',
  'E4', 'Fs4', 'E4', 'D4', null, null,
];

// Long lyrical Kashmiri Bansuri / Flute counter-melody weaving through the valley echo
const FLUTE_PHRASE: (string | null)[] = [
  'A4', null, null, null, null, null,
  'B4', null, null, 'A4', null, null,
  'D5', null, null, null, null, null,
  'A4', null, null, null, null, null,
  'Fs5', null, null, 'E5', null, null,
  'D5', null, null, 'B4', null, null,
  'A4', null, null, null, null, null,
  'Fs4', null, null, 'D4', null, null,
];

// Resonant plucked Kashmiri Rabab modal bass & rhythmic response
const RABAB_PHRASE: (string | null)[] = [
  'D3', null, null, 'A3', null, 'D4',
  'G3', null, null, 'A3', null, null,
  'D3', null, null, 'Fs3', null, 'A3',
  'E4', null, null, 'A3', null, null,
  'D4', null, null, 'A3', null, 'G3',
  'G3', null, null, 'D3', null, null,
  'D3', null, null, 'A3', null, 'Fs3',
  'A3', null, null, 'D3', null, null,
];

export interface AudioVolumes {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
}

export class AudioController {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  musicGain: GainNode | null = null;
  sfxGain: GainNode | null = null;
  delayNode: DelayNode | null = null;
  delayFeedback: GainNode | null = null;
  noiseBuffer: AudioBuffer | null = null;

  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private isPlayingMusic = false;

  private masterVolume = 0.85;
  private musicVolume = 0.72;
  private sfxVolume = 0.85;
  private isMusicMuted = false;
  private isSfxMuted = false;

  init() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master output bus
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume * 0.65;
      this.masterGain.connect(this.ctx.destination);

      // Dedicated Sound Effects (SFX) bus
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.isSfxMuted ? 0 : this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      // Dedicated Kashmiri instrumental music bus with warm valley-echo delay
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.isMusicMuted ? 0 : this.musicVolume * 0.5;

      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 3200;
      warmFilter.Q.value = 0.6;

      this.delayNode = this.ctx.createDelay(0.8);
      this.delayNode.delayTime.value = 0.36;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.32;

      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 1800;

      const echoSendGain = this.ctx.createGain();
      echoSendGain.gain.value = 0.34;

      this.musicGain.connect(warmFilter);
      warmFilter.connect(this.masterGain);

      // Himalayan valley stereo-like echo trail
      warmFilter.connect(echoSendGain);
      echoSendGain.connect(this.delayNode);
      this.delayNode.connect(echoFilter);
      echoFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      echoFilter.connect(this.masterGain);

      // Pre-generate shared noise buffer for crisp snow/obstacle/wind SFX (zero GC)
      const len = Math.floor(this.ctx.sampleRate * 0.45);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.isPlayingMusic) {
      this.startKashmiriMusic();
    }
  }

  setVolumes(prefs: Partial<AudioVolumes>) {
    if (prefs.masterVolume !== undefined) this.masterVolume = Math.max(0, Math.min(1, prefs.masterVolume));
    if (prefs.musicVolume !== undefined) this.musicVolume = Math.max(0, Math.min(1, prefs.musicVolume));
    if (prefs.sfxVolume !== undefined) this.sfxVolume = Math.max(0, Math.min(1, prefs.sfxVolume));
    if (prefs.isMusicMuted !== undefined) this.isMusicMuted = prefs.isMusicMuted;
    if (prefs.isSfxMuted !== undefined) this.isSfxMuted = prefs.isSfxMuted;

    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume * 0.65, t, 0.04);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.isMusicMuted ? 0 : this.musicVolume * 0.5, t, 0.06);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.isSfxMuted ? 0 : this.sfxVolume, t, 0.04);
    }
  }

  setMusicMuted(muted: boolean) {
    this.setVolumes({ isMusicMuted: muted });
  }

  private startKashmiriMusic() {
    if (!this.ctx || !this.musicGain || this.isPlayingMusic) return;
    this.isPlayingMusic = true;

    // 1. Warm Tanpura / Shruti Drone (D2 + A2 + subtle D3 harmonic bed)
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.09;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 460;
    this.droneGain.connect(droneFilter);
    droneFilter.connect(this.musicGain);

    const droneFreqs = [73.42, 110.0, 146.83];
    this.droneOscs = droneFreqs.map((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 3.5;
      osc.connect(this.droneGain!);
      osc.start();
      return osc;
    });

    // 2. Looping Kashmiri Santoor + Bansuri Flute + Rabab + Tumbaknari 6/8 Rouf rhythm
    const stepMs = 265; // Lively yet graceful Kashmiri folk lilt
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicGain || this.isMusicMuted || this.musicVolume <= 0) {
        return;
      }
      const now = this.ctx.currentTime;
      const i = this.stepIndex % SANTOOR_PHRASE.length;
      const beatInBar = i % 6;

      // Hammered Kashmiri Santoor with triple-string chorus & occasional jhala roll
      const sNote = SANTOOR_PHRASE[i];
      if (sNote && PAHADI_HZ[sNote]) {
        const freq = PAHADI_HZ[sNote];
        this.playSantoorNote(freq, now, beatInBar === 0 ? 0.24 : 0.18);
        if (beatInBar === 0) {
          // Graceful Kashmiri hammered octave shimmer roll
          this.playSantoorNote(freq * 2, now + 0.055, 0.075);
        } else if (beatInBar === 3) {
          this.playSantoorNote(freq * 1.003, now + 0.06, 0.07);
        }
      }

      // Expressive Bansuri / Himalayan flute melody line with warm vibrato
      const fNote = FLUTE_PHRASE[i];
      if (fNote && PAHADI_HZ[fNote]) {
        this.playBansuriNote(PAHADI_HZ[fNote], now, 1.35, 0.13);
      }

      // Plucked Rabab bass/counter-rhythm
      const rNote = RABAB_PHRASE[i];
      if (rNote && PAHADI_HZ[rNote]) {
        this.playRababNote(PAHADI_HZ[rNote], now, 0.17);
      }

      // Authentic Kashmiri Tumbaknari & Noot (clay goblet drum + earthen pot) 6-beat pattern
      // 0: Dhin (warm deep bass), 2: Na (crisp rim), 3: Tin (high finger tap), 5: Ga (soft pickup)
      if (beatInBar === 0) {
        this.playTumbaknari('dhin', now, 0.22);
      } else if (beatInBar === 2) {
        this.playTumbaknari('tin', now, 0.1);
      } else if (beatInBar === 3) {
        this.playTumbaknari('dhin', now, 0.14);
      } else if (beatInBar === 5) {
        this.playTumbaknari('na', now, 0.09);
      }

      this.stepIndex++;
    }, stepMs);
  }

  private playSantoorNote(freq: number, start: number, volume: number) {
    if (!this.ctx || !this.musicGain) return;
    // Triple hammered strings slightly detuned reproduce iconic Santoor shimmer
    [-4, 0, 4].forEach((detune, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = idx === 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.value = detune;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume * (idx === 1 ? 0.36 : 0.32), start + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.15);

      osc.connect(gain);
      gain.connect(this.musicGain!);
      osc.start(start);
      osc.stop(start + 1.2);
    });
  }

  private playBansuriNote(freq: number, start: number, dur: number, volume: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.985, start);
    osc.frequency.exponentialRampToValueAtTime(freq, start + 0.12); // Subtle meend glide into note

    // Gentle singing vibrato
    lfo.frequency.value = 5.2;
    lfoGain.gain.value = freq * 0.007;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(start);
    lfo.start(start);
    osc.stop(start + dur + 0.04);
    lfo.stop(start + dur + 0.04);
  }

  private playRababNote(freq: number, start: number, volume: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, start);
    filter.frequency.exponentialRampToValueAtTime(240, start + 0.42);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.58);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + 0.62);
  }

  private playTumbaknari(stroke: 'dhin' | 'tin' | 'na', start: number, volume: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    if (stroke === 'dhin') {
      osc.frequency.setValueAtTime(126, start);
      osc.frequency.exponentialRampToValueAtTime(64, start + 0.14);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    } else if (stroke === 'tin') {
      osc.frequency.setValueAtTime(360, start);
      osc.frequency.exponentialRampToValueAtTime(230, start + 0.065);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.095);
    } else {
      osc.frequency.setValueAtTime(480, start);
      osc.frequency.exponentialRampToValueAtTime(290, start + 0.045);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.07);
    }

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + 0.26);
  }

  stopKashmiriMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.droneOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // Ignore already stopped
      }
    });
    this.droneOscs = [];
    this.isPlayingMusic = false;
  }

  // --- SOUND EFFECTS (routed through dedicated sfxGain bus) ---

  private getSfxTarget(): GainNode | null {
    if (!this.ctx || !this.sfxGain) this.init();
    if (!this.ctx || !this.sfxGain || this.isSfxMuted || this.sfxVolume <= 0) return null;
    return this.sfxGain;
  }

  playGemCollect(streak = 0, isDouble = false) {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    const pitchBoost = Math.pow(1.06, Math.min(streak, 8));
    const baseFreq = 1046.5 * pitchBoost;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.498, t + 0.09);

    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.008, t + 0.22);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.23);

    // Extra radiant golden shimmer sparkle when 2X Gems Multiplier is active
    if (isDouble) {
      const hi = this.ctx.createOscillator();
      const hiGain = this.ctx.createGain();
      hi.type = 'triangle';
      hi.frequency.setValueAtTime(baseFreq * 2.0, t + 0.045);
      hiGain.gain.setValueAtTime(0.18, t + 0.045);
      hiGain.gain.exponentialRampToValueAtTime(0.006, t + 0.24);
      hi.connect(hiGain);
      hiGain.connect(dest);
      hi.start(t + 0.045);
      hi.stop(t + 0.25);
    }
  }

  playLetterCollect() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    const freqs = [587.33, 739.99, 880.0, 1174.66];
    freqs.forEach((f, i) => {
      const start = t + i * 0.05;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.28, start);
      gain.gain.exponentialRampToValueAtTime(0.008, start + 0.45);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  playLevelUp() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    // Celebratory soaring Kashmiri Raag Pahadi Santoor fanfare
    const chord = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    chord.forEach((f, i) => {
      const start = t + i * 0.06;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.24, start);
      gain.gain.exponentialRampToValueAtTime(0.006, start + 0.75);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.8);
    });
  }

  playPowerUp(type: 'SPEED' | 'SHIELD' | 'DOUBLE_GEMS') {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    if (type === 'SPEED') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(3600, t + 0.34);

      osc.frequency.setValueAtTime(250, t);
      osc.frequency.exponentialRampToValueAtTime(1080, t + 0.34);
      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.008, t + 0.44);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.46);
    } else if (type === 'SHIELD') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const start = t + idx * 0.03;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.006, start + 0.65);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(start);
        osc.stop(start + 0.68);
      });
    } else {
      [880, 1174.66, 1396.91, 1760].forEach((freq, idx) => {
        const start = t + idx * 0.045;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.26, start);
        gain.gain.exponentialRampToValueAtTime(0.006, start + 0.38);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(start);
        osc.stop(start + 0.4);
      });
    }
  }

  playShieldBlock() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.16);
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.008, t + 0.2);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  playLaneSwitch() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest || !this.noiseBuffer) return;

    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, t);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.004, t + 0.08);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(t);
    noise.stop(t + 0.09);
  }

  playJump(isDouble = false) {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDouble ? 360 : 190, t);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 740 : 420, t + 0.15);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.008, t + 0.17);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  // Distinct obstacle SFX: metallic car bumper crunch, heavy boulder thud, powdery snowball puff, near-miss breeze
  playCarHit() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    // Deep metallic thump
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.28);
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.008, t + 0.3);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.32);

    // Metallic horn/crunch noise burst
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, t);
      filter.Q.value = 0.9;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.42, t);
      nGain.gain.exponentialRampToValueAtTime(0.008, t + 0.22);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(dest);
      noise.start(t);
      noise.stop(t + 0.24);
    }
  }

  playBoulderHit() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + 0.32);
    gain.gain.setValueAtTime(0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.008, t + 0.34);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.36);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.32, t);
      nGain.gain.exponentialRampToValueAtTime(0.008, t + 0.2);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(dest);
      noise.start(t);
      noise.stop(t + 0.22);
    }
  }

  playSnowballHit() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest || !this.noiseBuffer) return;

    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, t);
    filter.frequency.exponentialRampToValueAtTime(340, t + 0.18);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.4, t);
    nGain.gain.exponentialRampToValueAtTime(0.008, t + 0.2);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(dest);
    noise.start(t);
    noise.stop(t + 0.22);
  }

  playNearMiss() {
    const dest = this.getSfxTarget();
    if (!this.ctx || !dest || !this.noiseBuffer) return;

    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, t);
    filter.frequency.exponentialRampToValueAtTime(1150, t + 0.08);
    filter.frequency.exponentialRampToValueAtTime(280, t + 0.22);
    filter.Q.value = 1.4;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.005, t);
    nGain.gain.linearRampToValueAtTime(0.18, t + 0.08);
    nGain.gain.exponentialRampToValueAtTime(0.004, t + 0.24);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(dest);
    noise.start(t);
    noise.stop(t + 0.25);
  }

  playDamage() {
    this.playCarHit();
  }
}

export const audio = new AudioController();
