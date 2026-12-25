import * as THREE from 'three';
import type { SceneContext } from '../../../engine/types';
import { FEW_COVERS, TAXI_COVER } from './choose-covers';
import { CoverAtlas } from './cover-atlas';
import { meanColorOf } from './mean-color';
import { listCovers, loadCovers, loadLargeCover } from './youtube';

/**
 * The covers of the videos on the wall. They arrive while the film is running, the scene does not
 * wait for them.
 */
export class Covers {
  /** how many different covers the wall has to show, whether they are here or not */
  count = FEW_COVERS.length;
  /** set once the cover that fills the wall has arrived */
  largeMeanColor?: THREE.Color;
  readonly atlas: CoverAtlas;
  /** the cover that fills the wall */
  readonly large = new THREE.Texture();

  private readonly arrived: { place: number; image: HTMLImageElement }[] = [];
  private readonly closing = new AbortController();
  private readonly perFrame: number;

  constructor({ renderer, quality: { tier } }: SceneContext) {
    this.atlas = new CoverAtlas(renderer, tier);
    this.perFrame = tier === 'low' ? 1 : 2;
    this.large.colorSpace = THREE.SRGBColorSpace;
    this.large.flipY = false;
    this.large.anisotropy = 4;
    void this.loadLarge(renderer);
    void this.loadAll();
  }

  /** Takes in a few covers per frame. All at once would stop the film. */
  update() {
    for (const { place, image } of this.arrived.splice(0, this.perFrame)) {
      this.atlas.add(place, image);
    }
  }

  dispose() {
    this.closing.abort();
  }

  private async loadAll() {
    const ids = await listCovers(this.atlas.places);
    this.count = ids.length;
    await loadCovers(ids, this.closing.signal, (place, image) =>
      this.arrived.push({ place, image }),
    );
  }

  /** Without this one the wall keeps its many covers. */
  private async loadLarge(renderer: THREE.WebGLRenderer) {
    const image = await loadLargeCover(TAXI_COVER);
    if (!image || this.closing.signal.aborted) return;
    this.large.image = image;
    this.large.needsUpdate = true;
    // now, not in the middle of the frame that shows it first
    renderer.initTexture(this.large);
    this.largeMeanColor = meanColorOf(image);
  }
}
