import type { Mixer } from './mixer';
import type { Mood } from './moods';

/** Every note of the chord sounds twice. Slightly out of tune with each other, the two shimmer. */
const LAYERS = [
  { type: 'sawtooth', octave: 0.5, detune: -4, volume: 0.32 },
  { type: 'triangle', octave: 1, detune: 6, volume: 0.8 },
] as const;

interface Voice {
  oscillator: OscillatorNode;
  /** place in the chord */
  note: number;
  /** 0.5 is an octave lower than the note */
  octave: number;
}

/**
 * A quiet chord that lies under everything and slides to the next one between two sets. The first
 * one comes sliding down from the 440 Hz at which an oscillator starts.
 */
export class Drone {
  private readonly voices: Voice[] = [];
  private readonly filter: BiquadFilterNode;

  constructor({ context, master, room }: Mixer) {
    this.filter = new BiquadFilterNode(context, { type: 'lowpass', Q: 0.3 });
    const output = new GainNode(context, { gain: 0.028 });
    this.filter.connect(output);
    output.connect(master);
    output.connect(room);

    for (const note of [0, 1, 2]) {
      for (const { type, octave, detune, volume } of LAYERS) {
        const oscillator = new OscillatorNode(context, { type, detune: detune + note * 2 });
        oscillator.connect(new GainNode(context, { gain: volume })).connect(this.filter);
        oscillator.start();
        this.voices.push({ oscillator, note, octave });
      }
    }
  }

  glideTo({ root, chord, brightness }: Mood) {
    const now = this.filter.context.currentTime;
    for (const { oscillator, note, octave } of this.voices) {
      oscillator.frequency.setTargetAtTime(root * chord[note] * octave, now, 1.1);
    }
    this.filter.frequency.setTargetAtTime(brightness, now, 1.4);
  }
}
