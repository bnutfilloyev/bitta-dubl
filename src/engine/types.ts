import type * as THREE from 'three';
import type { BakedSurface } from './baked-surface';
import type { SceneUniforms } from './scene-uniforms';

export type Vec3 = [x: number, y: number, z: number];

/** A camera key in set space, as Blender sees it: x to the right, y into the set, z up. */
export interface CameraKey {
  /** 0..1 inside the scene */
  t: number;
  pos: Vec3;
  look: Vec3;
  fov: number;
}

/** Colour grade of a scene. */
export interface Grade {
  saturation: number;
  contrast: number;
  /** added to the shadows */
  lift: Vec3;
  /** multiplies the whole range */
  gain: Vec3;
  bloom: number;
  grain: number;
  vignette: number;
}

export interface Quality {
  tier: 'high' | 'mid' | 'low';
  pixelRatio: number;
  /** picks the size of the baked textures: full, half ('_m') or quarter ('_s') */
  textureSuffix: '' | '_m' | '_s';
  msaa: number;
  /** share of the particles that are drawn */
  particles: number;
  touch: boolean;
  reducedMotion: boolean;
}

/** set.json, written by the Blender export next to the baked files. */
export interface SetInfo {
  camera: CameraKey[];
  /** named points of the set, in Blender axes */
  anchors: Record<string, Vec3>;
  /** `range` is the light that is white in the texture of a part. Without it nothing was baked. */
  nodes: Record<string, { range?: number; pivot?: Vec3 }>;
  /** whatever else the scene code needs from its Blender script */
  extra: Record<string, unknown>;
}

/** One baked part of a set. Parts named dyn_* turn or move around their own pivot. */
export interface SetNode extends THREE.Group {
  mesh: THREE.Mesh<THREE.BufferGeometry, BakedSurface>;
}

export interface SceneContext {
  /** set space in three.js axes: -z goes into the set, +z to the centre of the ring */
  group: THREE.Group;
  nodes: Record<string, SetNode>;
  /** Parts without baked light, such as glass and lamps. The scene brings their materials. */
  unlitNodes: Record<string, THREE.Group>;
  /** named points from the Blender script, in set space */
  anchors: Record<string, THREE.Vector3>;
  info: SetInfo;
  quality: Quality;
  uniforms: SceneUniforms;
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  /**
   * These two load one more file of this set. The set waits for it and for everything that hangs
   * on the promise. If the file does not arrive, the promise stays open and the whole set is loaded
   * again. After a few failures it is shown without the file, so `update` must not rely on it.
   *
   * A name with an ending ('shore.png') is a file that exists in one size only.
   */
  loadTexture(name: string): Promise<THREE.Texture>;
  loadBuffer(file: string): Promise<ArrayBuffer>;
}

export interface Frame {
  /** 0..1 inside the scene, follows the scroll in both directions */
  t: number;
  dt: number;
  time: number;
  /** signed scroll speed in screens per second */
  velocity: number;
  /** 0..1, how present the scene is while the camera arrives or leaves */
  presence: number;
}

export interface SceneRuntime {
  update(frame: Frame): void;
  /** What the button in a caption of this scene sets off. */
  action?(): void;
  dispose?(): void;
}

export interface SceneDef {
  /** names the baked files in public/sets/<id> and the chapter in content/chapters.ts */
  id: string;
  /** scroll length in screens */
  length: number;
  grade: Partial<Grade>;
  /** how bright the baked light is shown, 1 = as baked */
  exposure?: number;
  /** the camera move of the scene. Without it the film uses the one in set.json, from Blender */
  camera?: CameraKey[];
  /** another camera move for upright screens */
  uprightCamera?: CameraKey[];
  /** width / height below which a screen counts as upright, 1 if left out */
  uprightBelow?: number;
  setup(context: SceneContext): SceneRuntime;
}

/** Shift of the picture, as a share of the screen. */
export type PictureShift = [x: number, y: number];

/** The end of the film. It takes the camera over when the last set is left behind. */
export interface LastShot {
  /** in screens of scrolling */
  readonly length: number;
  readonly grade: Partial<Grade>;
  /** it can be shown */
  readonly ready: boolean;
  /** everything has arrived, also what is seen last */
  readonly complete: boolean;
  /** A lamp in the distance goes on, or off when the visitor scrolls back. */
  onLampStrike: () => void;
  /** The rail runs through the whole film, so it loads with the first set. */
  loadRail(): Promise<void>;
  load(): Promise<void>;
  /** Moves the camera and the light. `t` is 0..1 inside the shot. */
  update(t: number): { fov: number; shift: PictureShift };
  hide(): void;
}
