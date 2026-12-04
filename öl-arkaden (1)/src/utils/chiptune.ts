// Authentic Web Audio API 8-bit chiptune & sound effects synthesizer

class ChiptuneEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmPlaying = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public isMusicPlaying(): boolean {
    return this.bgmPlaying;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.1,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playClick(): void {
    this.playTone(880, 0.045, 'square', 0.07);
  }

  public playCoin(): void {
    this.playTone(987.77, 0.07, 'square', 0.1, 0);
    this.playTone(1318.51, 0.22, 'square', 0.1, 0.07);
  }

  public playTick(speedRatio = 0.5): void {
    const baseFreq = 520 + Math.round(speedRatio * 340);
    this.playTone(baseFreq, 0.032, 'square', 0.075);
  }

  public playSpinStart(): void {
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.06, 'square', 0.085, idx * 0.045);
    });
  }

  public playBeerPenalty(): void {
    // Classic retro "wah-wah-wah" loss + beer bubble blips
    this.playTone(392.0, 0.16, 'sawtooth', 0.09, 0);
    this.playTone(369.99, 0.16, 'sawtooth', 0.09, 0.17);
    this.playTone(349.23, 0.16, 'sawtooth', 0.09, 0.34);
    this.playTone(329.63, 0.38, 'sawtooth', 0.1, 0.51, 246.94);
    // Bubbly 8-bit chug notes
    this.playTone(587.33, 0.06, 'square', 0.07, 0.92, 783.99);
    this.playTone(659.25, 0.06, 'square', 0.07, 1.0, 880);
  }

  public playGameHandicap(): void {
    // Retro 8-bit boss/challenge fanfare
    const seq = [
      { f: 329.63, t: 0, d: 0.09 },
      { f: 392.0, t: 0.09, d: 0.09 },
      { f: 493.88, t: 0.18, d: 0.09 },
      { f: 659.25, t: 0.28, d: 0.28 },
      { f: 587.33, t: 0.58, d: 0.09 },
      { f: 659.25, t: 0.68, d: 0.34 },
    ];
    seq.forEach((n) => {
      this.playTone(n.f, n.d, 'square', 0.095, n.t);
    });
  }

  public playDeathPenalty(): void {
    // Dramatic 8-bit final boss alarm + doom chord
    const alarm = [
      { f: 196.0, t: 0, d: 0.14 },
      { f: 130.81, t: 0.14, d: 0.14 },
      { f: 185.0, t: 0.28, d: 0.14 },
      { f: 123.47, t: 0.42, d: 0.14 },
      { f: 174.61, t: 0.56, d: 0.18 },
      { f: 110.0, t: 0.75, d: 0.52 },
    ];
    alarm.forEach((n) => {
      this.playTone(n.f, n.d, 'sawtooth', 0.12, n.t);
      this.playTone(n.f * 2, n.d * 0.85, 'square', 0.06, n.t);
    });
  }

  public playAddSuccess(): void {
    // Classic 1-UP emerald chime
    const notes = [659.25, 783.99, 1318.51, 1046.5, 1174.66, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.075, 'square', 0.085, idx * 0.065);
    });
  }

  public playDelete(): void {
    this.playTone(340, 0.18, 'square', 0.08, 0, 95);
  }

  public toggleMusic(): boolean {
    if (this.bgmPlaying) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  public startMusic(): void {
    if (this.muted || this.bgmPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.bgmPlaying = true;
    const bassline = [
      130.81, 130.81, 196.0, 130.81,
      146.83, 146.83, 220.0, 146.83,
      164.81, 164.81, 246.94, 164.81,
      146.83, 196.0, 174.61, 146.83,
    ];
    const lead = [
      523.25, 0, 659.25, 783.99,
      587.33, 0, 698.46, 880.0,
      659.25, 783.99, 987.77, 783.99,
      698.46, 659.25, 587.33, 523.25,
    ];

    const stepMs = 175;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmPlaying) return;
      const idx = this.bgmStep % bassline.length;
      this.playTone(bassline[idx], 0.13, 'triangle', 0.055);
      if (lead[idx] > 0) {
        this.playTone(lead[idx], 0.11, 'square', 0.032);
      }
      this.bgmStep += 1;
    }, stepMs);
  }

  public stopMusic(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const chiptune = new ChiptuneEngine();
