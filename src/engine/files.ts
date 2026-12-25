import { sleep } from './sleep';

const TRIES = 4;
/** A line that has been silent for this long is given up and tried again. */
const SILENCE_MS = 20_000;

/** Bytes that have arrived so far. The countdown on the entry screen follows this number. */
export const downloaded = { bytes: 0 };

class DownloadError extends Error {
  constructor(
    url: string,
    readonly missing: boolean,
    cause: unknown,
  ) {
    super(`Could not load ${url}`, { cause });
  }
}

/** The server says the file does not exist, so asking again is useless. */
export const isMissing = (error: unknown) => error instanceof DownloadError && error.missing;

/** The connection broke. It may come back. */
export const isOffline = (error: unknown) => error instanceof DownloadError && !error.missing;

/** Address of a baked file. A release build moves the sets to a folder named by their hash. */
export const setUrl = (id: string, file: string) =>
  `${import.meta.env.BASE_URL}${__SETS_DIR__}/${id}/${file}`;

/** Downloads a file and tries again with a growing pause when the connection breaks. */
export async function download(url: string): Promise<Blob> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await downloadOnce(url);
    } catch (error) {
      const missing = error instanceof HttpError && error.missing;
      if (missing || attempt === TRIES) throw new DownloadError(url, missing, error);
      await sleep(500 * 2 ** attempt);
    }
  }
}

class HttpError extends Error {
  readonly missing: boolean;

  constructor(status: number) {
    super(`HTTP ${status}`);
    const temporary = status === 408 || status === 429;
    this.missing = status >= 400 && status < 500 && !temporary;
  }
}

async function downloadOnce(url: string): Promise<Blob> {
  const abort = new AbortController();
  let silence = 0;
  const heard = () => {
    clearTimeout(silence);
    silence = window.setTimeout(() => abort.abort(), SILENCE_MS);
  };
  let received = 0;
  heard();
  try {
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok || !response.body) throw new HttpError(response.status);
    const chunks: BlobPart[] = [];
    const reader = response.body.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      heard();
      chunks.push(part.value);
      received += part.value.length;
      downloaded.bytes += part.value.length;
    }
    return new Blob(chunks, { type: response.headers.get('content-type') ?? '' });
  } catch (error) {
    downloaded.bytes -= received;
    throw error;
  } finally {
    clearTimeout(silence);
  }
}
