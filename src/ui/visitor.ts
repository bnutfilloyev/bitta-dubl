import type { Autoplay } from './autoplay';
import { closest } from './dom';

/** A finger that moves less than this only taps, in pixels. */
const TAP_SLOP = 10;
/** Moving on with Tab means reading, so the film waits longer than after other keys. */
const READING_SECONDS = 10;

/** Watches what the visitor does with the page, so that the film never works against them. */
export class Visitor {
  private touching = false;
  private touchStart = 0;
  /** the keyboard focus was moved with Tab, not with the mouse */
  private tabbing = false;

  constructor(
    private readonly autoplay: Autoplay,
    /** gives the film to the visitor */
    private readonly handOver: () => void,
  ) {
    addEventListener('wheel', (event) => this.onWheel(event), { passive: true });
    addEventListener('touchstart', (event) => this.onTouchStart(event), { passive: true });
    addEventListener('touchmove', (event) => this.onTouchMove(event), { passive: true });
    addEventListener('touchend', (event) => this.onTouchEnd(event), { passive: true });
    addEventListener('touchcancel', (event) => this.onTouchEnd(event), { passive: true });
    addEventListener('pointerdown', () => this.onPointerDown(), { passive: true });
    addEventListener('keydown', (event) => this.onKeyDown(event));
    document.addEventListener('focusin', (event) => this.onFocus(event));
  }

  /** A finger lies on the screen, or the keyboard stands on a caption. */
  get isHolding() {
    return this.touching || (this.tabbing && isInCaption(document.activeElement));
  }

  private onWheel({ deltaY }: WheelEvent) {
    // a sideways swipe on a trackpad does not scroll the page
    if (deltaY) this.handOver();
  }

  private onTouchStart({ target, touches }: TouchEvent) {
    this.touching = true;
    this.touchStart = touches[0].clientY;
    if (!closest(target, 'button, a')) this.handOver();
  }

  private onTouchMove({ touches }: TouchEvent) {
    const distance = Math.abs(touches[0].clientY - this.touchStart);
    if (this.autoplay.isPlaying && distance > TAP_SLOP) this.handOver();
  }

  private onTouchEnd({ touches }: TouchEvent) {
    this.touching = touches.length > 0;
    this.autoplay.postpone();
  }

  private onPointerDown() {
    this.tabbing = false;
    this.autoplay.postpone();
  }

  private onKeyDown({ key }: KeyboardEvent) {
    this.tabbing = key === 'Tab';
    this.autoplay.postpone(this.tabbing ? READING_SECONDS : undefined);
  }

  private onFocus({ target }: FocusEvent) {
    if (this.tabbing && this.autoplay.isPlaying && isInCaption(target)) this.handOver();
  }
}

const isInCaption = (target: EventTarget | null) => closest(target, '.caption') !== null;
