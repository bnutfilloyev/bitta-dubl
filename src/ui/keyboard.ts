import { closest } from './dom';

interface FilmKeys {
  togglePlay: () => void;
  /** one chapter on or back */
  step: (direction: 1 | -1) => void;
  /** the key scrolls the page */
  handOver: () => void;
}

export const SCROLL_KEYS = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'];

export function listenToKeyboard({ togglePlay, step, handOver }: FilmKeys) {
  addEventListener('keydown', (event) => {
    const { key, repeat, metaKey, ctrlKey, altKey } = event;
    if (metaKey || ctrlKey || altKey || closest(event.target, 'dialog')) return;
    if (SCROLL_KEYS.includes(key)) {
      handOver();
      return;
    }
    if (closest(event.target, 'button, a')) return;
    if (key !== ' ' && key !== 'ArrowRight' && key !== 'ArrowLeft') return;
    event.preventDefault();
    // a held key is one step, not a flicker of cuts
    if (repeat) return;
    if (key === ' ') togglePlay();
    else step(key === 'ArrowRight' ? 1 : -1);
  });

  // After a mouse click the space bar and the arrows belong to the film again. The button loses the
  // focus before it can open a video, or it would get it back when the video closes.
  document.addEventListener(
    'click',
    (event) => {
      const byMouse = event.detail > 0;
      if (byMouse) closest(event.target, 'button')?.blur();
    },
    { capture: true },
  );
}
