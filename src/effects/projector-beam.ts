import * as THREE from 'three';
import '../shaders/chunks';
import vertexShader from '../shaders/position.vert.glsl?raw';
import fragmentShader from '../shaders/projector-beam.frag.glsl?raw';
import { ADDITIVE } from './blending';

/** Ends the beam just short of the screen, otherwise the two surfaces flicker. */
const SHORT_OF_SCREEN = 0.994;

interface ProjectorBeamOptions {
  lens: THREE.Vector3;
  /** middle of the screen, which stands parallel to the XY plane of the set */
  screen: THREE.Vector3;
  width: number;
  height: number;
  /** the film frame: dark letters cut dark streaks through the haze */
  frame: THREE.Texture;
  color: THREE.ColorRepresentation;
  intensity: number;
  steps: number;
}

/** The beam of a film projector, ray-marched through the pyramid between lens and screen. */
export class ProjectorBeam extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  private readonly intensity: number;

  constructor(options: ProjectorBeamOptions) {
    const { lens, screen, width, height, frame, color, intensity, steps } = options;
    const facing = Math.sign(screen.z - lens.z) || 1;
    const depth = Math.abs(screen.z - lens.z);
    // the picture as seen from the lens, at one metre: middle in xy, half size in zw
    const picture = new THREE.Vector4(
      ((screen.x - lens.x) * facing) / depth,
      (screen.y - lens.y) / depth,
      width / 2 / depth,
      height / 2 / depth,
    );
    super(
      pyramidGeometry(picture, depth * SHORT_OF_SCREEN),
      new THREE.ShaderMaterial({
        ...ADDITIVE,
        defines: { STEPS: steps },
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: 0 },
          uTime: { value: 0 },
          uFrame: { value: frame },
          uFrameLevel: { value: 0 },
          uMirrored: { value: facing > 0 },
          uCamera: { value: new THREE.Vector3() },
          uPicture: { value: picture },
          uDepth: { value: depth },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.intensity = intensity;
    this.position.copy(lens);
    if (facing < 0) this.rotation.y = Math.PI;
    this.renderOrder = 5;
    this.frustumCulled = false;
  }

  /** `frameLevel` is how much of the film frame shows in the beam, 0..1. */
  update(level: number, time: number, frameLevel: number) {
    const { uniforms } = this.material;
    uniforms.uIntensity.value = level * this.intensity;
    uniforms.uTime.value = time;
    uniforms.uFrameLevel.value = frameLevel;
    this.visible = level > 0.004;
  }

  override onBeforeRender(
    _renderer: THREE.WebGLRenderer,
    _scene: THREE.Scene,
    camera: THREE.Camera,
  ) {
    const eye = this.material.uniforms.uCamera.value as THREE.Vector3;
    this.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
    this.material.uniformsNeedUpdate = true;
  }
}

/**
 * Four sides from the lens and a flat cap at the screen. The triangles face inwards: only the far
 * side of the beam is drawn, once per ray, from outside and from inside alike.
 */
function pyramidGeometry(picture: THREE.Vector4, depth: number) {
  const corner = (x: number, y: number) =>
    new THREE.Vector3(picture.x + x * picture.z, picture.y + y * picture.w, 1).multiplyScalar(
      depth,
    );
  const tip = new THREE.Vector3();
  const [a, b, c, d] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  const sides = [tip, a, b, tip, b, c, tip, c, d, tip, d, a];
  const cap = [a, c, b, a, d, c];
  return new THREE.BufferGeometry().setFromPoints([...sides, ...cap]);
}
