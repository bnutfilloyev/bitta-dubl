import { FRAMES_PER_SECOND } from '../engine/timecode';
import type { Mixer } from './mixer';
import { noiseSample } from './noise';

interface Click {
  /** seconds after the picture has started */
  delay: number;
  /** seconds, after three of them nothing is left to hear */
  length: number;
  /** Hz */
  pitch: number;
  volume: number;
}

/** Every picture makes two clicks: the claw pulls the film, then the shutter closes. */
const CLICKS: Click[] = [
  { delay: 0, length: 0.011, pitch: 1900, volume: 0.8 },
  { delay: 0.017, length: 0.007, pitch: 3300, volume: 0.4 },
];

/** The projector runs all the time. Scrolling makes it faster and louder. */
export class ProjectorRattle {
  private readonly source: AudioBufferSourceNode;
  private readonly volume: GainNode;

  constructor({ context, master }: Mixer) {
    this.source = new AudioBufferSourceNode(context, { buffer: createRattle(context), loop: true });
    const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1500, Q: 0.5 });
    this.volume = new GainNode(context, { gain: 0 });
    this.source.connect(filter).connect(this.volume).connect(master);
    this.source.start();
  }

  /** `speed` is 0..1. The projector is near in the cinema and far away everywhere else. */
  update(speed: number, isNear: boolean) {
    const now = this.source.context.currentTime;
    this.volume.gain.setTargetAtTime((isNear ? 0.1 : 0.035) + speed * 0.13, now, 0.12);
    this.source.playbackRate.setTargetAtTime(0.82 + speed * 0.75, now, 0.15);
  }
}

/** One second of film. The mechanism is worn, so no two pictures sound the same. */
function createRattle(context: BaseAudioContext) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, sampleRate, sampleRate);
  const samples = buffer.getChannelData(0);
  for (let picture = 0; picture < FRAMES_PER_SECOND; picture++) {
    const strength = 0.75 + 0.25 * Math.random();
    for (const click of CLICKS) {
      const jitter = Math.random() * 0.0012;
      const start = Math.floor((picture / FRAMES_PER_SECOND + click.delay + jitter) * sampleRate);
      addClick(samples.subarray(start), sampleRate, click, strength);
    }
  }
  return buffer;
}

/** Part noise, part ringing metal. */
function addClick(
  samples: Float32Array,
  sampleRate: number,
  { length, pitch, volume }: Click,
  strength: number,
) {
  const end = Math.min(length * sampleRate * 3, samples.length);
  for (let i = 0; i < end; i++) {
    const t = i / sampleRate;
    const decay = Math.exp((-t / length) * 2.2);
    const ring = Math.sin(2 * Math.PI * pitch * t);
    samples[i] += strength * volume * decay * (noiseSample() * 0.7 + 0.3 * ring);
  }
}
