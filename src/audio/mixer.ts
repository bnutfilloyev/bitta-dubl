/** What a voice plugs into. */
export interface Mixer {
  context: AudioContext;
  master: GainNode;
  /** leads to the master as well, by way of an echo */
  room: GainNode;
}

/** The way out to the loudspeakers. It starts silent. */
export function createMaster(context: AudioContext) {
  const master = new GainNode(context, { gain: 0 });
  const limiter = new DynamicsCompressorNode(context, { threshold: -14, ratio: 5 });
  master.connect(limiter).connect(context.destination);
  return master;
}
