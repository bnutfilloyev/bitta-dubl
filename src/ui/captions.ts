import type { Caption } from '../content/types';
import { clamp, plateau } from '../engine/math';
import { createCaption, createSection } from './chapter-view';
import type { PlacedChapter } from './placed-chapter';
import { CRUISING_PACE, readingPace } from './reading-pace';

/** Share of an upright screen that a card covers. */
const CARD_HEIGHT = 0.4;
/** Room for the lowest note, as a share of the room for a card. */
const LEAST_ROOM = 0.25;
/** Below this nobody sees a caption, so it is hidden. */
const LEAST_OPACITY = 0.002;

interface PlacedCaption {
  caption: Caption;
  element: HTMLElement;
  /** where its scene starts and ends on the film, in screens */
  start: number;
  end: number;
  pace: number;
  /** 0..1, how far the picture moves up for it on an upright screen */
  room: number;
  visible: boolean;
}

/** The words over the picture. They come and go with the place on the film. */
export class Captions {
  /** 0..1, the room that the captions on screen need on an upright screen */
  room = 0;
  /** how fast the film may play while they are read, in screens per second */
  pace = CRUISING_PACE;
  /** The button for the action of a scene was pressed. */
  onAction: (sceneId: string) => void = () => {};
  private readonly captions: PlacedCaption[] = [];

  constructor(chapters: PlacedChapter[]) {
    const story = document.getElementById('story')!;
    for (const { chapter, start, end } of chapters) {
      const captions = chapter.captions.map((caption) => ({
        caption,
        element: createCaption(caption),
        start,
        end,
        pace: readingPace(caption, end - start),
        room: 0,
        visible: false,
      }));
      const elements = captions.map(({ element }) => element);
      const section = createSection(chapter, elements);
      section
        .querySelector('[data-action]')
        ?.addEventListener('click', () => this.onAction(chapter.id));
      story.append(section);
      this.captions.push(...captions);
    }
    // a turned phone breaks the words into other lines
    addEventListener('resize', () => {
      for (const placed of this.captions) {
        if (placed.visible) placed.room = roomFor(placed);
      }
    });
  }

  update(position: number) {
    this.room = 0;
    this.pace = CRUISING_PACE;
    for (const placed of this.captions) {
      show(placed, position);
      if (!placed.visible) continue;
      this.room = Math.max(this.room, placed.room);
      this.pace = Math.min(this.pace, placed.pace);
    }
  }
}

function show(placed: PlacedCaption, position: number) {
  const { element, start, end } = placed;
  const { at } = placed.caption;
  const t = (position - start) / (end - start);
  const opacity = plateau(t, ...at);
  const visible = opacity > LEAST_OPACITY;
  if (visible !== placed.visible) {
    placed.visible = visible;
    element.classList.toggle('on', visible);
    if (visible) placed.room = roomFor(placed);
  }
  if (!visible) return;
  const [, stand, leave] = at;
  const arriving = t < (stand + leave) / 2;
  element.style.setProperty('--opacity', opacity.toFixed(3));
  element.style.setProperty('--shift', ((1 - opacity) * (arriving ? 1 : -1)).toFixed(3));
}

function roomFor({ element, caption }: PlacedCaption) {
  if (caption.kind === 'subtitle') return 0;
  if (caption.kind === 'card') return 1;
  return clamp(element.offsetHeight / innerHeight / CARD_HEIGHT, LEAST_ROOM, 1);
}
