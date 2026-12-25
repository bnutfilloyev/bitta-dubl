import { clamp } from '../engine/math';
import type { Mixer } from './mixer';
import type { Mood } from './moods';
import { noiseSample } from './noise';
import { fillPluckedString } from './plucked-string';

/** Steps of a minor scale, as multiples of its lowest note. */
const SCALE = [1, 9 / 8, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5, 2];
const NOTE_SECONDS = 1.7;

/** A run up a major chord. */
const MAGIC = {
  /** Hz */
  root: 293.7,
  steps: [1, 1.25, 1.5, 2, 2.5, 3],
  volume: 0.13,
  /** seconds from one note to the next */
  pace: 0.085,
};

/** Two soft strings in the spirit of a dutar. They wander up and down the scale with long rests. */
export class Dutar {
  private step = 0;
  /** seconds on the clock of the audio context */
  private restUntil: number;

  constructor(private readonly mixer: Mixer) {
    this.restUntil = mixer.context.currentTime + 2;
  }

  update({ root, plucks }: Mood) {
    const now = this.mixer.context.currentTime;
    if (now <= this.restUntil) return;
    this.restUntil = now + (0.45 + Math.random() * 1.5) * (1.7 - plucks);
    if (Math.random() >= plucks) return;

    const stride = Math.round(Math.random() * 4 - 2);
    this.step = clamp(this.step + stride, 0, SCALE.length - 1);
    const pitch = root * 2 * SCALE[this.step];
    this.pluck(pitch, 0.15, now);
    // the second string answers, a touch sharp
    if (Math.random() < 0.4) this.pluck(pitch, 0.09, now + 0.13, 1.0015);
  }

  playMagic() {
    const now = this.mixer.context.currentTime;
    MAGIC.steps.forEach((step, i) => {
      this.pluck(MAGIC.root * step, MAGIC.volume, now + i * MAGIC.pace);
    });
  }

  private pluck(pitch: number, volume: number, when: number, playbackRate = 1) {
    const { context, master, room } = this.mixer;
    const { sampleRate } = context;
    const buffer = context.createBuffer(1, sampleRate * NOTE_SECONDS, sampleRate);
    const burst = new Float32Array(Math.round(sampleRate / pitch)).map(noiseSample);
    fillPluckedString(buffer.getChannelData(0), burst);

    const source = new AudioBufferSourceNode(context, { buffer, playbackRate });
    const panner = new StereoPannerNode(context, { pan: Math.random() * 0.8 - 0.4 });
    source.connect(new GainNode(context, { gain: volume })).connect(panner);
    panner.connect(master);
    panner.connect(room);
    source.start(when);
  }
}
