export const FRAMES_PER_SECOND = 24;
/** How long the film lasts when it plays by itself. */
const FILM_SECONDS = 553;

/** The counter of an editing table, HH:MM:SS:FF. `progress` is the place on the film, 0..1. */
export function timecode(progress: number) {
  const frames = Math.floor(progress * FILM_SECONDS * FRAMES_PER_SECOND);
  const seconds = Math.floor(frames / FRAMES_PER_SECOND);
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60, frames % FRAMES_PER_SECOND]
    .map((part) => String(Math.floor(part)).padStart(2, '0'))
    .join(':');
}
