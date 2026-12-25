import type { SceneDef } from '../engine/types';
import { cinema } from './cinema';
import { classroom } from './classroom';
import { clockwork } from './clockwork';
import { crew } from './crew';
import { giant } from './giant';
import { laboratory } from './laboratory';
import { littleHouse } from './little-house';
import { magicCap } from './magic-cap';
import { mayorsChair } from './mayors-chair';
import { mountainLake } from './mountain-lake';
import { screenWall } from './screen-wall';
import { studio } from './studio';

/** The sets in the order in which the camera passes them. */
export const SCENES: SceneDef[] = [
  cinema,
  studio,
  magicCap,
  clockwork,
  giant,
  classroom,
  screenWall,
  mountainLake,
  mayorsChair,
  laboratory,
  littleHouse,
  crew,
];
