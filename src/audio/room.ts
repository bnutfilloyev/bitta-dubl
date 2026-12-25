import { noiseSample } from './noise';

const ECHO_SECONDS = 2.6;

/** The echo of a dark hall. Returns the node to send a sound into. */
export function createRoom(context: BaseAudioContext, output: AudioNode) {
  const send = new GainNode(context, { gain: 0.5 });
  const echo = new ConvolverNode(context, { buffer: createImpulse(context) });
  send.connect(echo).connect(output);
  return send;
}

/** What a single clap leaves behind: noise that dies away, different in each ear. */
function createImpulse(context: BaseAudioContext) {
  const { sampleRate } = context;
  const buffer = context.createBuffer(2, sampleRate * ECHO_SECONDS, sampleRate);
  for (const channel of [0, 1]) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = noiseSample() * (1 - i / samples.length) ** 3.2 * 0.5;
    }
  }
  return buffer;
}
