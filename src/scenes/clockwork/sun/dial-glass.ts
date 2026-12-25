import { CONDENSED, drawnTexture } from '../../../effects/drawn-texture';

/** Side of the square around the dial that the sun mask shows, in metres. */
export const MASK_SIZE = 5.2;
const PIXELS = 512;
const FONT = `800 60px ${CONDENSED}`;
const HOUR = Math.PI / 6;

/** How much light the dial lets through: frosted glass, black glazing bars, mirrored numerals. */
export const dialGlass = () =>
  drawnTexture({
    width: PIXELS,
    height: PIXELS,
    font: FONT,
    letters: '0123456789',
    draw: drawDial,
  });

function drawDial(context: CanvasRenderingContext2D) {
  context.resetTransform();
  context.fillStyle = '#000';
  context.fillRect(0, 0, PIXELS, PIXELS);
  // from here on in metres from the middle of the dial, y points down
  context.translate(PIXELS / 2, PIXELS / 2);
  context.scale(PIXELS / MASK_SIZE, PIXELS / MASK_SIZE);
  drawGlass(context);
  drawBars(context);
  drawNumerals(context);
}

function drawGlass(context: CanvasRenderingContext2D) {
  const frost = context.createRadialGradient(0, 0, 0.2, 0, 0, 2.46);
  frost.addColorStop(0, '#dedede');
  frost.addColorStop(1, '#a4a4a4');
  context.fillStyle = frost;
  context.beginPath();
  context.arc(0, 0, 2.45, 0, Math.PI * 2);
  context.fill();
  // the hole in the broken pane
  context.fillStyle = '#fff';
  context.beginPath();
  context.ellipse(1.02, -1.86, 0.3, 0.26, 0.6, 0, Math.PI * 2);
  context.fill();
}

function drawBars(context: CanvasRenderingContext2D) {
  context.strokeStyle = '#000';
  context.lineWidth = 0.06;
  context.beginPath();
  context.arc(0, 0, 1.81, 0, Math.PI * 2);
  context.stroke();

  const spoke = (angle: number, from: number, width: number) => {
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(from * Math.cos(angle), from * Math.sin(angle));
    context.lineTo(2.46 * Math.cos(angle), 2.46 * Math.sin(angle));
    context.stroke();
  };
  for (let minute = 0; minute < 60; minute++) {
    const isHour = minute % 5 === 0;
    spoke((minute * HOUR) / 5, isHour ? 2.3 : 2.36, isHour ? 0.03 : 0.02);
  }
  for (let hour = 0; hour < 12; hour++) spoke((hour + 0.5) * HOUR, 1.81, 0.03);
}

function drawNumerals(context: CanvasRenderingContext2D) {
  context.fillStyle = '#000';
  context.font = FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (let hour = 1; hour <= 12; hour++) {
    const angle = Math.PI / 2 + hour * HOUR;
    context.save();
    context.translate(2.09 * Math.cos(angle), -2.09 * Math.sin(angle));
    // the clock is seen from behind, and one pixel of the font is a centimetre
    context.scale(-0.01, 0.01);
    context.fillText(String(hour), 0, 3);
    context.restore();
  }
}
