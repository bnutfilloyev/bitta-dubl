/** Keeps a phone from switching its screen off while the film plays. */
export class ScreenLock {
  private lock?: Promise<WakeLockSentinel | undefined>;

  constructor() {
    // the browser takes the lock away when the page is hidden
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.lock) this.hold();
    });
  }

  hold() {
    this.lock = requestLock();
  }

  release() {
    void this.lock?.then((sentinel) => sentinel?.release());
    this.lock = undefined;
  }
}

async function requestLock() {
  // Safari has it since 16.4
  const { wakeLock } = navigator as { wakeLock?: WakeLock };
  try {
    return await wakeLock?.request('screen');
  } catch {
    // refused, for example when the battery is low: the film plays on without it
    return undefined;
  }
}
