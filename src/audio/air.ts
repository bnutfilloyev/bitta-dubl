import type { Mixer } from './mixer';
import type { Mood } from './moods';
import { brownNoise } from './noise';

const LOOP_SECONDS = 7;

/** The air of an empty set: soft noise that slowly swells and falls. */
export class Air {
  private readonly filter: BiquadFilterNode;
  private readonly volume: GainNode;
  private readonly swell: OscillatorNode;
  private readonly swellDepth: GainNode;

  constructor({ context, master }: Mixer) {
    const noise = new AudioBufferSourceNode(context, {
      buffer: brownNoise(context, LOOP_SECONDS),
      loop: true,
    });
    this.filter = new BiquadFilterNode(context);
    this.volume = new GainNode(context, { gain: 0 });
    noise.connect(this.filter).connect(this.volume).connect(master);
    noise.start();

    this.swell = new OscillatorNode(context, { frequency: 0.1 });
    this.swellDepth = new GainNode(context, { gain: 0 });
    this.swell.connect(this.swellDepth).connect(this.volume.gain);
    this.swell.start();
  }

  glideTo({ air }: Mood) {
    const now = this.filter.context.currentTime;
    this.filter.type = air.filter;
    this.filter.frequency.setTargetAtTime(air.frequency, now, 0.8);
    this.filter.Q.setTargetAtTime(air.q, now, 0.8);
    this.volume.gain.setTargetAtTime(air.volume, now, 1.2);
    this.swellDepth.gain.setTargetAtTime(air.volume * 0.55, now, 1.2);
    this.swell.frequency.setTargetAtTime(air.sway, now, 0.5);
  }
}
