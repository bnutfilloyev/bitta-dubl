const DELAY_MS = 2600;
const DURATION_MS = 9500;
/** the fade in styles/scroll-sign.css */
const FADE_MS = 900;

/** The moving sign of the entry screen comes back in the first shot: the page can be scrolled. */
export class ScrollHint {
  private readonly sign = document.querySelector('.scroll-sign')!.cloneNode(true) as HTMLElement;
  private timer: number;

  constructor() {
    this.sign.id = 'scroll-hint';
    this.sign.insertAdjacentHTML('beforeend', '<span>Sahifani aylantirib koʻring</span>');
    document.body.append(this.sign);
    this.timer = window.setTimeout(() => this.show(), DELAY_MS);
  }

  /** The first scroll puts it away for good. */
  dismiss() {
    clearTimeout(this.timer);
    this.sign.classList.remove('on');
    this.timer = window.setTimeout(() => this.sign.remove(), FADE_MS);
  }

  private show() {
    this.sign.classList.add('on');
    this.timer = window.setTimeout(() => this.dismiss(), DURATION_MS);
  }
}
