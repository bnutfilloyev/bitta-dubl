import type { Mixer } from './mixer';

/** One picture of film, rounded to whole waves of the tone. */
const SECONDS = 0.042;

/** The beep of a film leader. */
export function playLeaderBeep({ context, master }: Mixer) {
  const now = context.currentTime;
  const tone = new OscillatorNode(context, { frequency: 1000 });
  tone.connect(new GainNode(context, { gain: 0.06 })).connect(master);
  tone.start(now);
  tone.stop(now + SECONDS);
}
