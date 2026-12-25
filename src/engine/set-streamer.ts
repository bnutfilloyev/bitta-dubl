import * as THREE from 'three';
import { loadSet, loadTexture } from './baked-set';
import { ExtraFiles } from './extra-files';
import { download, isMissing, isOffline, setUrl } from './files';
import { disposeGroup, type GpuWarmup } from './gpu';
import { placeOnRing } from './ring';
import { createSceneUniforms, type SceneUniforms } from './scene-uniforms';
import { sleep } from './sleep';
import type { CameraKey, Quality, SceneDef, SceneRuntime } from './types';

const MAX_FAILURES = 6;
/** After so many failures a set is shown without the extra files that do not arrive. */
const FAILURES_FOR_EXTRAS = 3;

/** Gives the browser a moment for the visitor between two long pieces of work. */
const breathe = () => sleep(0);

/** A place on the ring with its scene, loaded or not. */
export interface Slot {
  def: SceneDef;
  seat: number;
  /** where the scene starts and ends on the film, in screens */
  start: number;
  end: number;
  group: THREE.Group;
  uniforms: SceneUniforms;
  state: 'idle' | 'loading' | 'ready' | 'failed';
  /** the camera move from set.json, known once the set has been loaded */
  bakedCamera?: CameraKey[];
  runtime?: SceneRuntime;
  /** 0..1, the lamps come up when a set arrives late */
  warmth: number;
  failures: number;
}

export interface StreamerHost {
  readonly quality: Quality;
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly warmup: GpuWarmup;
  /** A set has brought its own camera move. */
  onCameraKnown(): void;
  /** The server no longer has a file of this version of the site. */
  onOutdated(): void;
}

export function createSlot(def: SceneDef, seat: number, start: number): Slot {
  const group = new THREE.Group();
  placeOnRing(group, seat);
  group.updateMatrixWorld(true);
  group.visible = false;
  return {
    def,
    seat,
    start,
    end: start + def.length,
    group,
    uniforms: createSceneUniforms(group),
    state: 'idle',
    warmth: 0,
    failures: 0,
  };
}

/** Keeps the sets around the camera in memory and frees the others. */
export class SetStreamer {
  private lastTarget = -1;

  constructor(
    private readonly slots: readonly Slot[],
    private readonly host: StreamerHost,
  ) {}

  /** Loads what comes next. `nearest` is the slot at a position on the film. */
  loadAhead(position: number, target: number, nearest: (position: number) => Slot) {
    const settled = target === this.lastTarget;
    this.lastTarget = target;
    let wanted: number[];
    if (Math.abs(target - position) > 1.5) {
      // the visitor races through the film: wait until it is clear where they stop
      wanted = settled ? [nearest(target).seat] : [];
    } else {
      const current = nearest(position).seat;
      const backwards = target < position - 0.01;
      const order = this.isSmall ? [0, backwards ? -1 : 1] : [0, 1, -1, 2];
      wanted = order.map((step) => current + step);
    }
    for (const seat of wanted) {
      void this.load(seat);
      // one at a time, so that the set on screen gets the whole connection
      if (this.slots[seat]?.state === 'loading') break;
    }
  }

  /** Frees the sets that are out of reach. A phone browser closes a tab that takes too much. */
  freeFar(seat: number) {
    const reach = this.isSmall ? 1 : this.host.quality.tier === 'high' ? 3 : 2;
    this.free((slot) => Math.abs(slot.seat - seat) > reach);
  }

  freeAll() {
    this.free(() => true);
  }

  async load(seat: number) {
    if (this.slots[seat]?.state !== 'idle') return;
    const slot = this.slots[seat];
    slot.state = 'loading';
    try {
      await this.build(slot);
      slot.state = 'ready';
      slot.failures = 0;
    } catch (error) {
      console.warn(`Set "${slot.def.id}" did not load`, error);
      this.unload(slot);
      this.retryLater(slot, error);
    }
  }

  private async build(slot: Slot) {
    const { def, group, uniforms } = slot;
    const { quality, renderer, camera, warmup } = this.host;
    const set = await loadSet(def.id, uniforms, quality.textureSuffix);
    await breathe();
    group.add(set.root);
    const extras = new ExtraFiles();
    slot.runtime = def.setup({
      group,
      nodes: set.nodes,
      unlitNodes: set.unlitNodes,
      anchors: set.anchors,
      info: set.info,
      quality,
      uniforms,
      renderer,
      camera,
      loadTexture: (name) => extras.add(loadTexture(def.id, name, quality.textureSuffix)),
      loadBuffer: (file) =>
        extras.add(download(setUrl(def.id, file)).then((content) => content.arrayBuffer())),
    });
    slot.bakedCamera = set.info.camera;
    this.host.onCameraKnown();
    await extras.arrive(slot.failures < FAILURES_FOR_EXTRAS);
    await breathe();
    await warmup.prepare(group);
  }

  private free(isFar: (slot: Slot) => boolean) {
    for (const slot of this.slots) if (slot.state === 'ready' && isFar(slot)) this.unload(slot);
  }

  private unload(slot: Slot) {
    slot.runtime?.dispose?.();
    slot.runtime = undefined;
    disposeGroup(slot.group);
    slot.group.visible = false;
    slot.warmth = 0;
    slot.state = 'idle';
  }

  /** A broken connection is retried for as long as it takes, a broken file only a few times. */
  private retryLater(slot: Slot, error: unknown) {
    if (isMissing(error)) this.host.onOutdated();
    slot.state = 'failed';
    slot.failures = Math.min(slot.failures + 1, isOffline(error) ? MAX_FAILURES - 1 : MAX_FAILURES);
    if (slot.failures === MAX_FAILURES) return;
    setTimeout(() => {
      if (slot.state === 'failed') slot.state = 'idle';
    }, 4000 * slot.failures);
  }

  private get isSmall() {
    const { touch, tier } = this.host.quality;
    return touch || tier === 'low';
  }
}

/** True when a set has failed so often that waiting for it makes no sense. */
export const isLost = (slot: Slot) => slot.state === 'failed' && slot.failures >= MAX_FAILURES;
