/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Kashmiri Raag Pahadi / folk-inspired frequencies (D major / soft modal scale with subtle ornaments)
// Santoor shimmer notes (Hz)
const SANTOOR_SCALE: Record<string, number> = {
  D3: 146.83,
  A3: 220.0,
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

// Graceful, looping 32-step Kashmiri Santoor & Rabab folk melody (6/8 lilt feel)
const MELODY_PATTERN: (string | null)[] = [
  'D4', 'Fs4', 'A4', null, 'B4', 'A4',
  'G4', null, 'Fs4', 'E4', 'D4', null,
  'A4', 'D5', 'Cs5', 'B4', 'A4', null,
  'G4', 'A4', 'B4', 'A4', 'Fs4', 'E4',
  'D4', 'E4', 'Fs4', null, 'A4', 'G4',
  'Fs4', 'D4',
];

// Gentle companion rabab harmonic response
const RABAB_PATTERN: (string | null)[] = [
  'D3', null, null, 'A3', null, null,
  'D4', null, null, 'A3', null, null,
  'G4', null, null, 'D4', null, null,
  'E4', null, null, 'A3', null, null,
  'D3', null, null, 'A3', null, null,
  'D4', null,
];

export class AudioController {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  musicGain: GainNode | null = null;
  delayNode: DelayNode | null = null;
  delayFeedback: GainNode | null = null;

  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private isPlayingMusic = false;
  private isMuted = false;

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.45;
      this.masterGain.connect(this.ctx.destination);

      // Dedicated Kashmiri instrumental music bus with gentle valley-echo delay
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.isMuted ? 0 : 0.34;

      const warmFilter = this.ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 2800;

      this.delayNode = this.ctx.createDelay(0.6);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.28;

      this.musicGain.connect(warmFilter);
      warmFilter.connect(this.masterGain);

      // Echo send (gives wide snowy Himalayan valley acoustics to the Santoor!)
      warmFilter.connect(this.delayNode);
      this.delayNode.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      this.delayNode.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.isPlayingMusic) {
      this.startKashmiriMusic();
    }
  }

  setMusicMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(muted ? 0 : 0.34, this.ctx.currentTime, 0.08);
    }
  }

  private startKashmiriMusic() {
    if (!this.ctx || !this.musicGain || this.isPlayingMusic) return;
    this.isPlayingMusic = true;

    // 1. Warm Tanpura / Shruti Drone (D2 + A2 + subtle D3 shimmer)
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.08;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 520;
    this.droneGain.connect(droneFilter);
    droneFilter.connect(this.musicGain);

    const droneFreqs = [73.42, 110.0, 146.83];
    this.droneOscs = droneFreqs.map((f, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1) * 4;
      osc.connect(this.droneGain!);
      osc.start();
      return osc;
    });

    // 2. Looping Kashmiri Santoor + Rabab + Soft Tumbaknari Rhythm
    const stepMs = 310; // Gentle flowing mountain tempo
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicGain || this.isMuted) return;
      const now = this.ctx.currentTime;
      const i = this.stepIndex % MELODY_PATTERN.length;

      // Santoor shimmering double-string pluck
      const noteName = MELODY_PATTERN[i];
      if (noteName && SANTOOR_SCALE[noteName]) {
        this.playSantoorNote(SANTOOR_SCALE[noteName], now, 0.22);
        // Subtle characteristic Kashmiri Santoor grace roll / shimmer octave on key beats
        if (i % 6 === 0) {
          this.playSantoorNote(SANTOOR_SCALE[noteName] * 2, now + 0.055, 0.08);
        }
      }

      // Soft Rabab plucked bass accent
      const rababNote = RABAB_PATTERN[i];
      if (rababNote && SANTOOR_SCALE[rababNote]) {
        this.playRababNote(SANTOOR_SCALE[rababNote], now, 0.16);
      }

      // Soft Kashmiri Tumbaknari / Dholak hand-drum pattern
      if (i % 4 === 0) {
        this.playTumbaknari(true, now, 0.18); // Warm low clay-drum thump
      } else if (i % 4 === 2) {
        this.playTumbaknari(false, now, 0.09); // Crisp soft finger tap
      }

      this.stepIndex++;
    }, stepMs);
  }

  private playSantoorNote(freq: number, start: number, volume: number) {
    if (!this.ctx || !this.musicGain) return;

    // Pair of slightly detuned strings mimics hammered metal santoor chorus shimmer
    [-2.5, 2.5].forEach((detune) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.value = detune;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume * 0.5, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.05);

      osc.connect(gain);
      gain.connect(this.musicGain!);
      osc.start(start);
      osc.stop(start + 1.1);
    });
  }

  private playRababNote(freq: number, start: number, volume: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, start);
    filter.frequency.exponentialRampToValueAtTime(280, start + 0.45);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + 0.7);
  }

  private playTumbaknari(isBass: boolean, start: number, volume: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    if (isBass) {
      osc.frequency.setValueAtTime(118, start);
      osc.frequency.exponentialRampToValueAtTime(62, start + 0.14);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    } else {
      osc.frequency.setValueAtTime(340, start);
      osc.frequency.exponentialRampToValueAtTime(210, start + 0.06);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
    }

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + 0.24);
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

  playGemCollect() {
    if (!this.ctx || !this.masterGain) this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1174.66, t); // D6
    osc.frequency.exponentialRampToValueAtTime(1760, t + 0.1); // A6

    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.19);
  }

  playLetterCollect() {
    if (!this.ctx || !this.masterGain) this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    // Sparkling Santoor D-major chord arpeggio (D5, F#5, A5, D6)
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
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  playJump(isDouble = false) {
    if (!this.ctx || !this.masterGain) this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDouble ? 360 : 190, t);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 720 : 410, t + 0.15);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.17);
  }

  playDamage() {
    if (!this.ctx || !this.masterGain) this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.28;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, t);
    osc.frequency.exponentialRampToValueAtTime(22, t + 0.28);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.55, t);
    oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.28);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    noise.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.29);
    noise.start(t);
    noise.stop(t + 0.29);
  }
}

export const audio = new AudioController();
