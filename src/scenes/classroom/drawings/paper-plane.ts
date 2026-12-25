import type { Drawing } from './drawing';
import { polyline } from './line-art';
import { drawingSpace, type Pixel } from './painting';

const CENTER: Pixel = [680, 405];
const TILT = 0.515;
const place = drawingSpace(CENTER, TILT);

const NOSE = place(742, 365);
const FAR_TIP = place(597, 405, -0.17);
const FAR_FOLD = place(628, 418, -0.02);
const NEAR_FOLD = place(641, 425, 0.02);
const NEAR_TIP = place(676, 453, 0.17);
const KEEL = place(632, 450);
const KEEL_FOLD = place(650, 437);

export const drawPaperPlane = (): Drawing => ({
  center: CENTER,
  tilt: TILT,
  isYellow: false,
  lines: [
    ...polyline([NOSE, FAR_TIP, FAR_FOLD, NOSE]),
    ...polyline([FAR_FOLD, KEEL, NEAR_FOLD]),
    ...polyline([NOSE, NEAR_FOLD, NEAR_TIP, NOSE]),
    ...polyline([KEEL, KEEL_FOLD]),
  ],
  smears: [[612, 412, 725, 378, 64]],
});
