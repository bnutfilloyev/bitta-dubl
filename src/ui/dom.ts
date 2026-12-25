/** The nearest ancestor of an event target that matches, or the target itself. */
export const closest = (target: EventTarget | null, selector: string) =>
  target instanceof Element ? target.closest<HTMLElement>(selector) : null;
