export interface AmbienceParams {
  playing: boolean;
  tramDist: number;
  tramSpeed: number;
  fountainDist: number;
  musicianDist: number;
  inPassage: boolean;
}

export class IstiklalAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;

  // Ambient soundscape graph nodes
  private ambienceReady = false;
  private masterAmbGain: GainNode | null = null;
  private crowdGain: GainNode | null = null;
  private tramGain: GainNode | null = null;
  private tramHumOsc: OscillatorNode | null = null;
  private fountainGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;

  private oudTimer = 0;
  private oudStep = 0;
  private ferryTimer = 14;
  private seagullTimer = 9;

  public unlock(): void {
    this.unlocked = true;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterAmbGain && this.ctx) {
      this.masterAmbGain.gain.setTargetAtTime(
        m ? 0 : 1,
        this.ctx.currentTime,
        0.08,
      );
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(allowMuted = false): AudioContext | null {
    if ((!allowMuted && this.muted) || !this.unlocked || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private initAmbienceGraph(ctx: AudioContext): void {
    if (this.ambienceReady) return;
    this.ambienceReady = true;

    this.masterAmbGain = ctx.createGain();
    this.masterAmbGain.gain.value = this.muted ? 0 : 1;
    this.masterAmbGain.connect(ctx.destination);

    // 4-second seamless pink/brown noise buffer for crowd murmur & fountain water
    const sr = ctx.sampleRate;
    const len = sr * 4;
    const noiseBuf = ctx.createBuffer(1, len, sr);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.02) * 0.5;
    }
    // Seamless crossfade tail
    const fadeSamples = Math.min(2048, Math.floor(len * 0.05));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[i] = data[i] * t + data[len - fadeSamples + i] * (1 - t);
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    // 1. Bustling İstiklal pedestrian murmur & evening air bed
    const crowdFilter = ctx.createBiquadFilter();
    crowdFilter.type = 'bandpass';
    crowdFilter.frequency.value = 460;
    crowdFilter.Q.value = 0.7;

    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0;

    // Subtle organic crowd swell LFO
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.008;
    lfo.connect(lfoGain);
    lfoGain.connect(this.crowdGain.gain);
    lfo.start();
    this.lfoOsc = lfo;

    noiseSrc.connect(crowdFilter);
    crowdFilter.connect(this.crowdGain);
    this.crowdGain.connect(this.masterAmbGain);

    // 2. Spatialized Galatasaray Fountain sparkling water
    const fountainFilter = ctx.createBiquadFilter();
    fountainFilter.type = 'highpass';
    fountainFilter.frequency.value = 1800;

    this.fountainGain = ctx.createGain();
    this.fountainGain.gain.value = 0;
    noiseSrc.connect(fountainFilter);
    fountainFilter.connect(this.fountainGain);
    this.fountainGain.connect(this.masterAmbGain);

    noiseSrc.start();
    this.noiseSource = noiseSrc;

    // 3. Spatialized Nostalgic Tram electric hum & rail rumble
    const tramHum = ctx.createOscillator();
    tramHum.type = 'sawtooth';
    tramHum.frequency.value = 82;
    const tramLP = ctx.createBiquadFilter();
    tramLP.type = 'lowpass';
    tramLP.frequency.value = 210;

    this.tramGain = ctx.createGain();
    this.tramGain.gain.value = 0;
    tramHum.connect(tramLP);
    tramLP.connect(this.tramGain);
    this.tramGain.connect(this.masterAmbGain);
    tramHum.start();
    this.tramHumOsc = tramHum;
  }

  public updateAmbience(dt: number, params: AmbienceParams): void {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (!this.ambienceReady) {
      this.initAmbienceGraph(ctx);
    }
    if (!this.crowdGain || !this.tramGain || !this.fountainGain || !this.tramHumOsc) {
      return;
    }

    const now = ctx.currentTime;
    if (!params.playing || this.muted) {
      this.crowdGain.gain.setTargetAtTime(0, now, 0.15);
      this.tramGain.gain.setTargetAtTime(0, now, 0.12);
      this.fountainGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }

    // Pedestrian murmur (quieter inside side passages)
    const targetCrowd = params.inPassage ? 0.018 : 0.055;
    this.crowdGain.gain.setTargetAtTime(targetCrowd, now, 0.25);

    // Nostalgic Tram spatial proximity hum + speed pitch
    const tramFactor =
      Math.max(0, 1 - params.tramDist / 40) *
      Math.min(1, Math.abs(params.tramSpeed) / 7);
    this.tramGain.gain.setTargetAtTime(tramFactor * 0.042, now, 0.15);
    this.tramHumOsc.frequency.setTargetAtTime(
      72 + Math.min(40, Math.abs(params.tramSpeed) * 3.5),
      now,
      0.15,
    );

    // Fountain water proximity
    const fountainFactor = Math.max(0, 1 - params.fountainDist / 20);
    this.fountainGain.gain.setTargetAtTime(fountainFactor * 0.052, now, 0.2);

    // Street musician spatial live Hijaz Oud notes when within 32m
    if (params.musicianDist < 32) {
      this.oudTimer -= dt;
      if (this.oudTimer <= 0) {
        const proximity = Math.max(0.08, 1 - params.musicianDist / 32);
        this.playAmbientOudNote(proximity);
        this.oudTimer = 0.42 + (this.oudStep % 3 === 0 ? 0.36 : 0.08);
      }
    }

    // Occasional distant Bosphorus ferry horn echoing over Beyoğlu
    this.ferryTimer -= dt;
    if (this.ferryTimer <= 0) {
      this.ferryTimer = 24 + Math.random() * 14;
      this.playDistantFerryHorn();
    }

    // Occasional overhead Bosphorus seagull call
    this.seagullTimer -= dt;
    if (this.seagullTimer <= 0) {
      this.seagullTimer = 12 + Math.random() * 10;
      this.playSeagullCry();
    }
  }

  private playAmbientOudNote(proximity: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterAmbGain) return;
    // Hijaz makam scale (D4, Eb4, F#4, G4, A4, Bb4, C5, D5)
    const phrase = [293.66, 311.13, 369.99, 392.0, 440.0, 369.99, 311.13, 293.66];
    const freq = phrase[this.oudStep % phrase.length];
    this.oudStep++;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.6);

    gain.gain.setValueAtTime(0.036 * proximity, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterAmbGain);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  private playDistantFerryHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterAmbGain) return;
    const now = ctx.currentTime;
    [130.81, 196.0].forEach((f) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      lp.type = 'lowpass';
      lp.frequency.value = 340;
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.015, now + 0.35);
      gain.gain.setValueAtTime(0.015, now + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.0);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterAmbGain!);
      osc.start(now);
      osc.stop(now + 2.05);
    });
  }

  private playSeagullCry(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterAmbGain) return;
    const now = ctx.currentTime;
    [0, 0.24].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1450 - idx * 140, now + offset);
      osc.frequency.exponentialRampToValueAtTime(920, now + offset + 0.16);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.014, now + offset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.17);
      osc.connect(gain);
      gain.connect(this.masterAmbGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    });
  }

  public playCatMeow(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.linearRampToValueAtTime(760, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playNpcMurmur(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 180 + Math.random() * 90;
    [0, 0.09].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(base * (idx === 0 ? 1 : 1.14), now + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + offset + 0.08);
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      gain.gain.setValueAtTime(0.03, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  public playPigeonFlutter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220 + i * 55, now + i * 0.055);
      osc.frequency.exponentialRampToValueAtTime(95, now + i * 0.055 + 0.05);
      gain.gain.setValueAtTime(0.035, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.06);
    }
  }

  public playFootstep(sprint = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pitchJitter = 0.92 + Math.random() * 0.16;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((sprint ? 150 : 120) * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.045);

    gain.gain.setValueAtTime(sprint ? 0.06 : 0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.12);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playTramBell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.17].forEach((offset) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(1180, now + offset);
      osc2.frequency.setValueAtTime(2360, now + offset);

      gain.gain.setValueAtTime(0.11, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.35);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now + offset);
      osc2.start(now + offset);
      osc1.stop(now + offset + 0.36);
      osc2.stop(now + offset + 0.36);
    });
  }

  public playCrateSmash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playPurchase(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [587.33, 880];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.09, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.22);
    });
  }

  public playMissionFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      gain.gain.setValueAtTime(0.11, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.38);
    });
  }

  public playOudStrum(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [293.66, 369.99, 440, 554.37, 587.33];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      gain.gain.setValueAtTime(0.08, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.46);
    });
  }

  public playHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playWhistleAlert(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1750, now);
    osc.frequency.linearRampToValueAtTime(2150, now + 0.08);
    osc.frequency.linearRampToValueAtTime(1700, now + 0.18);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public dispose(): void {
    try {
      this.noiseSource?.stop();
      this.tramHumOsc?.stop();
      this.lfoOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.ctx = null;
    this.ambienceReady = false;
  }
}
