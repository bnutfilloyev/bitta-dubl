const PREFIX = 'film.';
const MAX_CRASHES = 3;
/** `?plain` in the address shows the page without the film. */
const PLAIN_PAGE = 'plain';

/** A private window may refuse storage. The film then starts from the beginning every time. */
const store = {
  read(key: string) {
    try {
      return sessionStorage.getItem(PREFIX + key);
    } catch {
      return null;
    }
  },
  write(key: string, value: string | number) {
    try {
      sessionStorage.setItem(PREFIX + key, String(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key: string) {
    try {
      sessionStorage.removeItem(PREFIX + key);
    } catch {
      // nothing was stored
    }
  },
};

/**
 * Remembers across reloads where the visitor was and how often the film has broken off. That
 * happens when a graphics driver gives up or a phone closes a page that takes too much memory.
 */
export class Session {
  /** the place to go on from after a reload */
  readonly resumeAt: number | null;
  /** how often the film had broken off when this page was opened */
  readonly crashes: number;
  /** the same without those that were long ago */
  private recentCrashes: number;
  private hasArrived = false;

  constructor() {
    const wasCutOff = store.read('running') !== null;
    this.crashes = Number(store.read('crashes')) + Number(wasCutOff);
    this.recentCrashes = this.crashes;
    if (wasCutOff) {
      store.write('crashes', this.crashes);
      // a page that broke off while it was loading still has its place from before
      if (store.read('resume') === null) this.resumeLater(Number(store.read('position')));
    }
    const resume = store.read('resume');
    this.resumeAt = resume === null ? null : Number(resume);
    this.markRunning();
  }

  /** The mark is up only while the film is on screen, so finding it means the page was cut off. */
  private markRunning() {
    const update = () => {
      if (document.hidden) store.remove('running');
      else store.write('running', 1);
    };
    update();
    document.addEventListener('visibilitychange', update);
    addEventListener('pageshow', update);
    addEventListener('pagehide', () => store.remove('running'));
  }

  remember(place: number) {
    if (!document.hidden) store.write('position', place.toFixed(2));
  }

  /** The film has loaded and stands at `resumeAt`. */
  arrive() {
    this.hasArrived = true;
    store.remove('resume');
  }

  /** The film breaks off again and again here, so the plain page serves the visitor better. */
  get hasGivenUp() {
    return this.crashes >= MAX_CRASHES || new URLSearchParams(location.search).has(PLAIN_PAGE);
  }

  forgetCrashes() {
    this.recentCrashes = 0;
    store.remove('crashes');
  }

  /** Goes on at the same place after a crash. */
  restart(place: number) {
    // a page that cannot count its crashes could go on reloading forever
    if (store.write('crashes', this.recentCrashes + 1)) this.reloadAt(place);
    else location.search = PLAIN_PAGE;
  }

  /** A new version went online during the film: reloads once, at the same place. */
  reloadForNewVersion(place: number) {
    if (!store.read('updated') && store.write('updated', 1)) this.reloadAt(place);
  }

  /** Goes on at the same place and in the same quality, because nothing has crashed. */
  reopen(place: number) {
    if (this.crashes) store.write('crashes', this.crashes);
    this.reloadAt(place);
  }

  private reloadAt(place: number) {
    if (this.hasArrived) this.resumeLater(place);
    location.reload();
  }

  /** Who has hardly begun gets the entry screen again. */
  private resumeLater(place: number) {
    if (place > 0.5) store.write('resume', place);
  }
}
