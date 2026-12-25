import { expect, test } from 'vitest';
import { moodOf } from '../../src/audio/moods';
import { SCENES } from '../../src/scenes';

test('every set of the film has a mood of its own', () => {
  const ids = [...SCENES.map(({ id }) => id), 'finale'];
  expect(new Set(ids.map(moodOf)).size).toBe(ids.length);
});
