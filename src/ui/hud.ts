interface HudActions {
  togglePlay: () => void;
  toggleSound: () => void;
  showTitles: () => void;
}

/** The buttons at the top of the screen. */
export class Hud {
  private readonly play = document.getElementById('play')!;
  private readonly sound = document.getElementById('sound')!;

  constructor({ togglePlay, toggleSound, showTitles }: HudActions) {
    this.play.addEventListener('click', togglePlay);
    this.sound.addEventListener('click', toggleSound);
    document.getElementById('to-titles')!.addEventListener('click', showTitles);
  }

  setPlaying(playing: boolean) {
    this.play.textContent = playing ? 'Toʻxtatish' : 'Film oʻzi yursin';
    document.body.classList.toggle('playing', playing);
  }

  setSound(on: boolean) {
    this.sound.textContent = on ? 'Ovozni oʻchirish' : 'Ovozni yoqish';
  }
}
