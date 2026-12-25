import type { Engine } from './engine/engine';
import type { Page } from './ui/page';

declare global {
  interface Window {
    /** For the browser console, the tests and the scripts in tools/. */
    __film?: TestingHandle;
  }
}

interface TestingHandle {
  engine: Engine;
  page: Page;
  /** Jumps to a place inside a scene, 0..1, and stands still there. */
  seek(id: string, t?: number): void;
  isReady(id: string): boolean;
}

export function exposeToTools(engine: Engine, page: Page) {
  const slotOf = (id: string) => {
    const slot = engine.slots.find(({ def }) => def.id === id);
    if (!slot) throw new Error(`There is no scene "${id}"`);
    return slot;
  };
  window.__film = {
    engine,
    page,
    seek(id, t = 0) {
      const start = id === 'finale' ? engine.finaleStart : slotOf(id).start;
      const length = id === 'finale' ? engine.finale.length : slotOf(id).def.length;
      page.pause();
      page.goTo(start + t * length);
    },
    isReady: (id) => (id === 'finale' ? engine.finale.complete : slotOf(id).state === 'ready'),
  };
}
