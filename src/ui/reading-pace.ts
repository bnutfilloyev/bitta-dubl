import type { Caption } from '../content/types';
import { clamp } from '../engine/math';

/** How fast the film plays by itself between the captions, in screens per second. */
export const CRUISING_PACE = 0.15;
const SLOWEST_PACE = 0.058;

const SECONDS_TO_NOTICE = 0.8;
const LETTERS_PER_SECOND = 16;

/** The pace, in screens per second, that leaves enough time to read a caption. */
export function readingPace(caption: Caption, sceneLength: number) {
  const [enter, stand, leave, gone] = caption.at;
  const fading = stand - enter + (gone - leave);
  const screens = (leave - stand + fading / 2) * sceneLength;
  const seconds = SECONDS_TO_NOTICE + textToRead(caption).length / LETTERS_PER_SECOND;
  return clamp(screens / seconds, SLOWEST_PACE, CRUISING_PACE);
}

/** Nobody has to read the credits and the buttons of a card to follow the film. */
function textToRead(caption: Caption) {
  switch (caption.kind) {
    case 'subtitle':
      return caption.text;
    case 'card':
      return [caption.label, caption.title, caption.text, caption.source].join(' ');
    case 'note':
      return [caption.headline, caption.awards, caption.text].flat(2).join(' ');
  }
}
