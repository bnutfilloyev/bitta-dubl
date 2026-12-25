import { clamp, smoothstep } from '../../../engine/math';

/** The house is built between these places in the scene, 0..1. */
const STARTS = 0.3;
const ENDS = 0.8;
/** How long one board is on its way, as a share of the scene. */
export const FLIGHT = 0.058;

/** The boards in the order of building. `pause` is the time until the next one leaves, relative. */
const ORDER = [
  { kind: 'sill', count: 5, pause: 1 },
  { kind: 'floor', count: 4, pause: 0.7 },
  { kind: 'post', count: 7, pause: 0.8 },
  { kind: 'porch post', count: 4, pause: 1.25 },
  { kind: 'beam', count: 5, pause: 1 },
  { kind: 'brace', count: 4, pause: 0.7 },
  { kind: 'side panel', count: 4, pause: 0.62 },
  { kind: 'back panel', count: 3, pause: 0.62 },
  { kind: 'front panel', count: 2, pause: 0.62 },
  { kind: 'lattice window', count: 2, pause: 1.7 },
  { kind: 'lintel', count: 1, pause: 0.8 },
  { kind: 'joist', count: 3, pause: 0.7 },
  { kind: 'ridge', count: 3, pause: 1.1 },
  { kind: 'rafter', count: 8, pause: 0.72 },
  { kind: 'roof board', count: 10, pause: 1.5 },
  { kind: 'ridge cap', count: 1, pause: 1.4 },
  { kind: 'door', count: 2, pause: 1.5 },
] as const;

type Kind = (typeof ORDER)[number]['kind'];

const KINDS: Kind[] = ORDER.flatMap(({ kind, count }) => Array<Kind>(count).fill(kind));

/** When each board leaves the stack. */
export const LEAVES_AT = departures();

export const isDoor = (board: number) => KINDS[board] === 'door';

/** How far the work has come, for the shadows and the light. All values are 0..1. */
export interface Building {
  /** height of what is left of the stack */
  stack: number;
  walls: number;
  roof: number;
  /** how far the light that was baked in the finished house is right */
  finished: number;
  /** soft shadow of the whole house */
  shadow: number;
}

export function buildingAt(t: number): Building {
  const last = LEAVES_AT[LEAVES_AT.length - 1];
  return {
    stack: 1 - clamp((t - STARTS) / (last - STARTS)),
    walls: smoothstep(firstLeaves('side panel'), firstLeaves('lintel') + FLIGHT, t),
    roof: smoothstep(
      firstLeaves('roof board') + FLIGHT * 0.5,
      firstLeaves('ridge cap') + FLIGHT,
      t,
    ),
    finished: smoothstep(firstLeaves('back panel') + FLIGHT, 0.81, t),
    shadow: smoothstep(firstLeaves('floor'), ENDS, t),
  };
}

const firstLeaves = (kind: Kind) => LEAVES_AT[KINDS.indexOf(kind)];

/** The last board comes to its seat when the building ends. */
function departures() {
  const pauses = ORDER.flatMap(({ count, pause }) => Array<number>(count).fill(pause));
  const total = pauses.slice(0, -1).reduce((sum, pause) => sum + pause, 0);
  let waited = 0;
  return pauses.map((pause) => {
    const leavesAt = STARTS + ((ENDS - FLIGHT - STARTS) * waited) / total;
    waited += pause;
    return leavesAt;
  });
}
