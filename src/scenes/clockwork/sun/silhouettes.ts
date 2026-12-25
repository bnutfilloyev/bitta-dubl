import type { Vector3 } from 'three';
import { GEARS, type Gear } from '../mechanism/gear-train';

/** The shaders get these numbers as defines. */
export const KIND = { WHEEL: 0, HAND: 1, PENDULUM: 2, BEAM: 3, RAILING: 4, DECK: 5 };

/** Something flat that stands in the light of the sun. Positions are in set space. */
interface Silhouette {
  kind: number;
  pivot: [x: number, y: number, z: number];
  /** the shader draws 4 % more, to leave room for soft edges */
  halfSize: [x: number, y: number];
  /** middle of the quad as seen from the pivot */
  offset?: [x: number, y: number];
  /** measures of the outline, in the order in which the function for its kind takes them */
  shape?: [number, number, number, number];
  /** angle at rest in radians, turns per turn of the minute hand */
  rotation?: [angle: number, rate: number];
}

/** Height of the bob above the floor. */
const BOB_Y = 1.58;
const POSTS = [-3.5, -2.3, -1.1, 0.1, 1.3, 2.5, 3.7];
const RAILING_Z = -6.72;
const FRAME_Z = -10.77;

/** What throws the shadows between the sun and the snow, each part at its true depth. */
export const silhouettes = (pendulumPivot: Vector3): Silhouette[] => [
  wheel(GEARS.minutePinion, -10.5, { rim: 1, spokes: 5 }),
  wheel(GEARS.rightWheel, -10.5, { rim: 1.5, spokes: 6 }),
  wheel(GEARS.rightPinion, -9.7),
  wheel(GEARS.leftWheel, -10.5, { rim: 1.5, spokes: 5 }),
  wheel(GEARS.leftPinion, -10),
  wheel(GEARS.greatWheel, -9.7, { rim: 1.75, spokes: 8 }),
  wheel(GEARS.upperWheel, -9.7, { rim: 1.2, spokes: 5 }),
  wheel(GEARS.thirdWheel, -10, { rim: 1.5, spokes: 6 }),
  wheel(GEARS.escapeWheel, -9.52, { rim: 1.6, spokes: 5 }),
  wheel(GEARS.lowerWheel, -10, { rim: 1.4, spokes: 6 }),
  wheel(GEARS.motionWheel, -10.93, { rim: 1.7, spokes: 5 }),
  ...hands(),
  pendulum(pendulumPivot),
  ...frame(),
  ...gallery(),
];

/** `rim` is how wide the rim is, in modules. A wheel without one is a solid disc. */
function wheel(gear: Gear, z: number, wheelBody?: { rim: number; spokes: number }): Silhouette {
  const { center, teeth, module, phase, rate } = gear;
  const pitch = (teeth * module) / 2;
  const reach = pitch + module * 1.1;
  const rimEnd = wheelBody ? pitch - (1.22 + wheelBody.rim) * module : 0;
  return {
    kind: KIND.WHEEL,
    pivot: [...center, z],
    halfSize: [reach, reach],
    shape: [teeth, module, rimEnd, wheelBody?.spokes ?? 0],
    rotation: [phase, rate],
  };
}

function hands(): Silhouette[] {
  const [x, y] = GEARS.minutePinion.center;
  return [
    {
      kind: KIND.HAND,
      pivot: [x, y, -11.19],
      halfSize: [1.4, 0.13],
      offset: [0.8, 0],
      shape: [2.2, 0.055, 0.115, 0],
      rotation: [Math.PI / 2, 1],
    },
    {
      kind: KIND.HAND,
      pivot: [x, y, -11.3],
      halfSize: [0.95, 0.2],
      offset: [0.55, 0],
      shape: [1.5, 0.08, 0.185, 0],
      rotation: [Math.PI / 6, 1 / 12],
    },
  ];
}

function pendulum({ x, y, z }: Vector3): Silhouette {
  const rod = y - BOB_Y;
  return {
    kind: KIND.PENDULUM,
    pivot: [x, y, z],
    halfSize: [0.42, rod / 2 + 0.25],
    offset: [0, -rod / 2 - 0.2],
    shape: [rod, 0.405, 0.03, 0],
  };
}

/** The iron girder and the four bars that carry the arbors. */
function frame(): Silhouette[] {
  const foot = 1.6;
  const { minutePinion, rightWheel, leftWheel, thirdWheel } = GEARS;
  const bars = [minutePinion, rightWheel, leftWheel, thirdWheel].map(
    ({ center: [x, y] }): Silhouette => ({
      kind: KIND.BEAM,
      pivot: [x, (foot + y) / 2, FRAME_Z],
      halfSize: [0.04, (y - foot) / 2],
    }),
  );
  return [...bars, { kind: KIND.BEAM, pivot: [-0.2, 1.43, FRAME_Z], halfSize: [4.8, 0.21] }];
}

/** The railing with its gap at the stairs, a lantern on every post, and the deck. */
function gallery(): Silhouette[] {
  const bar = (x: number, y: number, width: number, height: number): Silhouette => ({
    kind: KIND.RAILING,
    pivot: [x, y, RAILING_Z],
    halfSize: [width, height],
  });
  return [
    bar(-2.2, 1.83, 2.3, 0.06),
    bar(-2.2, 1.37, 2.3, 0.042),
    bar(3, 1.83, 1.7, 0.06),
    bar(3, 1.37, 1.7, 0.042),
    ...POSTS.flatMap((x) => [bar(x, 1.42, 0.05, 0.55), bar(x, 2.1, 0.068, 0.15)]),
    { kind: KIND.DECK, pivot: [0.1, 0.8, -7.77], halfSize: [4.65, 1.15] },
  ];
}
