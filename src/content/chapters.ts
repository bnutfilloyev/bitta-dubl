import { cinema } from './chapters/cinema';
import { classroom } from './chapters/classroom';
import { clockwork } from './chapters/clockwork';
import { crew } from './chapters/crew';
import { finale } from './chapters/finale';
import { giant } from './chapters/giant';
import { laboratory } from './chapters/laboratory';
import { littleHouse } from './chapters/little-house';
import { magicCap } from './chapters/magic-cap';
import { mayorsChair } from './chapters/mayors-chair';
import { mountainLake } from './chapters/mountain-lake';
import { screenWall } from './chapters/screen-wall';
import { studio } from './chapters/studio';
import type { Chapter } from './types';

/** The words of the film, in its order. */
export const CHAPTERS: Chapter[] = [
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
  finale,
];

/** A scene without a chapter plays without captions, under its own id. */
export const chapterOf = (id: string): Chapter =>
  CHAPTERS.find((chapter) => chapter.id === id) ?? {
    id,
    name: id,
    accent: '#ffd9a0',
    captions: [],
  };
