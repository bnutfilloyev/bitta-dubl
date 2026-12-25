import * as THREE from 'three';
import { instances } from '../../../effects/instances';
import type { SceneContext } from '../../../engine/types';
import '../chunks';
import { placeSun } from '../daylight';
import fullScreenVertex from '../full-screen.vert.glsl?raw';
import type { Moment } from '../moment';
import { OffscreenPass } from '../offscreen-pass';
import { dialGlass } from './dial-glass';
import dialFragment from './dial-glass.frag.glsl?raw';
import silhouetteFragment from './silhouette.frag.glsl?raw';
import silhouetteVertex from './silhouette.vert.glsl?raw';
import { KIND, silhouettes } from './silhouettes';

/**
 * The clock painted from the sun's point of view: where the mask is black, something stands in the
 * light. Its mip levels give soft penumbras. Shaders read it with `sunAt` from sunlight.glsl.
 */
export class SunMask {
  /** in set space */
  readonly sunPosition = new THREE.Vector3();
  readonly uniforms: Record<string, THREE.IUniform>;
  private readonly pass: OffscreenPass;
  private readonly pose = { uTurn: { value: 0 }, uSwing: { value: 0 } };

  constructor({ renderer, anchors, quality }: SceneContext) {
    const uSunPosition = { value: this.sunPosition };
    const size = quality.tier === 'low' ? 256 : 512;
    const target = new THREE.WebGLRenderTarget(size, size, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.pass = new OffscreenPass(
      renderer,
      target,
      dialMesh(),
      silhouetteMesh(anchors.pendulum, { uSunPosition, ...this.pose }),
    );
    this.uniforms = { uSunMask: { value: this.pass.texture }, uSunPosition };
  }

  update({ t, turn, swing, isInSight }: Moment) {
    placeSun(this.sunPosition, t);
    if (!isInSight) return;
    this.pose.uTurn.value = turn;
    this.pose.uSwing.value = swing;
    this.pass.render();
  }

  dispose() {
    this.pass.dispose();
  }
}

const dialMesh = () =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { uGlass: { value: dialGlass() } },
      vertexShader: fullScreenVertex,
      fragmentShader: dialFragment,
    }),
  );

function silhouetteMesh(pendulumPivot: THREE.Vector3, uniforms: Record<string, THREE.IUniform>) {
  const all = silhouettes(pendulumPivot);
  const geometry = instances(new THREE.PlaneGeometry(2, 2), {
    aKind: all.map(({ kind }) => [kind]),
    aPivot: all.map(({ pivot }) => pivot),
    aBox: all.map(({ halfSize, offset = [0, 0] }) => [...halfSize, ...offset]),
    aShape: all.map(({ shape = [0, 0, 0, 0] }) => shape),
    aRotation: all.map(({ rotation = [0, 0] }) => rotation),
  });
  const material = new THREE.ShaderMaterial({
    transparent: true,
    // multiplies: shadows add up without getting darker than black
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    defines: KIND,
    uniforms,
    vertexShader: silhouetteVertex,
    fragmentShader: silhouetteFragment,
  });
  return new THREE.Mesh(geometry, material);
}
