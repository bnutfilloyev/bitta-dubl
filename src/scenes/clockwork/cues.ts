import { daylightAt, type Daylight } from './daylight';
import { movementAt, type Movement } from './mechanism/movement';

export interface Cues extends Daylight, Movement {}

export const cuesAt = (t: number, time: number): Cues => ({
  ...daylightAt(t),
  ...movementAt(t, time),
});
