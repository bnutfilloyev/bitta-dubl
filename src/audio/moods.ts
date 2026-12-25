/** How a set sounds. */
export interface Mood {
  /** Hz, the note that the drone and the strings are tuned to */
  root: number;
  /** the three notes of the drone, as multiples of the root */
  chord: [number, number, number];
  /** Hz, the drone loses its overtones above it */
  brightness: number;
  air: {
    filter: BiquadFilterType;
    /** Hz */
    frequency: number;
    q: number;
    volume: number;
    /** swells per second */
    sway: number;
  };
  /** 0..1, how often a string is plucked */
  plucks: number;
}

const CINEMA: Mood = {
  root: 110,
  chord: [1, 1.5, 2],
  brightness: 500,
  air: { filter: 'lowpass', frequency: 260, q: 0.4, volume: 0.1, sway: 0.05 },
  plucks: 0,
};

const MOODS: Partial<Record<string, Mood>> = {
  cinema: CINEMA,
  studio: {
    root: 130.8,
    chord: [1, 1.2, 1.5],
    brightness: 620,
    air: { filter: 'bandpass', frequency: 420, q: 0.6, volume: 0.05, sway: 0.08 },
    plucks: 0.25,
  },
  'magic-cap': {
    root: 146.8,
    chord: [1, 1.25, 1.5],
    brightness: 1100,
    air: { filter: 'bandpass', frequency: 900, q: 0.5, volume: 0.035, sway: 0.12 },
    plucks: 0.6,
  },
  clockwork: {
    root: 123.5,
    chord: [1, 1.2, 1.8],
    brightness: 700,
    air: { filter: 'lowpass', frequency: 380, q: 0.5, volume: 0.07, sway: 0.1 },
    plucks: 0.3,
  },
  giant: {
    root: 98,
    chord: [1, 1.5, 1.782],
    brightness: 650,
    air: { filter: 'bandpass', frequency: 340, q: 0.8, volume: 0.2, sway: 0.32 },
    plucks: 0.35,
  },
  classroom: {
    root: 164.8,
    chord: [1, 1.25, 1.667],
    brightness: 1500,
    air: { filter: 'highpass', frequency: 2400, q: 0.3, volume: 0.012, sway: 0.1 },
    plucks: 0.8,
  },
  'screen-wall': {
    root: 110,
    chord: [1, 1.498, 2.245],
    brightness: 1300,
    air: { filter: 'bandpass', frequency: 2600, q: 2, volume: 0.02, sway: 0.4 },
    plucks: 0.15,
  },
  'mountain-lake': {
    root: 116.5,
    chord: [1, 1.2, 1.5],
    brightness: 560,
    air: { filter: 'bandpass', frequency: 520, q: 0.7, volume: 0.22, sway: 0.16 },
    plucks: 0.5,
  },
  'mayors-chair': {
    root: 130.8,
    chord: [1, 1.25, 1.5],
    brightness: 900,
    air: { filter: 'lowpass', frequency: 520, q: 0.4, volume: 0.08, sway: 0.22 },
    plucks: 0.5,
  },
  laboratory: {
    root: 138.6,
    chord: [1, 1.26, 1.682],
    brightness: 1400,
    air: { filter: 'bandpass', frequency: 760, q: 5, volume: 0.1, sway: 1.6 },
    plucks: 0.4,
  },
  'little-house': {
    root: 103.8,
    chord: [1, 1.5, 2],
    brightness: 420,
    air: { filter: 'lowpass', frequency: 300, q: 0.3, volume: 0.07, sway: 0.06 },
    plucks: 0.22,
  },
  crew: {
    root: 123.5,
    chord: [1, 1.26, 1.5],
    brightness: 800,
    air: { filter: 'lowpass', frequency: 420, q: 0.4, volume: 0.06, sway: 0.07 },
    plucks: 0.4,
  },
  finale: {
    root: 110,
    chord: [1, 1.5, 2.52],
    brightness: 900,
    air: { filter: 'lowpass', frequency: 240, q: 0.4, volume: 0.09, sway: 0.05 },
    plucks: 0.5,
  },
};

/** A scene without a mood of its own borrows the one of the cinema. */
export const moodOf = (sceneId: string): Mood => MOODS[sceneId] ?? CINEMA;
