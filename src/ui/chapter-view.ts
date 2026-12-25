import type { Caption, Chapter } from '../content/types';
import { captionHtml } from './caption-html';

export function createSection({ id, name, accent }: Chapter, captions: HTMLElement[]) {
  const section = document.createElement('section');
  section.className = 'chapter';
  section.id = id;
  section.setAttribute('aria-label', name);
  section.style.setProperty('--accent', accent);
  section.append(...captions);
  return section;
}

export function createCaption(caption: Caption) {
  const element = document.createElement('div');
  element.className = `caption ${caption.kind}`;
  if (caption.kind !== 'subtitle') element.classList.add(caption.side);
  element.innerHTML = captionHtml(caption);
  return element;
}
