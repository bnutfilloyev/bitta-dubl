import * as THREE from 'three';

/** The condensed typeface of the film. */
export const CONDENSED = '"Sofia Sans Extra Condensed Variable"';

interface Drawing {
  width: number;
  height: number;
  /** CSS font that has to be loaded, with the letters that are needed from it */
  font: string;
  letters: string;
  draw: (context: CanvasRenderingContext2D) => void;
}

/** Draws light levels on a canvas for a shader to read, and once more when the font has arrived. */
export function drawnTexture({ width, height, font, letters, draw }: Drawing) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  const redraw = () => {
    draw(context);
    texture.needsUpdate = true;
  };
  redraw();
  void document.fonts.load(font, letters).then(redraw);
  return texture;
}
