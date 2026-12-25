import * as THREE from 'three';
import { seededRandom } from '../../../engine/random';
import type { Quality } from '../../../engine/types';
import type { Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import type { EmberPath, RiverUniforms } from './ember-path';
import { Embers } from './embers';
import { LensSparks } from './lens-sparks';
import { Smoke } from './smoke';

/** Embers, smoke and sparks that leave the room together and lead to the next set. */
export class EmberRiver extends THREE.Group {
  private readonly uniforms: RiverUniforms;
  private readonly embers: Embers;
  private readonly smoke: Smoke;
  private readonly sparks: LensSparks;

  constructor(path: EmberPath, { tubes, pages }: Layout, shared: SharedUniforms, quality: Quality) {
    super();
    this.uniforms = {
      ...shared,
      uRiver: { value: path.points },
      uTail: { value: 0 },
      uHead: { value: 0 },
      uFilmTime: { value: 0 },
    };
    const random = seededRandom(31);
    const birthplaces = { start: path.start, glass: tubes[3], pages: pages.slice(2) };
    this.embers = new Embers(birthplaces, this.uniforms, quality, random);
    this.smoke = new Smoke(this.uniforms, quality.tier, random);
    this.sparks = new LensSparks(this.uniforms, quality.tier, random);
    this.add(this.embers, this.smoke, this.sparks);
  }

  update({ t, velocity, presence, river, sparks }: Moment, camera: THREE.PerspectiveCamera) {
    const { uTail, uHead, uFilmTime } = this.uniforms;
    uTail.value = river.tail;
    uHead.value = river.head;
    uFilmTime.value = t;
    this.embers.visible = this.smoke.visible = river.head > 0.004 && presence > 0.01;
    this.embers.update(velocity, camera.fov);
    this.sparks.update(sparks * presence);
  }
}
