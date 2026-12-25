import type { Drawing } from './drawing';
import { curve, linesOf, PARTS, type ChalkLine, type LineStyle } from './line-art';
import { drawingSpace, type Pixel } from './painting';

/** Both birds climb a little on the board. */
const TILT = 0.22;

const WHITE_BIRD: Pixel = [545, 312];
const WHITE_WING: LineStyle = { part: PARTS.NEAR_WING, joint: [0, -0.005] };
const WHITE_STROKES = [
  curve([
    628, 300, 617, 296, 612, 291, 605, 286, 597, 284, 588, 286, 580, 291, 574, 298, 568, 304, 561,
    305,
  ]),
  curve(
    [
      561, 305, 556, 296, 550, 289, 540, 282, 525, 277, 510, 270, 497, 261, 485, 250, 477, 238, 473,
      231,
    ],
    WHITE_WING,
  ),
  curve([473, 231, 470, 238, 472, 250, 478, 262], WHITE_WING),
  curve([467, 257, 468, 266, 474, 277, 481, 287], WHITE_WING),
  curve([473, 286, 476, 296, 484, 303, 497, 306], WHITE_WING),
  curve([484, 309, 492, 317, 499, 322, 510, 329, 525, 333], WHITE_WING),
  curve([467, 257, 480, 266, 492, 277, 502, 286], WHITE_WING),
  curve([473, 286, 485, 294, 505, 302], WHITE_WING),
  curve([486, 310, 495, 317, 515, 319], WHITE_WING),
  curve([562, 308, 548, 320, 530, 332, 515, 342, 500, 348, 480, 350, 456, 348]),
  curve([456, 348, 461, 356, 468, 361, 490, 359]),
  curve([468, 361, 458, 366, 464, 372, 475, 376, 485, 373, 493, 367]),
  curve([482, 374, 479, 381, 484, 385, 495, 380, 505, 371, 514, 363]),
  curve([
    514, 363, 530, 363, 548, 362, 565, 357, 580, 348, 590, 335, 597, 323, 603, 313, 612, 304, 628,
    300,
  ]),
  curve([600, 298, 597, 295, 594, 298, 597, 301, 600, 298]),
];

const YELLOW_BIRD: Pixel = [872, 388];
const YELLOW = { isYellow: true };
const YELLOW_WING = { isYellow: true, part: PARTS.NEAR_WING };
const YELLOW_STROKES = [
  curve([933, 370, 923, 366, 919, 361, 912, 359, 904, 361, 898, 366, 893, 373, 888, 377], YELLOW),
  curve(
    [888, 377, 884, 373, 880, 367, 873, 361, 865, 359, 850, 355, 838, 351, 828, 345, 818, 336],
    YELLOW_WING,
  ),
  curve([818, 336, 815, 340, 816, 346, 821, 354], YELLOW_WING),
  curve([817, 354, 819, 361, 827, 370], YELLOW_WING),
  curve([825, 371, 828, 376, 836, 381], YELLOW_WING),
  curve([832, 381, 836, 387, 843, 392, 852, 396, 862, 398], YELLOW_WING),
  curve([821, 354, 828, 360, 843, 366], YELLOW_WING),
  curve([827, 370, 836, 372, 848, 374], YELLOW_WING),
  curve([836, 381, 843, 381, 851, 380], YELLOW_WING),
  curve([843, 388, 850, 388, 858, 387], YELLOW_WING),
  curve([876, 389, 868, 394, 860, 399, 850, 405, 840, 408, 825, 409, 809, 408], YELLOW),
  curve([809, 408, 813, 413, 818, 417, 836, 415], YELLOW),
  curve([818, 418, 814, 421, 817, 425, 824, 426, 831, 423, 838, 420], YELLOW),
  curve([826, 426, 825, 431, 831, 433, 838, 430, 846, 423, 852, 417], YELLOW),
  curve(
    [
      852, 417, 865, 418, 878, 417, 890, 412, 900, 406, 907, 397, 911, 388, 915, 380, 922, 374, 933,
      370,
    ],
    YELLOW,
  ),
  curve([914, 370, 912, 368, 910, 370, 912, 372, 914, 370], YELLOW),
];

export const drawWhiteBird = (): Drawing => ({
  center: WHITE_BIRD,
  tilt: TILT,
  isYellow: false,
  lines: withFarWing(linesOf(WHITE_STROKES, drawingSpace(WHITE_BIRD, TILT))),
  smears: [
    [478, 245, 520, 320, 48],
    [470, 362, 612, 302, 48],
  ],
});

export const drawYellowBird = (): Drawing => ({
  center: YELLOW_BIRD,
  tilt: TILT,
  isYellow: true,
  lines: withFarWing(linesOf(YELLOW_STROKES, drawingSpace(YELLOW_BIRD, TILT))),
  smears: [
    [828, 350, 862, 395, 35],
    [820, 415, 915, 375, 35],
  ],
});

/** The painting shows one wing. The other one unfolds when the bird takes off. */
const withFarWing = (lines: ChalkLine[]) => [
  ...lines,
  ...lines
    .filter(({ part }) => part === PARTS.NEAR_WING)
    .map((line) => ({ ...line, part: PARTS.FAR_WING, isAdded: true, weight: 0.9 })),
];
