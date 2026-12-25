import { chooseCovers, FEW_COVERS, type Video } from './choose-covers';

/** YouTube sends a small grey picture when a cover does not exist. */
const NARROWEST_COVER = 300;
const DOWNLOADS_AT_ONCE = 6;

/** The covers come straight from YouTube. The site keeps no copy of them. */
async function loadCover(id: string, size: 'maxresdefault' | 'mqdefault') {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = `https://i.ytimg.com/vi/${id}/${size}.jpg`;
  try {
    await image.decode();
  } catch {
    return undefined; // blocked or offline: the screens show static instead
  }
  return image.naturalWidth < NARROWEST_COVER ? undefined : image;
}

export const loadLargeCover = async (id: string) =>
  (await loadCover(id, 'maxresdefault')) ?? (await loadCover(id, 'mqdefault'));

/** Hands over the covers as they arrive, until the signal says stop. */
export async function loadCovers(
  ids: string[],
  signal: AbortSignal,
  onCover: (place: number, image: HTMLImageElement) => void,
) {
  // all loops take their next cover from this one iterator
  const waiting = ids.entries();
  const loadOneByOne = async () => {
    for (const [place, id] of waiting) {
      if (signal.aborted) return;
      const image = await loadCover(id, 'mqdefault');
      if (image) onCover(place, image);
    }
  };
  await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, loadOneByOne));
}

export async function listCovers(places: number) {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}data/thumbs.json`);
    return chooseCovers((await response.json()) as Video[], places);
  } catch {
    return FEW_COVERS;
  }
}
