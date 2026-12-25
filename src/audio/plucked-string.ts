/** Samples over which the pluck fades in, so that it does not click. */
const ATTACK = 60;

/**
 * A plucked string after Karplus and Strong. A burst of noise runs round in a loop and loses a
 * little of its edge on every turn, which leaves the tone of a string. The burst is as long as one
 * period of the tone, so its length sets the pitch.
 */
export function fillPluckedString(samples: Float32Array, burst: Float32Array) {
  const loop = burst.slice();
  const period = loop.length;
  // a finger is softer than a pick
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < period; i++) loop[i] = (loop[i] + loop[(i + 1) % period]) * 0.5;
  }
  for (let i = 0; i < samples.length; i++) {
    const here = i % period;
    const next = (i + 1) % period;
    samples[i] = loop[here] * Math.min(1, i / ATTACK);
    loop[here] = (loop[here] * 0.52 + loop[next] * 0.48) * 0.9935;
  }
}
