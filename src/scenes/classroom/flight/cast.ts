import { drawBicycle } from '../drawings/bicycle';
import { drawWhiteBird, drawYellowBird } from '../drawings/birds';
import type { Drawing } from '../drawings/drawing';
import { drawKite } from '../drawings/kite';
import { onBoard } from '../drawings/painting';
import { drawPaperPlane } from '../drawings/paper-plane';
import { drawRocket } from '../drawings/rocket';
import { drawSaturn } from '../drawings/saturn';
import type { LampName } from '../light/room-lamps';
import {
  bicycleAttitude,
  birdInProfile,
  facingCamera,
  planeInProfile,
  rocketAttitude,
  type Attitude,
} from './attitudes';
import { FlightPath } from './flight-path';
import {
  bicycleRoute,
  kiteRoute,
  paperPlaneRoute,
  rocketRoute,
  saturnRoute,
  whiteBirdRoute,
  yellowBirdRoute,
  type Route,
} from './routes';

/** What one drawing does in the scene. */
export interface Role {
  drawing: Drawing;
  path: FlightPath;
  attitude: Attitude;
  /** the light it throws on the room */
  lamp: { name: LampName; level: number };
  halo?: { size: number; color: string; intensity: number };
  /** speed of the wings, in radians per second */
  wingBeat?: number;
  /**
   * when it sits on the head of the tin surgeon: it comes down over the first two moments and
   * leaves over the last two
   */
  perchesAt?: [number, number, number, number];
}

type CastMember =
  'rocket' | 'whiteBird' | 'saturn' | 'yellowBird' | 'paperPlane' | 'kite' | 'bicycle';

/** The seven drawings in the order in which they leave the board. */
export function createCast(): Record<CastMember, Role> {
  return {
    rocket: {
      ...onRoute(drawRocket(), rocketRoute),
      attitude: rocketAttitude,
      lamp: { name: 'rocket', level: 6.8 },
      halo: { size: 1.15, color: '#ffc36a', intensity: 0.2 },
    },
    whiteBird: {
      ...onRoute(drawWhiteBird(), whiteBirdRoute),
      attitude: birdInProfile(0.014),
      lamp: { name: 'white bird', level: 2.4 },
      wingBeat: 7,
    },
    saturn: {
      ...onRoute(drawSaturn(), saturnRoute),
      attitude: facingCamera(0.06),
      lamp: { name: 'saturn', level: 2.6 },
      halo: { size: 1.25, color: '#ffb648', intensity: 0.13 },
    },
    yellowBird: {
      ...onRoute(drawYellowBird(), yellowBirdRoute),
      attitude: birdInProfile(0.016),
      lamp: { name: 'yellow bird', level: 2.2 },
      wingBeat: 8.5,
      perchesAt: [0.645, 0.672, 0.772, 0.79],
    },
    paperPlane: {
      ...onRoute(drawPaperPlane(), paperPlaneRoute),
      attitude: planeInProfile(0.014),
      lamp: { name: 'paper plane', level: 2 },
    },
    kite: {
      ...onRoute(drawKite(), kiteRoute),
      attitude: facingCamera(0.04),
      lamp: { name: 'kite', level: 2.2 },
    },
    bicycle: {
      ...onRoute(drawBicycle(), bicycleRoute),
      attitude: bicycleAttitude,
      lamp: { name: 'bell or bicycle', level: 2.6 },
    },
  };
}

/** Every flight starts where the drawing is painted, at the size of the painting. */
const onRoute = (drawing: Drawing, { leavesAt, keys }: Route) => ({
  drawing,
  path: new FlightPath([[leavesAt, ...onBoard(drawing.center), 1], ...keys]),
});
