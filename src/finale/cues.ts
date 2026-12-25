/** The moments of the last shot, as shares of it. The camera keys are in crane-shot.ts. */
export const CUES = {
  /** the camera turns round over the dark stage, light and dust come up over the chair */
  chairLit: [0.02, 0.14],
  chairAir: [-0.02, 0.16],
  /** the chair catches the eye of the camera */
  chairSeen: [0.13, 0.17],
  /** from behind the chair the camera looks up at the sets */
  setsSeen: [0.525, 0.6],
  /** the lamps of the sets strike one after the other */
  firstLamp: 0.565,
  /** the camera begins to rise */
  craneStarts: 0.72,
  /** the camera turns straight down */
  lookDown: [0.735, 0.8],
  railBrightens: [0.7, 0.9],
  /** seen from above, the stage becomes a reel of film */
  reelShows: [0.765, 0.91],
  chairFades: [0.8, 0.92],
  overhead: [0.8, 0.95],
  /** the higher the camera, the further the pointer moves it */
  pointerReach: [0.75, 0.95],
  sway: [0.86, 1],
} as const;
