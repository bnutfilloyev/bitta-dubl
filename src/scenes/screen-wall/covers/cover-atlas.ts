import * as THREE from 'three';
import type { Quality } from '../../../engine/types';
import { meanColorOf } from './mean-color';

const LARGE = { coverWidth: 320, atlasWidth: 4096, places: 132 };
const SMALL = { coverWidth: 160, atlasWidth: 2048, places: 128 };

/** All covers side by side in one texture, so that the whole wall is one draw call. */
export class CoverAtlas {
  /** how many covers fit in */
  readonly places: number;
  readonly texture: THREE.DataTexture;
  /** number of columns, then width and height of one cover as shares of the atlas */
  readonly grid: THREE.Vector3;

  private readonly columns: number;
  private readonly canvas = document.createElement('canvas');
  private readonly context: CanvasRenderingContext2D;
  private readonly cover = new THREE.CanvasTexture(this.canvas);
  private readonly corner = new THREE.Vector2();
  private readonly meanColors: (THREE.Color | undefined)[] = [];

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    tier: Quality['tier'],
  ) {
    const { coverWidth, atlasWidth, places } = tier === 'low' ? SMALL : LARGE;
    const atlasHeight = atlasWidth / 2;
    this.places = places;
    this.columns = Math.floor(atlasWidth / coverWidth);
    this.canvas.width = coverWidth;
    this.canvas.height = (coverWidth * 9) / 16;
    // keeps the canvas in main memory, where it is read for the mean colour and for the copy
    this.context = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.grid = new THREE.Vector3(
      this.columns,
      coverWidth / atlasWidth,
      this.canvas.height / atlasHeight,
    );
    this.texture = emptyTexture(atlasWidth, atlasHeight);
  }

  /** Copies a cover to its place on the graphics card. */
  add(place: number, image: HTMLImageElement) {
    const { width, height } = this.canvas;
    this.context.drawImage(image, 0, 0, width, height);
    this.corner.set((place % this.columns) * width, Math.floor(place / this.columns) * height);
    this.renderer.copyTextureToTexture(this.cover, this.texture, null, this.corner);
    this.meanColors[place] = meanColorOf(this.canvas);
  }

  /** Undefined until the cover has arrived. */
  meanColor(place: number) {
    return this.meanColors[place];
  }
}

function emptyTexture(width: number, height: number) {
  const texture = new THREE.DataTexture(null, width, height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  // three.js then only reserves the memory and does not fill it
  texture.source.dataReady = false;
  texture.needsUpdate = true;
  return texture;
}
