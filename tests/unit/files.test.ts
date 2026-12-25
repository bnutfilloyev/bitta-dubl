import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { download, downloaded, isMissing, isOffline } from '../../src/engine/files';

const ADDRESS = 'sets/cinema/scene.glb';
const fetchFile = vi.fn<typeof fetch>();

const file = (text: string) => Promise.resolve(new Response(text));
const status = (code: number) => Promise.resolve(new Response(null, { status: code }));
const brokenLine = () => Promise.reject(new TypeError('Failed to fetch'));

/** Sends one byte at each of these moments, in milliseconds, then ends the file or falls silent. */
function slowLine(moments: number[], end: 'finished' | 'silent'): typeof fetch {
  return (_, options) => {
    const body = new ReadableStream({
      start(line) {
        options?.signal?.addEventListener('abort', () => line.error(new Error('aborted')));
        for (const moment of moments) setTimeout(() => line.enqueue(new Uint8Array(1)), moment);
        if (end === 'finished') setTimeout(() => line.close(), Math.max(...moments));
      },
    });
    return Promise.resolve(new Response(body));
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('fetch', fetchFile);
});

afterEach(() => {
  vi.useRealTimers();
  fetchFile.mockReset();
});

test('a file arrives whole and its bytes are counted', async () => {
  const before = downloaded.bytes;
  fetchFile.mockImplementationOnce(() => file('film'));
  const blob = await download(ADDRESS);
  expect(await blob.text()).toBe('film');
  expect(downloaded.bytes - before).toBe(4);
});

test('a broken connection is tried again after a growing pause', async () => {
  fetchFile
    .mockImplementationOnce(brokenLine)
    .mockImplementationOnce(() => status(503))
    .mockImplementationOnce(() => file('film'));
  const result = download(ADDRESS);
  await vi.advanceTimersByTimeAsync(999);
  expect(fetchFile).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(fetchFile).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1999);
  expect(fetchFile).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(await (await result).text()).toBe('film');
});

test('after four tries the download fails as a broken connection', async () => {
  fetchFile.mockImplementation(brokenLine);
  const failure = download(ADDRESS).catch((error: unknown) => error);
  await vi.runAllTimersAsync();
  expect(isOffline(await failure)).toBe(true);
  expect(fetchFile).toHaveBeenCalledTimes(4);
});

test('a file that does not exist is not asked for again', async () => {
  fetchFile.mockImplementation(() => status(404));
  const failure = await download(ADDRESS).catch((error: unknown) => error);
  expect(isMissing(failure)).toBe(true);
  expect(fetchFile).toHaveBeenCalledTimes(1);
});

test('a busy server is asked again', async () => {
  fetchFile.mockImplementationOnce(() => status(429)).mockImplementationOnce(() => file('film'));
  const result = download(ADDRESS);
  await vi.runAllTimersAsync();
  expect(await (await result).text()).toBe('film');
});

test('a line that falls silent is dropped after 20 seconds and its bytes are not counted', async () => {
  const before = downloaded.bytes;
  fetchFile
    .mockImplementationOnce(slowLine([0], 'silent'))
    .mockImplementationOnce(() => file('film'));
  const result = download(ADDRESS);
  await vi.advanceTimersByTimeAsync(19_999);
  expect(downloaded.bytes - before).toBe(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(downloaded.bytes - before).toBe(0);
  await vi.runAllTimersAsync();
  expect(await (await result).text()).toBe('film');
  expect(downloaded.bytes - before).toBe(4);
});

test('a slow line is kept as long as something arrives', async () => {
  fetchFile.mockImplementation(slowLine([15_000, 30_000, 45_000], 'finished'));
  const result = download(ADDRESS);
  await vi.advanceTimersByTimeAsync(45_000);
  expect((await result).size).toBe(3);
  expect(fetchFile).toHaveBeenCalledTimes(1);
});
