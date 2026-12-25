import { expect, test } from 'vitest';
import { chooseCovers, type Video } from '../../src/scenes/screen-wall/covers/choose-covers';
import { changesOf, cueAt, LARGE_COVER, STREET } from '../../src/scenes/screen-wall/wall/schedule';

const SCREENS = 130;
/** Every screen in all corners and in the middle of the wall. */
const changesEverywhere = Array.from({ length: SCREENS }, (_, screen) =>
  [-1, 0, 1].flatMap((across) => [0, 0.5, 1].map((rise) => changesOf(screen, across, rise))),
).flat();

test('no screen skips a change', () => {
  for (const changes of changesEverywhere) {
    expect(changes).toEqual([...changes].sort((a, b) => a - b));
  }
});

test('all screens show the large cover together, and later the street', () => {
  const programmesAt = (t: number) => [
    ...new Set(changesEverywhere.map((changes) => cueAt(changes, t).programme)),
  ];
  expect(programmesAt(0.65)).toEqual([LARGE_COVER]);
  expect(programmesAt(0.8)).toEqual([STREET]);
});

test('the wall takes the most watched videos, marked films only for the places that are left', () => {
  const videos: Video[] = [
    { id: 'film', title: 'ZUMRASHA 2-серия', views: 900 },
    { id: 'quiet', title: 'A commercial', views: 10 },
    { id: 'loud', title: 'A music video', views: 500 },
  ];
  expect(chooseCovers(videos, 3)).toEqual(['loud', 'quiet', 'film']);
  expect(chooseCovers(videos, 2)).toEqual(['loud', 'quiet']);
});
