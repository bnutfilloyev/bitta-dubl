import type { SceneContext, SetNode } from '../../engine/types';
import type { Moment } from './moment';

interface Telephone {
  body: SetNode;
  bodyHeight: number;
  handset: SetNode;
  handsetHeight: number;
}

/** Three old telephones on the desk that ring all at once. */
export class Telephones {
  private readonly telephones: Telephone[];
  /** less for visitors who have asked for little motion */
  private readonly strength: number;

  constructor({ nodes, quality }: SceneContext) {
    this.telephones = [0, 1, 2].map((i) => {
      const body = nodes[`dyn_ph${i}`];
      const handset = nodes[`dyn_hs${i}`];
      return { body, bodyHeight: body.position.y, handset, handsetHeight: handset.position.y };
    });
    this.strength = quality.reducedMotion ? 0.25 : 1;
  }

  update({ time, ringing }: Moment) {
    const shake = ringing * this.strength;
    this.telephones.forEach(({ body, bodyHeight, handset, handsetHeight }, i) => {
      const beat = time * (36 + i * 3) + i * 2.1;
      body.position.y = bodyHeight + shake * Math.abs(Math.sin(beat * 0.5)) * 0.007;
      body.rotation.set(
        0,
        shake * Math.sin(beat) * 0.035,
        shake * Math.sin(beat * 0.83 + 1) * 0.02,
      );
      const hop = 0.012 + 0.03 * Math.abs(Math.sin(beat * 0.41 + i));
      handset.position.y = handsetHeight + shake * hop;
      handset.rotation.set(
        shake * Math.sin(beat * 0.6) * 0.1,
        shake * Math.sin(beat * 0.5) * 0.06,
        shake * Math.sin(beat * 0.72 + i * 1.7) * 0.17,
      );
    });
  }
}
