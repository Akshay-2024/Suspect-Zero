import { loadSettings } from './storage';

export type SoundEffect =
  | 'click'
  | 'reveal'
  | 'handover'
  | 'correct'
  | 'wrong'
  | 'winner';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSound(effect: SoundEffect, force = false): void {
  if (typeof window === 'undefined') return;
  if (!force) {
    const settings = loadSettings();
    if (!settings.soundEnabled) return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (effect) {
      case 'click': {
        playTone(ctx, 520, 0, 0.06, 'sine', 0.045);
        break;
      }
      case 'handover': {
        playTone(ctx, 392, 0, 0.12, 'sine', 0.05); // G4
        playTone(ctx, 523.25, 0.07, 0.16, 'sine', 0.045); // C5
        break;
      }
      case 'reveal': {
        // Royal shimmer chord (D4 -> A4 -> D5)
        playTone(ctx, 293.66, 0, 0.22, 'triangle', 0.06);
        playTone(ctx, 440, 0.05, 0.24, 'triangle', 0.055);
        playTone(ctx, 587.33, 0.11, 0.34, 'sine', 0.065);
        break;
      }
      case 'correct': {
        // Triumphant ascending triad
        playTone(ctx, 440, 0, 0.14, 'triangle', 0.07);
        playTone(ctx, 554.37, 0.08, 0.16, 'triangle', 0.07);
        playTone(ctx, 659.25, 0.16, 0.22, 'triangle', 0.075);
        playTone(ctx, 880, 0.24, 0.42, 'sine', 0.08);
        break;
      }
      case 'wrong': {
        // Dramatic descending minor chord
        playTone(ctx, 311.13, 0, 0.22, 'sawtooth', 0.045); // Eb4
        playTone(ctx, 261.63, 0.14, 0.28, 'sawtooth', 0.045); // C4
        playTone(ctx, 196.0, 0.28, 0.45, 'triangle', 0.07); // G3
        break;
      }
      case 'winner': {
        // Royal coronation fanfare
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          playTone(ctx, n, idx * 0.11, 0.38, 'triangle', 0.075);
        });
        playTone(ctx, 1046.5, 0.46, 0.7, 'sine', 0.085);
        playTone(ctx, 1318.51, 0.46, 0.7, 'sine', 0.055);
        break;
      }
    }
  } catch {
    // Ignore audio context errors on restricted devices
  }
}
