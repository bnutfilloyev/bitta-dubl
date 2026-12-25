import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { lerp } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import { goldOnDial } from '../daylight';
import fullScreenVertex from '../full-screen.vert.glsl?raw';
import { CATCHES_AT, thawedAt } from '../lanterns/schedule';
import type { Moment } from '../moment';
import { OffscreenPass } from '../offscreen-pass';
import fragmentShader from './dial.frag.glsl?raw';
import vertexShader from './dial.vert.glsl?raw';
import frostFragment from './frost.frag.glsl?raw';

/** The glare of the sun does not leave the glass. */
const LONGEST_WAY_TO_SUN = 1.95;

/** The frosted dial with the sun behind it and one broken pane. */
export class Dial extends THREE.Group {
  private readonly frost: OffscreenPass;
  private readonly glass: THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial>;
  private readonly coldHalo = new Glow(new THREE.Vector3(0, 0, 0.5), 8, '#7fc6dc', 0.055);
  private readonly goldHalo = new Glow(new THREE.Vector3(0, 0, 0.7), 12, '#ff9a30', 0.1);
  /** where the eye sees the sun, from the middle of the dial */
  private readonly sunSpot = new THREE.Vector2();

  constructor(
    { renderer, anchors, info, quality }: SceneContext,
    private readonly sunPosition: THREE.Vector3,
  ) {
    super();
    const radius = info.extra.dial_radius as number;
    this.frost = growFrost(renderer, radius, quality.tier === 'low' ? 512 : 1024);
    this.glass = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 96),
      new THREE.ShaderMaterial({
        uniforms: {
          uFrost: { value: this.frost.texture },
          uSunSpot: { value: this.sunSpot },
          uGoldRadius: { value: 0 },
          uThawed: { value: 0 },
          uLevel: { value: 0 },
          uDaylight: { value: 1 },
          uDusk: { value: 0 },
          uFilmTime: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.position.copy(anchors.dial);
    this.add(this.glass, this.coldHalo, this.goldHalo);
  }

  update({ t, power, presence, airLevel, day, dusk, gold, eye }: Moment) {
    this.followSun(eye);
    const { uniforms } = this.glass.material;
    uniforms.uGoldRadius.value = goldOnDial(t);
    uniforms.uThawed.value = thawedAt(t) / CATCHES_AT.length;
    uniforms.uLevel.value = power * 0.95;
    uniforms.uDaylight.value = lerp(day, 1.15, gold);
    uniforms.uDusk.value = dusk;
    uniforms.uFilmTime.value = t;
    this.coldHalo.update(airLevel * day * (1 - gold));
    this.goldHalo.update(presence * gold);
  }

  override dispose() {
    super.dispose();
    this.frost.dispose();
  }

  private followSun(eye: THREE.Vector3) {
    const { position, sunPosition: sun, sunSpot, coldHalo, goldHalo } = this;
    const share = (position.z - eye.z) / (sun.z - eye.z);
    sunSpot
      .set(lerp(eye.x, sun.x, share) - position.x, lerp(eye.y, sun.y, share) - position.y)
      .clampLength(0, LONGEST_WAY_TO_SUN);
    for (const halo of [coldHalo, goldHalo]) {
      halo.position.set(sunSpot.x, sunSpot.y, halo.position.z);
    }
  }
}

/** The ice does not change, so it is painted once. */
function growFrost(renderer: THREE.WebGLRenderer, radius: number, size: number) {
  const target = new THREE.WebGLRenderTarget(size, size, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: 4,
  });
  const frost = new OffscreenPass(
    renderer,
    target,
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { uRadius: { value: radius } },
        vertexShader: fullScreenVertex,
        fragmentShader: frostFragment,
      }),
    ),
  );
  frost.render();
  return frost;
}
