import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { HALF_IS_ENOUGH } from '../../src/engine/phone-textures';

test.each(Object.entries(HALF_IS_ENOUGH))('%s has these textures at half size', (set, names) => {
  for (const name of names!) {
    expect(existsSync(`public/sets/${set}/${name}_m.webp`), name).toBe(true);
  }
});
