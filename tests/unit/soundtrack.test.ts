import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Soundtrack } from '../../src/audio/soundtrack';

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
});

afterEach(() => void vi.useRealTimers());

test('a browser without Web Audio shows a silent film', () => {
  const soundtrack = new Soundtrack();
  soundtrack.prepare();
  soundtrack.setEnabled(true);
  soundtrack.enterScene('cinema');
  soundtrack.update(1);
  soundtrack.strikeLamp(1);
  soundtrack.suspend(true);
  expect(soundtrack.enabled).toBe(true);
});

describe('with Web Audio', () => {
  /** the projector, the air and its swell, six voices of the drone */
  const LASTING_SOURCES = 9;
  const start = vi.fn();
  let contexts: FakeContext[];

  class FakeContext {
    currentTime = 0;
    sampleRate = 8000;
    state = 'running';

    constructor() {
      contexts.push(this);
    }

    createBuffer = (_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    });

    suspend() {
      this.state = 'suspended';
      return Promise.resolve();
    }

    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
  }

  /** Stands for every kind of node. */
  class FakeNode {
    gain = { setTargetAtTime: vi.fn() };
    frequency = this.gain;
    Q = this.gain;
    start = start;

    constructor(readonly context: FakeContext) {}

    connect = (target: unknown) => target;
  }

  beforeEach(() => {
    contexts = [];
    start.mockReset();
    vi.stubGlobal('AudioContext', FakeContext);
    for (const kind of [
      'AudioBufferSourceNode',
      'BiquadFilterNode',
      'ConvolverNode',
      'DynamicsCompressorNode',
      'GainNode',
      'OscillatorNode',
    ]) {
      vi.stubGlobal(kind, FakeNode);
    }
  });

  test('the preparation comes in parts and makes no sound', () => {
    new Soundtrack().prepare();
    expect(start).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(start).toHaveBeenCalledTimes(LASTING_SOURCES);
    expect(contexts.map(({ state }) => state)).toEqual(['suspended']);
  });

  test.each([0, 1, 2, 3, 4])('a tap after %i parts gives the full sound at once', (parts) => {
    const soundtrack = new Soundtrack();
    if (parts > 0) soundtrack.prepare();
    for (let part = 1; part < parts; part++) vi.runOnlyPendingTimers();

    soundtrack.setEnabled(true);
    expect(start).toHaveBeenCalledTimes(LASTING_SOURCES);
    expect(contexts.map(({ state }) => state)).toEqual(['running']);

    vi.runAllTimers();
    expect(start).toHaveBeenCalledTimes(LASTING_SOURCES);
  });
});
