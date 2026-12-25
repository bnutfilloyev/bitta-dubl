import { CHAPTERS } from '../content/chapters';
import type { Chapter } from '../content/types';
import { createCaption, createSection } from './chapter-view';
import { mountEndTitles } from './end-titles';
import { VideoWindow } from './video-window';

/**
 * The same story as a page to read, with a still of each set. For browsers without WebGL and for
 * visitors whose film breaks off again and again.
 */
export function mountPlainPage() {
  document.documentElement.classList.remove('hold');
  document.documentElement.classList.add('no-gl');
  const story = document.getElementById('story')!;
  story.replaceChildren(...CHAPTERS.map(createIllustratedSection));
  // a page is read in the reader's own order, nothing appears in it by itself
  story.removeAttribute('aria-live');
  const leader = document.getElementById('leader')!;
  story.firstElementChild!.prepend(...leader.querySelectorAll('.tagline, h1'));
  for (const id of ['leader', 'film', 'reel', 'play', 'sound']) {
    document.getElementById(id)!.remove();
  }

  new VideoWindow();
  mountEndTitles(() => scrollTo(0, 0));
  document.getElementById('to-titles')!.addEventListener('click', () => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reducedMotion ? 'instant' : 'smooth';
    document.getElementById('credits')!.scrollIntoView({ behavior });
  });
}

function createIllustratedSection(chapter: Chapter) {
  const section = createSection(chapter, chapter.captions.map(createCaption));
  // there is no scene that could answer this button
  section.querySelector('[data-action]')?.remove();
  const still = document.createElement('img');
  still.alt = '';
  still.width = 960;
  still.height = 540;
  still.loading = 'lazy';
  // a scene may have no still yet
  still.onerror = () => still.remove();
  still.src = `${import.meta.env.BASE_URL}stills/${chapter.id}.jpg`;
  section.prepend(still);
  return section;
}
