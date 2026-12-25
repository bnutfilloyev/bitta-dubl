/**
 * Full-size textures that look the same at half size on the small screen of a phone. In frozen
 * pictures of the film fewer than 0.3 % of the pixels change visibly.
 */
export const HALF_IS_ENOUGH: Partial<Record<string, string[]>> = {
  'magic-cap': ['dyn_cap'],
  clockwork: ['dyn_hands'],
  giant: ['bake_env', 'bake_props', 'bake_rig', 'bake_hero', 'bake_drop', 'dyn_fan', 'dyn_cutter'],
  classroom: ['bake_hero', 'dyn_arm', 'dyn_key', 'dyn_lamp', 'dyn_globe'],
  'screen-wall': ['bake_props', 'bake_floor', 'bake_glow', 'dyn_cab', 'dyn_trim', 'dyn_table'],
  'mountain-lake': [
    'bake_env',
    'bake_hero',
    'bake_sky',
    'bake_drop',
    'dyn_tree',
    'dyn_fan',
    'dyn_deer',
  ],
  'mayors-chair': [
    'bake_env',
    'bake_hero',
    'dyn_ph0',
    'dyn_ph1',
    'dyn_ph2',
    'dyn_hs0',
    'dyn_hs1',
    'dyn_hs2',
  ],
  'little-house': ['bake_env', 'bake_wall', 'bake_props', 'bake_hero', 'bake_shav'],
  crew: ['bake_floor', 'bake_env', 'bake_hero'],
  finale: ['bake_hero', 'bake_props'],
};

export const isHalfEnoughOnPhone = (set: string, texture: string) =>
  HALF_IS_ENOUGH[set]?.includes(texture) ?? false;
