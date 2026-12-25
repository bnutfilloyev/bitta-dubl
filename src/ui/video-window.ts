import { closest } from './dom';
import { SCROLL_KEYS } from './keyboard';

const PLAYER = 'https://www.youtube-nocookie.com';

/** Opens a video when it is clicked, wherever it stands on the page. */
export const videoButton = (id: string, label: string) =>
  `<button type="button" data-video="${id}">${label}</button>`;

/** A video over the film. The player is loaded only after a button was pressed. */
export class VideoWindow {
  onOpen: () => void = () => {};
  onClose: () => void = () => {};

  private readonly dialog = document.createElement('dialog');
  private readonly screen: HTMLElement;
  private readonly link: HTMLAnchorElement;
  private isPlaying = false;

  constructor() {
    const { dialog } = this;
    dialog.id = 'video';
    dialog.tabIndex = -1;
    dialog.innerHTML = `
      <div class="screen"></div>
      <form method="dialog">
        <a target="_blank" rel="noopener">YouTubeda ochish</a>
        <button>Yopish</button>
      </form>`;
    this.screen = dialog.querySelector('.screen')!;
    this.link = dialog.querySelector('a')!;
    document.body.append(dialog);

    document.addEventListener('click', ({ target }) => {
      const button = closest(target, '[data-video]');
      if (button) this.open(button.dataset.video!, button.textContent);
    });
    dialog.addEventListener('click', ({ target }) => {
      const isBesideVideo = target === dialog;
      if (isBesideVideo) dialog.close();
    });
    dialog.addEventListener('keydown', (event) => this.onKeyDown(event));
    dialog.addEventListener('close', () => this.leave());
    // the back gesture of a phone closes the video, not the film
    addEventListener('popstate', () => dialog.close());
  }

  private open(id: string, title: string) {
    const frame = document.createElement('iframe');
    frame.src = `${PLAYER}/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`;
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    this.screen.replaceChildren(frame);
    this.link.href = `https://www.youtube.com/watch?v=${id}`;
    this.dialog.setAttribute('aria-label', title);
    this.isPlaying = true;
    this.dialog.showModal();
    // Escape pressed inside the frame of YouTube would never reach this page
    this.dialog.focus({ preventScroll: true });
    history.pushState({ video: id }, '');
    this.onOpen();
  }

  private leave() {
    this.screen.replaceChildren();
    const isOwnEntry = history.state !== null;
    if (isOwnEntry) history.back();
    this.onClose();
  }

  private onKeyDown(event: KeyboardEvent) {
    const { key, repeat, target } = event;
    // the film behind the video must not move
    if (SCROLL_KEYS.includes(key)) event.preventDefault();
    if (target !== this.dialog || (key !== ' ' && key !== 'k')) return;
    event.preventDefault();
    if (!repeat) this.togglePlay();
  }

  private togglePlay() {
    this.isPlaying = !this.isPlaying;
    const command = {
      event: 'command',
      func: this.isPlaying ? 'playVideo' : 'pauseVideo',
      args: [],
    };
    const player = this.screen.querySelector('iframe')?.contentWindow;
    player?.postMessage(JSON.stringify(command), PLAYER);
  }
}
