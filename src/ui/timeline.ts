import type { Chapter } from '../content/types';
import type { Engine } from '../engine/engine';
import { timecode } from '../engine/timecode';
import type { PlacedChapter } from './placed-chapter';

/** A chapter begins in the dark, this many screens before its scene starts. */
const LEAD = 0.28;

/** A jump lands this far inside a chapter, 0..1, where its lamps are already on. */
const ENTRANCE = 0.1;

/** The strip of film along the bottom: one frame for each chapter, and the place on the film. */
export class Timeline {
  /** The camera has arrived at another chapter. */
  onChapter: (chapter: Chapter) => void = () => {};

  private readonly slate = document.getElementById('slate')!;
  private readonly timecode = document.getElementById('timecode')!;
  private readonly needle = document.createElement('i');
  private readonly frames: HTMLElement[];
  private current = -1;
  private position = -1;

  constructor(
    private readonly engine: Engine,
    private readonly chapters: PlacedChapter[],
    onPick: (place: number) => void,
  ) {
    this.frames = chapters.map(({ chapter }, i) => {
      const from = i ? this.beginning(i) : 0;
      const to = i < chapters.length - 1 ? this.beginning(i + 1) : engine.length;
      const frame = createFrame(chapter, to - from);
      frame.addEventListener('click', () => onPick(this.entrance(i)));
      return frame;
    });
    this.needle.className = 'needle';
    document.getElementById('strip')!.append(...this.frames, this.needle);
  }

  /** The place to go to in the chapter that is `step` away. After the last one there is none. */
  neighbour(step: 1 | 0 | -1) {
    const next = Math.max(this.current + step, 0);
    return next < this.chapters.length ? this.entrance(next) : undefined;
  }

  update(position: number) {
    if (position === this.position) return;
    this.position = position;
    const progress = position / this.engine.length;
    this.timecode.textContent = timecode(progress);
    this.needle.style.setProperty('--position', progress.toFixed(5));
    const next = this.chapters.findIndex((_, i) => i > 0 && position < this.beginning(i));
    const current = (next < 0 ? this.chapters.length : next) - 1;
    if (current !== this.current) this.enter(current);
  }

  private enter(index: number) {
    this.current = index;
    this.frames.forEach((frame, i) => {
      frame.classList.toggle('now', i === index);
      frame.classList.toggle('done', i < index);
      frame.setAttribute('aria-current', String(i === index));
    });
    const { chapter } = this.chapters[index];
    const isLast = index === this.chapters.length - 1;
    document.documentElement.style.setProperty('--accent', chapter.accent);
    this.slate.innerHTML = `<b>${isLast ? 'Final' : `${index + 1}-sahna`}</b> <span>${chapter.name}</span>`;
    this.onChapter(chapter);
  }

  private beginning(index: number) {
    return this.chapters[index].start - LEAD;
  }

  private entrance(index: number) {
    const { start, end } = this.chapters[index];
    return index ? start + (end - start) * ENTRANCE : start;
  }
}

function createFrame({ years, name, accent }: Chapter, length: number) {
  const frame = document.createElement('button');
  frame.type = 'button';
  frame.style.setProperty('--length', String(length));
  frame.style.setProperty('--accent', accent);
  frame.setAttribute('aria-label', years ? `${years}, ${name}` : name);
  frame.innerHTML = `<span class="name">${years ? `<b>${years}</b>` : ''}${name}</span>`;
  return frame;
}
