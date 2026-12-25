import { chapterOf } from '../content/chapters';
import type { Chapter } from '../content/types';
import type { Engine } from '../engine/engine';

/** A chapter with its place on the film, in screens. */
export interface PlacedChapter {
  chapter: Chapter;
  start: number;
  end: number;
}

export const placeChapters = (engine: Engine): PlacedChapter[] => [
  ...engine.slots.map(({ def, start, end }) => ({ chapter: chapterOf(def.id), start, end })),
  { chapter: chapterOf('finale'), start: engine.finaleStart, end: engine.length },
];
