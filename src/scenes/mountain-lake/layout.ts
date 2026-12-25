/**
 * Measures of the set that scripts and shaders both have to know, in metres and set space.
 * A test compares the backdrop with set.json.
 */

export const WATER_LEVEL = 0.22;

export const TREE_HEIGHT = 4.75;

/** The painted mountains hang behind the lake on a curved rail. */
export const BACKDROP = {
  width: 16,
  height: 5.3,
  bottom: -0.55,
  /** how far away its middle is */
  distance: 13,
  /** how much nearer its sides are */
  curve: 2,
};

/** The road crosses the set from left to right and bends away from the rail. */
export const ROAD = {
  distance: 4.13,
  /** x where the bend begins */
  bendsFrom: -4.4,
  bend: 0.03,
  /** metres that it climbs per metre, to the right of the tree */
  climb: 0.014,
};
