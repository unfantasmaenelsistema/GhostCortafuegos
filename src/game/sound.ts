class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume: number = 0.09,
    delay: number = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDraw() {
    this.tone(180, 0.07, 'triangle', 0.08, 0, 110);
  }

  playCorrect() {
    this.tone(523.25, 0.11, 'sine', 0.075, 0);
    this.tone(659.25, 0.14, 'sine', 0.07, 0.07);
    this.tone(783.99, 0.18, 'triangle', 0.06, 0.13);
  }

  playCard() {
    this.tone(240, 0.09, 'triangle', 0.09, 0, 320);
    this.tone(360, 0.12, 'triangle', 0.08, 0.06);
  }

  playAttack() {
    this.tone(420, 0.18, 'sawtooth', 0.07, 0, 220);
    this.tone(380, 0.18, 'sawtooth', 0.07, 0.2, 180);
    this.tone(180, 0.35, 'square', 0.06, 0.4, 95);
  }

  playSecure() {
    this.tone(392, 0.12, 'triangle', 0.07, 0);
    this.tone(523.25, 0.14, 'triangle', 0.07, 0.06);
    this.tone(698.46, 0.22, 'sine', 0.08, 0.12);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === notes.length - 1 ? 0.55 : 0.16, 'triangle', 0.1, idx * 0.11);
    });
    this.tone(523.25, 0.6, 'sine', 0.06, 0.33);
    this.tone(659.25, 0.6, 'sine', 0.06, 0.33);
  }
}

export const soundEngine = new SoundEngine();
