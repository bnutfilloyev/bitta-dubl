import { lerp } from '../engine/math';

/** Longest blend, in samples. */
const BLEND = 4000;

/** One sample of white noise, -1..1. */
export const noiseSample = () => Math.random() * 2 - 1;

export const whiteNoise = (context: BaseAudioContext, seconds: number) =>
  createNoise(context, seconds, noiseSample);

/** Softer than white noise, like wind. */
export function brownNoise(context: BaseAudioContext, seconds: number) {
  let level = 0;
  return createNoise(context, seconds, () => {
    level = (level + 0.02 * noiseSample()) / 1.02;
    return level * 3.4;
  });
}

/** Noise that can loop: what would follow its end fades over into its start. */
function createNoise(context: BaseAudioContext, seconds: number, nextSample: () => number) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, seconds * sampleRate, sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = nextSample();
  const blend = Math.min(BLEND, samples.length / 4);
  for (let i = 0; i < blend; i++) samples[i] = lerp(nextSample(), samples[i], i / blend);
  return buffer;
}
