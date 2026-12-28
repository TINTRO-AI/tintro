import type { VideoAudioTrackId } from '../types/video';

/**
 * Lightweight Web Audio API synth engine for built-in royalty-free
 * background mood tracks in the InShot-style Video Maker (no external MP3s).
 */
export class VideoAudioSynth {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;

  start(track: VideoAudioTrackId, volume = 0.25): void {
    this.stop();
    if (track === 'none') return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;
    this.step = 0;

    const configs: Record<
      Exclude<VideoAudioTrackId, 'none'>,
      { bpm: number; notes: number[]; wave: OscillatorType; bass: number[] }
    > = {
      lofi: {
        bpm: 84,
        notes: [261.63, 329.63, 392.0, 493.88, 293.66, 349.23, 440.0, 523.25],
        wave: 'sine',
        bass: [130.81, 146.83, 164.81, 110.0],
      },
      upbeat: {
        bpm: 122,
        notes: [392.0, 493.88, 587.33, 493.88, 440.0, 523.25, 659.25, 523.25],
        wave: 'triangle',
        bass: [196.0, 196.0, 220.0, 164.81],
      },
      cinematic: {
        bpm: 72,
        notes: [220.0, 261.63, 329.63, 392.0, 196.0, 246.94, 293.66, 392.0],
        wave: 'triangle',
        bass: [110.0, 98.0, 87.31, 82.41],
      },
    };

    const cfg = configs[track];
    const stepMs = (60 / cfg.bpm / 2) * 1000;

    const playTick = () => {
      if (!this.ctx || this.ctx.state === 'closed') return;
      const now = this.ctx.currentTime;
      const note = cfg.notes[this.step % cfg.notes.length];

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume * 0.25, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + stepMs / 1000 + 0.05);

      if (this.step % 4 === 0) {
        const bassFreq = cfg.bass[Math.floor(this.step / 4) % cfg.bass.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.exponentialRampToValueAtTime(volume * 0.28, now + 0.05);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + (stepMs * 4) / 1000);
        bOsc.connect(bGain);
        bGain.connect(this.ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + (stepMs * 4) / 1000 + 0.08);
      }

      this.step += 1;
    };

    playTick();
    this.timer = window.setInterval(playTick, stepMs);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
