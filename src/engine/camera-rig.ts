import * as THREE from 'three';
import { approach, clamp, lerp } from './math';
import type { CameraPose } from './ring';
import type { PictureShift } from './types';

const FILM_ASPECT = 16 / 9;

/** Puts the camera where the film wants it and adds what depends on the visitor's screen. */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.05, 420);
  /** pointer position, -1..1, smoothed */
  readonly pointer = new THREE.Vector2();
  /** 0..1, how much room a caption card needs at the bottom of an upright screen */
  cardRoom = 0;
  private readonly pointerTarget = new THREE.Vector2();
  private cardShift = 0;

  constructor() {
    addEventListener(
      'pointermove',
      (event) => {
        this.pointerTarget.set(
          (event.clientX / innerWidth) * 2 - 1,
          (event.clientY / innerHeight) * 2 - 1,
        );
      },
      { passive: true },
    );
  }

  followPointer(dt: number) {
    this.pointer.lerp(this.pointerTarget, approach(3, dt));
  }

  /** Looks at the target, with a little parallax from the pointer and a hand-held breath. */
  moveTo({ position, target }: CameraPose, time: number, reducedMotion: boolean) {
    const { camera } = this;
    camera.position.copy(position);
    if (!reducedMotion) {
      const forward = target.clone().sub(position);
      const reach = Math.min(0.35, forward.length() * 0.035);
      const right = forward.normalize().cross(camera.up).normalize();
      camera.position.addScaledVector(right, this.pointer.x * reach);
      camera.position.y += -this.pointer.y * reach * 0.55 + Math.sin(time * 0.7) * 0.006;
    }
    camera.lookAt(target);
  }

  /** Fits the shot to the shape of the screen. Without `shift` it makes room for a card. */
  frame(fov: number, dt: number, shift?: PictureShift) {
    const { camera } = this;
    const upright = camera.aspect < 1;
    const wantedShift = upright ? this.cardRoom * shortScreenFactor() : 0;
    this.cardShift = lerp(this.cardShift, wantedShift, approach(3.2, dt));
    const [x, y] = shift ?? [0, 0.17 * this.cardShift];
    camera.setViewOffset(camera.aspect, 1, x * camera.aspect, y, camera.aspect, 1);

    // an upright screen would show a narrow slice, so it sees more from top to bottom
    const tangent = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    const widened = Math.max(tangent, (tangent * FILM_ASPECT * 0.56) / camera.aspect);
    camera.fov = Math.min(82, THREE.MathUtils.radToDeg(2 * Math.atan(widened)));
    // from high above, a near plane right at the lens leaves too little depth precision
    camera.near = Math.max(0.05, (camera.position.y - 8) * 0.05);
    camera.updateProjectionMatrix();
  }
}

/** Captions take more of a short phone screen than of a tall one. */
const shortScreenFactor = () => clamp(844 / innerHeight, 1, 1.4) ** 1.5;
