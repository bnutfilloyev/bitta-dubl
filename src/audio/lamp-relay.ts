import type { Mixer } from './mixer';
import { whiteNoise } from './noise';

/** A big stage lamp goes on: the contactor thumps and the relay clicks. */
export function playLampRelay(mixer: Mixer, volume: number) {
  const { context } = mixer;
  const now = context.currentTime;

  const thump = new OscillatorNode(context);
  thump.frequency.setValueAtTime(96, now);
  thump.frequency.exponentialRampToValueAtTime(41, now + 0.16);
  thump.connect(createDecay(mixer, volume * 0.42, 0.34));
  thump.start(now);
  thump.stop(now + 0.4);

  const click = new AudioBufferSourceNode(context, { buffer: whiteNoise(context, 0.12) });
  const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: 2300, Q: 1.1 });
  click.connect(filter).connect(createDecay(mixer, volume * 0.22, 0.06));
  click.start(now);
}

/** Starts at full volume and dies away within `seconds`. */
function createDecay({ context, master, room }: Mixer, volume: number, seconds: number) {
  const now = context.currentTime;
  const decay = new GainNode(context);
  decay.gain.setValueAtTime(volume, now);
  // an exponential ramp cannot reach zero
  decay.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  decay.connect(master);
  decay.connect(room);
  return decay;
}
