import { FILM } from '../../../content/film';
import { CONDENSED, drawnTexture } from '../../../effects/drawn-texture';
import type { Quality } from '../../../engine/types';
import type { Chair } from '../layout';

/** Lines of a name plate. All measures are millimetres on the cloth, 0 is its middle. */
const LINES = [
  { baseline: -36, size: 104, weight: 800, bridge: 5.5 },
  { baseline: 44, size: 104, weight: 800, bridge: 5.5 },
  { baseline: 96, size: 54, weight: 750, bridge: 0 },
];
type Line = (typeof LINES)[number];

const LETTER_SPACING = 3.4;
/** The inside of these letters would fall out of a real stencil. A bridge holds it. */
const LETTERS_WITH_BRIDGE = 'ABDOPQR';
/** share of the cloth that a line may fill */
const LINE_WIDTH = 0.8;

/** Stencilled names in white on black, three rows of three on one sheet. */
export function drawNames(chairs: Chair[], tier: Quality['tier']) {
  const width = tier === 'low' ? 1024 : 2048;
  const height = width / 2;
  const cell = { width: width / 3, height: height / 3 };
  const texture = drawnTexture({
    width,
    height,
    font: `800 100px ${CONDENSED}`,
    letters: FILM.chairs.flat().join(''),
    draw(context) {
      context.resetTransform();
      context.fillStyle = '#000';
      context.fillRect(0, 0, width, height);
      FILM.chairs.forEach((words, i) => {
        const { back } = chairs[i];
        const cloth = { width: back.width * 1000, height: back.height * 1000 };
        context.setTransform(
          cell.width / cloth.width,
          0,
          0,
          cell.height / cloth.height,
          cell.width * ((i % 3) + 0.5),
          cell.height * (Math.floor(i / 3) + 0.5),
        );
        words.forEach((text, line) =>
          drawLine(context, text, LINES[line], cloth.width * LINE_WIDTH),
        );
      });
    },
  });
  texture.anisotropy = 8;
  return texture;
}

function drawLine(
  context: CanvasRenderingContext2D,
  text: string,
  { baseline, size, weight, bridge }: Line,
  maxWidth: number,
) {
  context.font = `${weight} ${size}px ${CONDENSED}`;
  const letters = Array.from(text);
  const widths = letters.map((letter) => context.measureText(letter).width);
  const width =
    widths.reduce((sum, letterWidth) => sum + letterWidth, 0) +
    LETTER_SPACING * (letters.length - 1);
  context.save();
  context.scale(Math.min(1, maxWidth / width), 1);
  let x = -width / 2;
  letters.forEach((letter, i) => {
    context.fillStyle = '#fff';
    context.fillText(letter, x, baseline);
    if (bridge && LETTERS_WITH_BRIDGE.includes(letter)) {
      const middle = x + widths[i] * (letter === 'A' ? 0.5 : 0.54);
      context.fillStyle = '#000';
      context.fillRect(middle - bridge / 2, baseline - size * 0.8, bridge, size * 0.86);
    }
    x += widths[i] + LETTER_SPACING;
  });
  context.restore();
}
