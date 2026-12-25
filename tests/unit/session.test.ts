import { beforeEach, describe, expect, test, vi } from 'vitest';
import { Session } from '../../src/session';

const reload = vi.fn();
let page: { hidden: boolean };
let listeners: Map<string, () => void>;

/** One tab: what is stored lives on when the page is opened again. */
beforeEach(() => {
  const stored = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
  reload.mockReset();
  vi.stubGlobal('location', { reload, search: '' });
});

function openPage() {
  listeners = new Map();
  const listen = (type: string, listener: () => void) => listeners.set(type, listener);
  page = { hidden: false };
  vi.stubGlobal('document', Object.assign(page, { addEventListener: listen }));
  vi.stubGlobal('addEventListener', listen);
  return new Session();
}

/** Opens the page and waits until the film has loaded. */
function startFilm() {
  const session = openPage();
  session.arrive();
  return session;
}

const leavePage = () => listeners.get('pagehide')?.();

function hidePage() {
  page.hidden = true;
  listeners.get('visibilitychange')?.();
}

test('a new visitor starts from the beginning', () => {
  expect(openPage()).toMatchObject({ crashes: 0, resumeAt: null });
});

test('a page that was left properly starts from the beginning', () => {
  startFilm().remember(4.2);
  leavePage();
  expect(openPage()).toMatchObject({ crashes: 0, resumeAt: null });
});

test('a page that was cut off goes on from its last place, once', () => {
  startFilm().remember(4.2);
  expect(startFilm()).toMatchObject({ crashes: 1, resumeAt: 4.2 });
  leavePage();
  expect(openPage()).toMatchObject({ crashes: 1, resumeAt: null });
});

test('a page that breaks off again while it loads keeps its place', () => {
  startFilm().remember(4.2);
  expect(openPage()).toMatchObject({ crashes: 1, resumeAt: 4.2 });
  expect(openPage()).toMatchObject({ crashes: 2, resumeAt: 4.2 });
  openPage().restart(0);
  leavePage();
  expect(openPage()).toMatchObject({ crashes: 4, resumeAt: 4.2 });
});

test('a tab that the phone closes in the background is no crash', () => {
  startFilm().remember(4.2);
  hidePage();
  expect(openPage().crashes).toBe(0);
});

test('crashes are forgotten when the film has run for a while', () => {
  openPage();
  openPage().forgetCrashes();
  leavePage();
  expect(openPage().crashes).toBe(0);
});

describe('restart after a crash', () => {
  test('reloads the page at the same place and counts the crash once', () => {
    startFilm().restart(3);
    expect(reload).toHaveBeenCalledOnce();
    leavePage();
    expect(openPage()).toMatchObject({ crashes: 1, resumeAt: 3 });
  });

  test('gives up after three crashes', () => {
    for (let crash = 0; crash < 3; crash++) {
      const session = openPage();
      expect(session.hasGivenUp).toBe(false);
      session.restart(3);
      leavePage();
    }
    expect(openPage().hasGivenUp).toBe(true);
  });

  test('counts from zero again after the earlier crashes were forgotten', () => {
    openPage();
    const session = openPage();
    session.forgetCrashes();
    session.restart(3);
    leavePage();
    expect(openPage().crashes).toBe(1);
  });

  test('leads to the plain page without storage, because it could go on forever', () => {
    const refuse = () => {
      throw new Error('storage is blocked');
    };
    vi.stubGlobal('sessionStorage', { getItem: refuse, setItem: refuse, removeItem: refuse });
    const session = openPage();
    expect(session).toMatchObject({ crashes: 0, resumeAt: null });
    session.restart(3);
    expect(reload).not.toHaveBeenCalled();
    expect(openPage().hasGivenUp).toBe(true);
  });
});

describe('a page that lost its picture in the background', () => {
  test('goes on at the same place without a crash', () => {
    const session = startFilm();
    hidePage();
    session.reopen(3);
    expect(reload).toHaveBeenCalledOnce();
    expect(openPage()).toMatchObject({ crashes: 0, resumeAt: 3 });
  });

  test('stays in the lighter quality it has', () => {
    startFilm();
    const session = startFilm();
    session.forgetCrashes();
    session.reopen(3);
    leavePage();
    expect(openPage()).toMatchObject({ crashes: 1, resumeAt: 3 });
  });

  test('keeps the place it was loading for', () => {
    startFilm().reopen(3);
    leavePage();
    openPage().reopen(0);
    leavePage();
    expect(openPage()).toMatchObject({ crashes: 0, resumeAt: 3 });
  });
});

test('who has hardly begun starts from the entry screen after a reload', () => {
  const session = startFilm();
  session.restart(0.2);
  leavePage();
  expect(openPage()).toMatchObject({ crashes: 1, resumeAt: null });
});

test('a new version of the site reloads the page only once', () => {
  startFilm().reloadForNewVersion(5);
  leavePage();
  const session = startFilm();
  expect(session.resumeAt).toBe(5);
  session.reloadForNewVersion(6);
  expect(reload).toHaveBeenCalledOnce();
});
