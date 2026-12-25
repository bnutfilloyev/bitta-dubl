import { expect, test, vi } from 'vitest';
import { ExtraFiles } from '../../src/engine/extra-files';
import { sleep } from '../../src/engine/sleep';

const slowFile = async () => {
  await sleep(5);
  return 'grass';
};
const brokenFile = () => Promise.reject(new Error('broken'));

test('a set waits for its files and for what the scene makes of them', async () => {
  const extras = new ExtraFiles();
  const plant = vi.fn();
  void extras.add(slowFile()).then(plant);
  await extras.arrive(true);
  expect(plant).toHaveBeenCalledWith('grass');
});

test('a file that is needed and does not arrive spoils the set, but not before the others are here', async () => {
  const extras = new ExtraFiles();
  const plant = vi.fn();
  const show = vi.fn();
  void extras.add(brokenFile()).then(show);
  void extras.add(slowFile()).then(plant);
  await expect(extras.arrive(true)).rejects.toThrow('broken');
  expect(plant).toHaveBeenCalled();
  expect(show).not.toHaveBeenCalled();
});

test('after too many tries a set does without the file', async () => {
  const extras = new ExtraFiles();
  void extras.add(brokenFile());
  await expect(extras.arrive(false)).resolves.toBeUndefined();
});
