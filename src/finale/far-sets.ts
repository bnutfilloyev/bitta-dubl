import * as THREE from 'three';
import { chapterOf } from '../content/chapters';
import { Glow } from '../effects/glow';
import { loadSet } from '../engine/baked-set';
import { createBakedUniforms, type BakedUniforms } from '../engine/baked-surface';
import type { Engine } from '../engine/engine';
import { isOffline } from '../engine/files';
import { clamp, lerp, smoothstep } from '../engine/math';
import { placeOnRing, SEATS } from '../engine/ring';
import type { Slot } from '../engine/set-streamer';
import { sleep } from '../engine/sleep';
import { CUES } from './cues';

const PARALLEL_DOWNLOADS = 3;
/** How long a lamp takes to strike, and the time until the next one, as shares of the shot. */
const STRIKE = 0.022;
const NEXT_LAMP = 0.0155;
/** After the blinks, as a share of a strike. */
const LAMP_IS_ON = 0.3;

interface FarSet {
  group: THREE.Group;
  /** the full set in the same place, which leaves when its lamps are out */
  fullSet: THREE.Group;
  uniforms: BakedUniforms;
  glow: Glow;
  exposure: number;
  strikesAt: number;
  lit: boolean;
}

/** Small copies of all sets, seen from the chair and from above. */
export class FarSets {
  readonly group = new THREE.Group();
  private readonly sets: FarSet[] = [];

  /**
   * The relay of a lamp clicks when it goes on, and again when the film runs backwards. A cut that
   * skips the lamps makes no click.
   */
  constructor(
    private readonly engine: Engine,
    private readonly onRelayClick: () => void,
  ) {}

  /** Loads the sets in the order in which their lamps strike. */
  async load() {
    const waiting = [...this.engine.slots].sort(
      (a, b) => this.distanceFromView(a.seat) - this.distanceFromView(b.seat),
    );
    const loadNext = async () => {
      for (let next = waiting.shift(); next; next = waiting.shift()) {
        try {
          await this.add(next);
        } catch (error) {
          console.warn(`The far copy of "${next.def.id}" did not load`, error);
          if (!isOffline(error)) continue;
          waiting.push(next);
          await sleep(5000);
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, loadNext));
  }

  update(t: number) {
    for (const set of this.sets) {
      const progress = clamp((t - set.strikesAt) / STRIKE);
      const level = strikeFarLamp(progress);
      set.group.visible = !set.fullSet.visible;
      set.uniforms.uPower.value = lerp(0.022, 1.25 * set.exposure, level);
      set.glow.update(level * (1 - 0.5 * smoothstep(0.8, 1, t)));
      const lit = progress >= LAMP_IS_ON;
      const isStriking = progress > 0 && progress < 1;
      if (isStriking && lit !== set.lit) this.onRelayClick();
      set.lit = lit;
    }
  }

  private async add({ def, seat, group: fullSet }: Slot) {
    const uniforms = createBakedUniforms();
    uniforms.uMaxLuminance.value = 1.1;
    const { root, nodes } = await loadSet(def.id, uniforms, '_s', 'far.glb');
    if (def.id === 'classroom') {
      // seen from above, the sun on its boards would tear the small picture apart,
      // and the bare stage around it would lie across the reel
      uniforms.uMaxLuminance.value = 0.16;
      nodes.bake_stage.visible = false;
    }
    const glow = new Glow(new THREE.Vector3(0, 2.6, -7), 15, chapterOf(def.id).accent, 0.1);
    const group = new THREE.Group();
    group.visible = false;
    group.add(root, glow);
    placeOnRing(group, seat);
    this.group.add(group);
    await this.engine.warmup.prepare(group);
    this.sets.push({
      group,
      fullSet,
      uniforms,
      glow,
      exposure: def.exposure ?? 1,
      strikesAt: CUES.firstLamp + this.distanceFromView(seat) * NEXT_LAMP,
      lit: false,
    });
  }

  /** In seats, from the place the camera looks at over the back of the chair. */
  private distanceFromView(seat: number) {
    const view = this.engine.slots.length - 0.5;
    return Math.abs(((seat - view + SEATS * 1.5) % SEATS) - SEATS / 2);
  }
}

/** Like the lamps of a full set, but with longer and brighter blinks, so that they carry. */
function strikeFarLamp(progress: number) {
  if (progress <= 0) return 0;
  if (progress >= LAMP_IS_ON) return lerp(0.4, 1, smoothstep(LAMP_IS_ON, 1, progress));
  const lit = (progress > 0.08 && progress < 0.13) || progress > 0.21;
  return lit ? 0.42 : 0.12;
}
