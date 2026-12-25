import * as THREE from 'three';
import { FILM } from '../../content/film';
import { CONDENSED, drawnTexture } from '../../effects/drawn-texture';
import '../../shaders/chunks';
import vertexShader from '../../shaders/uv.vert.glsl?raw';
import fragmentShader from './screen.frag.glsl?raw';

const [WIDTH, HEIGHT] = [2048, 1024];

/** The projected picture: worn film on which the title burns in from the middle. */
export class CinemaScreen extends THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  /** white letters on black */
  readonly titles: THREE.Texture;

  constructor(width: number, height: number) {
    const titles = drawTitles();
    super(
      new THREE.PlaneGeometry(width, height),
      new THREE.ShaderMaterial({
        uniforms: {
          uTitles: { value: titles },
          uIntensity: { value: 0 },
          uBurn: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader,
        fragmentShader,
      }),
    );
    this.titles = titles;
  }

  update(level: number, burn: number, time: number) {
    const { uIntensity, uBurn, uTime } = this.material.uniforms;
    uIntensity.value = level;
    uBurn.value = burn;
    uTime.value = time;
  }
}

function drawTitles() {
  const texture = drawnTexture({
    width: WIDTH,
    height: HEIGHT,
    font: `850 452px ${CONDENSED}`,
    letters: FILM.screen.join(''),
    draw(context) {
      context.fillStyle = '#000';
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.fillStyle = '#fff';
      context.textAlign = 'center';
      context.font = `850 452px ${CONDENSED}`;
      context.letterSpacing = '4px';
      FILM.screen.forEach((line, i) => context.fillText(line, WIDTH / 2, 452 + i * 354));
      context.font = `500 74px ${CONDENSED}`;
      context.letterSpacing = '17px';
      context.fillText(FILM.title.toUpperCase(), WIDTH / 2 + 8, 930);
    },
  });
  texture.anisotropy = 8;
  return texture;
}
