export interface SoundPackPreset {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
}

export const SOUND_PACK_PRESETS: SoundPackPreset[] = [
  {
    id: 'sound_wooden_traditional',
    name: 'Traditional Wood',
    shortLabel: 'Wooden Board',
    description: 'Hand-carved teakwood piece taps & warm acoustic knocks',
  },
  {
    id: 'sound_modern_arcade',
    name: 'Modern Arcade',
    shortLabel: 'Arcade Synth',
    description: 'Crisp synth blips, punchy capture zaps & upbeat chimes',
  },
  {
    id: 'sound_royal_court',
    name: 'Royal Court',
    shortLabel: 'War Drums',
    description: 'Deep palace war-drums & resonant ceremonial percussion',
  },
  {
    id: 'sound_zen_temple',
    name: 'Zen Acoustic',
    shortLabel: 'Soft Chimes',
    description: 'Gentle bamboo tones & calm harmonic chimes',
  },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  public isMuted: boolean = false;
  public isBgmMuted: boolean = false;
  public activeSoundPack: string = 'sound_wooden_traditional';
  public sfxVolume: number = 0.85;
  public bgmVolume: number = 0.4;

  private bgmGain: GainNode | null = null;
  private tanpuraNodes: { osc: OscillatorNode; gain: GainNode }[] = [];
  private bgmInterval: number | null = null;
  private tablaInterval: number | null = null;
  private isBgmPlaying: boolean = false;
  private currentRaagIndex: number = 0;
  private tensionLevel: 'CALM' | 'HIGH' = 'CALM';
  private playTablaRef: ((stroke: 'DHA' | 'GE' | 'TIN' | 'TA') => void) | null = null;
  private tablaStep: number = 0;

  constructor() {
    try {
      const savedMuted = localStorage.getItem('bb_sound_muted');
      if (savedMuted !== null) this.isMuted = JSON.parse(savedMuted);
      const savedBgmMuted = localStorage.getItem('bb_bgm_muted');
      if (savedBgmMuted !== null) this.isBgmMuted = JSON.parse(savedBgmMuted);
      const savedSfxVol = localStorage.getItem('bb_sfx_volume');
      if (savedSfxVol !== null) this.sfxVolume = parseFloat(savedSfxVol);
      const savedBgmVol = localStorage.getItem('bb_bgm_volume');
      if (savedBgmVol !== null) this.bgmVolume = parseFloat(savedBgmVol);
      const savedPack = localStorage.getItem('bb_sound_pack');
      if (savedPack && typeof savedPack === 'string') this.activeSoundPack = savedPack;
    } catch {
      // ignore
    }
  }

  public setSoundPack(packId: string) {
    this.activeSoundPack = packId;
    try {
      localStorage.setItem('bb_sound_pack', packId);
    } catch {
      // ignore
    }
  }

  public previewSoundPack(packId: string) {
    this.play('move', 'G', packId);
    window.setTimeout(() => {
      this.play('move', 'T', packId);
    }, 170);
  }

  private getSoundTheme(packId: string): string {
    if (packId.includes('arcade')) return 'arcade';
    if (packId.includes('wooden') || packId.includes('classic')) return 'wooden';
    if (packId.includes('retro')) return 'retro';
    if (packId.includes('vedic')) return 'vedic';
    if (packId.includes('cyber')) return 'cyber';
    if (packId.includes('war_drums') || packId.includes('cinematic')) return 'cinematic';
    if (packId.includes('royal_court') || packId.includes('orchestral')) return 'orchestral';
    if (packId.includes('zen')) return 'zen';
    if (packId.includes('metal')) return 'metal';
    return 'wooden';
  }

  public setSoundMuted(muted: boolean) {
    this.isMuted = muted;
    try {
      localStorage.setItem('bb_sound_muted', JSON.stringify(muted));
    } catch {
      // ignore
    }
  }

  private init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // --- ROYAL DARBAR AMBIENT MUSIC ENGINE (Sitar, Tanpura & Tabla) ---
  public startBGM() {
    if (this.isBgmPlaying || this.isBgmMuted) return;
    try {
      this.init();
      if (!this.ctx) return;

      this.isBgmPlaying = true;
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.bgmVolume * 0.3, this.ctx.currentTime);
      this.bgmGain.connect(this.ctx.destination);

      const droneFreqs = [130.81, 196.0, 261.63, 131.2, 196.5];
      this.tanpuraNodes = droneFreqs.map((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime);
        gain.gain.setValueAtTime(0.04 / (idx + 1), this.ctx!.currentTime);

        osc.connect(gain);
        gain.connect(this.bgmGain!);
        osc.start();
        return { osc, gain };
      });

      const sitarScale = [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];
      const melodyPhrases = [
        [0, 2, 3, 4],
        [4, 5, 6, 7],
        [7, 6, 4, 2],
        [2, 3, 2, 0],
        [4, 7, 6, 4, 2, 0],
        [3, 4, 5, 4, 2],
      ];

      const playSitarNote = (freq: number, startTime: number, duration: number, isMeend: boolean = false) => {
        if (!this.ctx || !this.isBgmPlaying || !this.bgmGain) return;

        const osc = this.ctx.createOscillator();
        const sympatheticOsc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400, startTime);
        filter.Q.setValueAtTime(2.8, startTime);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, startTime);

        if (isMeend) {
          osc.frequency.exponentialRampToValueAtTime(freq * 1.12, startTime + duration * 0.4);
          osc.frequency.exponentialRampToValueAtTime(freq, startTime + duration * 0.9);
        }

        sympatheticOsc.type = 'triangle';
        sympatheticOsc.frequency.setValueAtTime(freq * 2, startTime);

        noteGain.gain.setValueAtTime(0.001, startTime);
        noteGain.gain.linearRampToValueAtTime(0.09 * this.bgmVolume, startTime + 0.03);
        noteGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(filter);
        sympatheticOsc.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(this.bgmGain);

        osc.start(startTime);
        sympatheticOsc.start(startTime);
        osc.stop(startTime + duration + 0.1);
        sympatheticOsc.stop(startTime + duration + 0.1);
      };

      const triggerMelodyPhrase = () => {
        if (!this.ctx || !this.isBgmPlaying) return;
        const now = this.ctx.currentTime;
        const phrase = melodyPhrases[this.currentRaagIndex % melodyPhrases.length];
        this.currentRaagIndex++;

        phrase.forEach((noteIdx, i) => {
          const noteFreq = sitarScale[noteIdx % sitarScale.length];
          const noteTime = now + i * 0.55;
          const isBend = i === 1 || i === 3;
          playSitarNote(noteFreq, noteTime, 1.8, isBend);
        });
      };

      const playTablaStroke = (stroke: 'DHA' | 'GE' | 'TIN' | 'TA') => {
        if (!this.ctx || !this.isBgmPlaying || !this.bgmGain) return;
        const now = this.ctx.currentTime;

        if (stroke === 'DHA' || stroke === 'GE') {
          const bayanOsc = this.ctx.createOscillator();
          const bayanGain = this.ctx.createGain();
          bayanOsc.type = 'sine';
          bayanOsc.frequency.setValueAtTime(95, now);
          bayanOsc.frequency.exponentialRampToValueAtTime(65, now + 0.28);
          bayanGain.gain.setValueAtTime(0.08 * this.bgmVolume, now);
          bayanGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          bayanOsc.connect(bayanGain);
          bayanGain.connect(this.bgmGain);
          bayanOsc.start(now);
          bayanOsc.stop(now + 0.33);
        }

        if (stroke === 'DHA' || stroke === 'TIN' || stroke === 'TA') {
          const dayanOsc = this.ctx.createOscillator();
          const dayanGain = this.ctx.createGain();
          dayanOsc.type = stroke === 'TA' ? 'triangle' : 'sine';
          dayanOsc.frequency.setValueAtTime(stroke === 'TA' ? 440 : 330, now);
          dayanOsc.frequency.exponentialRampToValueAtTime(260, now + 0.2);
          dayanGain.gain.setValueAtTime(0.05 * this.bgmVolume, now);
          dayanGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          dayanOsc.connect(dayanGain);
          dayanGain.connect(this.bgmGain);
          dayanOsc.start(now);
          dayanOsc.stop(now + 0.23);
        }
      };

      triggerMelodyPhrase();
      this.bgmInterval = window.setInterval(triggerMelodyPhrase, 4200);

      this.playTablaRef = playTablaStroke;
      this.tablaStep = 0;
      this.restartTablaLoop();

    } catch {
      /* ignore */
    }
  }

  private restartTablaLoop() {
    if (this.tablaInterval) {
      clearInterval(this.tablaInterval);
      this.tablaInterval = null;
    }
    if (!this.isBgmPlaying || !this.playTablaRef) return;
    const tablaRhythm: ('DHA' | 'GE' | 'TIN' | 'TA')[] =
      this.tensionLevel === 'HIGH'
        ? ['DHA', 'TA', 'GE', 'TIN', 'DHA', 'TA']
        : ['DHA', 'GE', 'TIN', 'TA'];
    const tempoMs = this.tensionLevel === 'HIGH' ? 620 : 950;
    this.tablaInterval = window.setInterval(() => {
      if (this.playTablaRef) {
        this.playTablaRef(tablaRhythm[this.tablaStep % tablaRhythm.length]);
        this.tablaStep++;
      }
    }, tempoMs);
  }

  public setTensionLevel(level: 'CALM' | 'HIGH') {
    if (this.tensionLevel === level) return;
    this.tensionLevel = level;
    if (this.isBgmPlaying) {
      this.restartTablaLoop();
    }
  }

  public stopBGM() {
    this.isBgmPlaying = false;
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    if (this.tablaInterval) {
      clearInterval(this.tablaInterval);
      this.tablaInterval = null;
    }
    this.tanpuraNodes.forEach((node) => {
      try {
        node.osc.stop();
        node.osc.disconnect();
      } catch {
        /* ignore */
      }
    });
    this.tanpuraNodes = [];

    if (this.bgmGain && this.ctx) {
      try {
        this.bgmGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
      } catch {
        /* ignore */
      }
    }
  }

  public setBgmMuted(muted: boolean) {
    this.isBgmMuted = muted;
    try {
      localStorage.setItem('bb_bgm_muted', JSON.stringify(muted));
    } catch {
      // ignore
    }
    if (muted) {
      this.stopBGM();
    } else {
      this.startBGM();
    }
  }

  public setVolumes(sfx: number, bgm: number) {
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    this.bgmVolume = Math.max(0, Math.min(1, bgm));
    try {
      localStorage.setItem('bb_sfx_volume', this.sfxVolume.toString());
      localStorage.setItem('bb_bgm_volume', this.bgmVolume.toString());
    } catch {
      // ignore
    }
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setValueAtTime(this.bgmVolume * 0.3, this.ctx.currentTime);
    }
  }

  // --- COMPREHENSIVE THEME-AWARE SFX ENGINE ---
  play(type: 'move' | 'capture' | 'win' | 'click' | 'timer' | 'loss' | 'hint' | 'levelUp' | 'spin' | 'blunder' | 'puzzleSuccess' | 'slash' | 'woodSlide', pieceType?: 'T' | 'G', overridePackId?: string) {
    const theme = this.getSoundTheme(overridePackId || this.activeSoundPack);

    // Haptic feedback
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        if (type === 'capture' || type === 'slash') navigator.vibrate([60, 40, 70]);
        else if (type === 'win' || type === 'levelUp' || type === 'puzzleSuccess') navigator.vibrate([100, 50, 100, 50, 150]);
        else if (type === 'loss' || type === 'blunder') navigator.vibrate([150, 80, 200]);
        else if (type === 'move') navigator.vibrate(pieceType === 'T' ? 30 : 18);
      }
    } catch {
      // Ignore vibration error
    }

    if (this.isMuted) return;

    try {
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const vol = this.sfxVolume;

      // ==========================================
      // 1. MOVE SOUND
      // ==========================================
      if (type === 'move') {
        const isTiger = pieceType === 'T';
        if (theme === 'arcade') {
          // Modern Arcade: snappy dual-tone synth pop + upward sparkle blip
          const leadOsc = this.ctx.createOscillator();
          const subOsc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          leadOsc.type = 'triangle';
          subOsc.type = 'square';
          leadOsc.frequency.setValueAtTime(isTiger ? 340 : 520, now);
          leadOsc.frequency.exponentialRampToValueAtTime(isTiger ? 620 : 880, now + 0.065);
          subOsc.frequency.setValueAtTime(isTiger ? 170 : 260, now);
          subOsc.frequency.exponentialRampToValueAtTime(isTiger ? 310 : 440, now + 0.065);

          const subMix = this.ctx.createGain();
          subMix.gain.setValueAtTime(0.28, now);
          gain.gain.setValueAtTime(0.32 * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

          leadOsc.connect(gain);
          subOsc.connect(subMix);
          subMix.connect(gain);
          gain.connect(this.ctx.destination);
          leadOsc.start(now);
          subOsc.start(now);
          leadOsc.stop(now + 0.1);
          subOsc.stop(now + 0.1);
        } else if (theme === 'retro') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(isTiger ? 320 : 520, now);
          osc.frequency.setValueAtTime(isTiger ? 480 : 740, now + 0.04);
          gain.gain.setValueAtTime(0.3 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.08);
        } else if (theme === 'vedic') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isTiger ? 350 : 580, now);
          osc.frequency.exponentialRampToValueAtTime(isTiger ? 180 : 290, now + 0.15);
          gain.gain.setValueAtTime(0.4 * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.18);
        } else if (theme === 'cyber') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(isTiger ? 220 : 440, now);
          osc.frequency.exponentialRampToValueAtTime(isTiger ? 110 : 220, now + 0.09);
          gain.gain.setValueAtTime(0.35 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.1);
        } else if (theme === 'zen') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(isTiger ? 280 : 420, now);
          osc.frequency.exponentialRampToValueAtTime(isTiger ? 450 : 680, now + 0.12);
          gain.gain.setValueAtTime(0.35 * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.15);
        } else if (theme === 'metal') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(isTiger ? 90 : 160, now);
          gain.gain.setValueAtTime(0.45 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.12);
        } else if (theme === 'cinematic' || theme === 'orchestral') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isTiger ? 140 : 220, now);
          osc.frequency.exponentialRampToValueAtTime(70, now + 0.16);
          gain.gain.setValueAtTime(0.5 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.18);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.18);
        } else {
          // Traditional Wooden Board Tap: crisp transient click + resonant hollow teakwood knock
          const bodyOsc = this.ctx.createOscillator();
          const bodyFilter = this.ctx.createBiquadFilter();
          const bodyGain = this.ctx.createGain();
          bodyOsc.type = 'triangle';
          bodyOsc.frequency.setValueAtTime(isTiger ? 290 : 440, now);
          bodyOsc.frequency.exponentialRampToValueAtTime(isTiger ? 95 : 165, now + 0.065);
          bodyFilter.type = 'bandpass';
          bodyFilter.frequency.setValueAtTime(isTiger ? 520 : 780, now);
          bodyFilter.Q.setValueAtTime(2.2, now);
          bodyGain.gain.setValueAtTime(0.65 * vol, now);
          bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

          const clickOsc = this.ctx.createOscillator();
          const clickGain = this.ctx.createGain();
          clickOsc.type = 'sine';
          clickOsc.frequency.setValueAtTime(isTiger ? 980 : 1420, now);
          clickOsc.frequency.exponentialRampToValueAtTime(isTiger ? 360 : 540, now + 0.022);
          clickGain.gain.setValueAtTime(0.32 * vol, now);
          clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

          bodyOsc.connect(bodyFilter);
          bodyFilter.connect(bodyGain);
          bodyGain.connect(this.ctx.destination);
          clickOsc.connect(clickGain);
          clickGain.connect(this.ctx.destination);

          bodyOsc.start(now);
          clickOsc.start(now);
          bodyOsc.stop(now + 0.08);
          clickOsc.stop(now + 0.03);
        }

      // ==========================================
      // 2. CAPTURE / SLASH SOUND
      // ==========================================
      } else if (type === 'capture' || type === 'slash') {
        if (theme === 'arcade') {
          // Modern Arcade: energetic power-capture laser sweep + punchy bass drop
          const zapOsc = this.ctx.createOscillator();
          const zapGain = this.ctx.createGain();
          zapOsc.type = 'sawtooth';
          zapOsc.frequency.setValueAtTime(1180, now);
          zapOsc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
          zapGain.gain.setValueAtTime(0.38 * vol, now);
          zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

          const popOsc = this.ctx.createOscillator();
          const popGain = this.ctx.createGain();
          popOsc.type = 'square';
          popOsc.frequency.setValueAtTime(520, now + 0.06);
          popOsc.frequency.exponentialRampToValueAtTime(980, now + 0.19);
          popGain.gain.setValueAtTime(0.24 * vol, now + 0.06);
          popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

          zapOsc.connect(zapGain);
          zapGain.connect(this.ctx.destination);
          popOsc.connect(popGain);
          popGain.connect(this.ctx.destination);
          zapOsc.start(now);
          popOsc.start(now + 0.06);
          zapOsc.stop(now + 0.23);
          popOsc.stop(now + 0.25);
        } else if (theme === 'retro') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(600, now);
          osc.frequency.exponentialRampToValueAtTime(80, now + 0.35);
          gain.gain.setValueAtTime(0.5 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.38);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.38);
        } else if (theme === 'vedic') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(130.81, now + 0.6);
          gain.gain.setValueAtTime(0.6 * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.7);
        } else if (theme === 'cyber') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(880, now);
          osc.frequency.linearRampToValueAtTime(110, now + 0.3);
          gain.gain.setValueAtTime(0.5 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.32);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.32);
        } else if (theme === 'zen') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(750, now);
          osc.frequency.exponentialRampToValueAtTime(200, now + 0.4);
          gain.gain.setValueAtTime(0.5 * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.45);
        } else if (theme === 'metal') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(120, now);
          osc.frequency.exponentialRampToValueAtTime(40, now + 0.5);
          gain.gain.setValueAtTime(0.7 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.55);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.55);
        } else if (theme === 'cinematic' || theme === 'orchestral') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(45, now + 0.5);
          gain.gain.setValueAtTime(0.7 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.55);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.55);
        } else {
          // Classic Tiger Roar / Capture
          const whooshOsc = this.ctx.createOscillator();
          const whooshGain = this.ctx.createGain();
          whooshOsc.type = 'sawtooth';
          whooshOsc.frequency.setValueAtTime(950, now);
          whooshOsc.frequency.exponentialRampToValueAtTime(80, now + 0.28);
          whooshGain.gain.setValueAtTime(0.6 * vol, now);
          whooshGain.gain.linearRampToValueAtTime(0.01, now + 0.32);

          const subOsc = this.ctx.createOscillator();
          const subGain = this.ctx.createGain();
          subOsc.type = 'triangle';
          subOsc.frequency.setValueAtTime(160, now);
          subOsc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
          subGain.gain.setValueAtTime(0.7 * vol, now);
          subGain.gain.linearRampToValueAtTime(0.01, now + 0.38);

          whooshOsc.connect(whooshGain);
          subOsc.connect(subGain);
          whooshGain.connect(this.ctx.destination);
          subGain.connect(this.ctx.destination);

          whooshOsc.start(now);
          subOsc.start(now);
          whooshOsc.stop(now + 0.33);
          subOsc.stop(now + 0.39);
        }

      // ==========================================
      // 3. WOOD SLIDE
      // ==========================================
      } else if (type === 'woodSlide') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = theme === 'retro' ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(theme === 'retro' ? 250 : 350, now);
        osc.frequency.linearRampToValueAtTime(theme === 'retro' ? 450 : 420, now + 0.08);
        gain.gain.setValueAtTime(0.12 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);

      // ==========================================
      // 4. WIN / VICTORY FANFARE
      // ==========================================
      } else if (type === 'win') {
        if (theme === 'arcade') {
          // Modern Arcade Victory Arpeggio
          const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
          notes.forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = idx % 2 === 0 ? 'square' : 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.075);
            gain.gain.setValueAtTime(0.24 * vol, now + idx * 0.075);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.24);
            osc.connect(gain);
            gain.connect(this.ctx!.destination);
            osc.start(now + idx * 0.075);
            osc.stop(now + idx * 0.075 + 0.26);
          });
        } else if (theme === 'retro') {
          const notes = [440, 554, 659, 880, 1108];
          notes.forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);
            gain.gain.setValueAtTime(0.25 * vol, now + idx * 0.08);
            gain.gain.linearRampToValueAtTime(0.01, now + idx * 0.08 + 0.12);
            osc.connect(gain);
            gain.connect(this.ctx!.destination);
            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.15);
          });
        } else if (theme === 'vedic' || theme === 'zen') {
          const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
          notes.forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.15);
            gain.gain.setValueAtTime(0.35 * vol, now + idx * 0.15);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 1.0);
            osc.connect(gain);
            gain.connect(this.ctx!.destination);
            osc.start(now + idx * 0.15);
            osc.stop(now + idx * 0.15 + 1.2);
          });
        } else if (theme === 'cyber') {
          const notes = [523.25, 622.25, 783.99, 1046.5];
          notes.forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + idx * 0.1);
            gain.gain.setValueAtTime(0.3 * vol, now + idx * 0.1);
            gain.gain.linearRampToValueAtTime(0.01, now + idx * 0.1 + 0.2);
            osc.connect(gain);
            gain.connect(this.ctx!.destination);
            osc.start(now + idx * 0.1);
            osc.stop(now + idx * 0.1 + 0.25);
          });
        } else if (theme === 'metal') {
          const notes = [110, 165, 220, 330];
          notes.forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + idx * 0.12);
            gain.gain.setValueAtTime(0.4 * vol, now + idx * 0.12);
            gain.gain.linearRampToValueAtTime(0.01, now + idx * 0.12 + 0.3);
            osc.connect(gain);
            gain.connect(this.ctx!.destination);
            osc.start(now + idx * 0.12);
            osc.stop(now + idx * 0.12 + 0.35);
          });
        } else {
          // Classic Victory
          const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
          notes.forEach((freq, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.09);
            gain.gain.setValueAtTime(0.35 * vol, now + idx * 0.09);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.6);
            osc.connect(gain);
            gain.connect(this.ctx!.destination);
            osc.start(now + idx * 0.09);
            osc.stop(now + idx * 0.09 + 0.65);
          });
        }

      // ==========================================
      // 5. CLICK
      // ==========================================
      } else if (type === 'click') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        if (theme === 'arcade') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(920, now);
          osc.frequency.exponentialRampToValueAtTime(1320, now + 0.035);
          gain.gain.setValueAtTime(0.14 * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
          osc.start(now);
          osc.stop(now + 0.05);
        } else if (theme === 'wooden') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(640, now);
          osc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
          gain.gain.setValueAtTime(0.22 * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
          osc.start(now);
          osc.stop(now + 0.045);
        } else {
          osc.type = theme === 'retro' ? 'square' : (theme === 'cyber' ? 'sawtooth' : 'sine');
          osc.frequency.setValueAtTime(theme === 'retro' ? 880 : (theme === 'cyber' ? 1200 : 700), now);
          gain.gain.setValueAtTime(0.15 * vol, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.04);
          osc.start(now);
          osc.stop(now + 0.04);
        }

      // ==========================================
      // 6. TIMER
      // ==========================================
      } else if (type === 'timer') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = theme === 'retro' ? 'square' : 'sawtooth';
        osc.frequency.setValueAtTime(theme === 'retro' ? 980 : 850, now);
        gain.gain.setValueAtTime(0.15 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.06);
        osc.start(now);
        osc.stop(now + 0.06);

      // ==========================================
      // 7. LOSS
      // ==========================================
      } else if (type === 'loss') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = theme === 'retro' ? 'square' : 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.45);
        gain.gain.setValueAtTime(0.35 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);

      // ==========================================
      // 8. HINT
      // ==========================================
      } else if (type === 'hint') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = theme === 'retro' ? 'square' : 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.25 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);

      // ==========================================
      // 9. LEVEL UP
      // ==========================================
      } else if (type === 'levelUp') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = theme === 'retro' ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);
        gain.gain.setValueAtTime(0.4 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);

      // ==========================================
      // 10. SPIN
      // ==========================================
      } else if (type === 'spin') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'square';
        osc.frequency.setValueAtTime(900, now);
        gain.gain.setValueAtTime(0.12 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.03);
        osc.start(now);
        osc.stop(now + 0.03);

      // ==========================================
      // 11. BLUNDER
      // ==========================================
      } else if (type === 'blunder') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.setValueAtTime(140, now + 0.1);
        gain.gain.setValueAtTime(0.35 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.28);

      // ==========================================
      // 12. PUZZLE SUCCESS
      // ==========================================
      } else if (type === 'puzzleSuccess') {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = theme === 'retro' ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        osc.frequency.setValueAtTime(1046.5, now + 0.3);
        gain.gain.setValueAtTime(0.35 * vol, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      }
    } catch {
      // Audio context error fallback
    }
  }
}

export const sound = new SoundEngine();
