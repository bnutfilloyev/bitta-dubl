import { FILM } from '../../../content/film';
import { CONDENSED, drawnTexture } from '../../../effects/drawn-texture';

const FONT = `640 122px ${CONDENSED}`;
const WIDTH = 1024;
const ROW_HEIGHT = 128;

/** One row per monitor: letters in the red channel, a soft shade behind them in the green one. */
export function drawCaptions() {
  const captions = FILM.monitors;
  const height = ROW_HEIGHT * captions.length;
  const texture = drawnTexture({
    width: WIDTH,
    height,
    font: FONT,
    letters: captions.join(''),
    draw(context) {
      context.globalCompositeOperation = 'source-over';
      context.fillStyle = '#000';
      context.fillRect(0, 0, WIDTH, height);
      context.globalCompositeOperation = 'lighter';
      context.font = FONT;
      context.letterSpacing = '3px';
      context.textAlign = 'center';
      context.lineWidth = 16;
      context.strokeStyle = '#0f0';
      context.fillStyle = '#f00';
      captions.forEach((caption, row) => drawCaption(context, caption, row));
    },
  });
  texture.anisotropy = 4;
  return texture;
}

function drawCaption(context: CanvasRenderingContext2D, caption: string, row: number) {
  const fit = Math.min(1, 940 / context.measureText(caption).width);
  context.save();
  context.translate(WIDTH / 2, row * ROW_HEIGHT + 100);
  context.scale(fit, fit);
  // Safari does not know canvas filters, there the shade has a hard edge
  context.filter = 'blur(5px)';
  context.strokeText(caption, 0, 0);
  context.filter = 'none';
  context.fillText(caption, 0, 0);
  context.restore();
}
