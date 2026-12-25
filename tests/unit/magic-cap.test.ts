import { describe, expect, test } from 'vitest';
import { cuesAt } from '../../src/scenes/magic-cap/cues';
import { TryingOn } from '../../src/scenes/magic-cap/trying-on';

/** Metres that the wave has to go: to the end of the room, and through the smoke. */
const WHOLE_ROOM = 7.7 + 1.4;

describe('the story', () => {
  test('starts and ends with the cap on its table in a room that can be seen', () => {
    for (const t of [0, 0.5, 1]) expect(cuesAt(t, 0)).toMatchObject({ lift: 0, vanishRadius: 0 });
  });

  test('lifts the cap before the room vanishes, and the sun goes out with the room', () => {
    expect(cuesAt(0.62, 0).lift).toBeGreaterThan(0.5);
    expect(cuesAt(0.62, 0).vanishRadius).toBe(0);
    expect(cuesAt(0.9, 0)).toMatchObject({ lift: 1, sun: 0 });
    expect(cuesAt(0.9, 0).vanishRadius).toBeGreaterThan(WHOLE_ROOM);
  });
});

describe('the button', () => {
  const play = (tryingOn: TryingOn, seconds: number) => {
    for (let frame = 0; frame < seconds * 60; frame++) tryingOn.update(1 / 60);
    return cuesAt(0.4, tryingOn.worn);
  };

  test('lifts the cap and hides the room for a few seconds, then gives both back', () => {
    const tryingOn = new TryingOn();
    expect(play(tryingOn, 1)).toMatchObject({ lift: 0, vanishRadius: 0 });

    tryingOn.start();
    const worn = play(tryingOn, 4);
    expect(worn.lift).toBeGreaterThan(0.75);
    expect(worn.vanishRadius).toBeGreaterThan(WHOLE_ROOM);

    const takenOff = play(tryingOn, 6);
    expect(takenOff.lift).toBeLessThan(0.01);
    expect(takenOff.vanishRadius).toBe(0);
    expect(play(tryingOn, 4).lift).toBe(0);
  });
});
