import type { SceneContext } from '../../../engine/types';
import type { Blackboard } from '../blackboard/blackboard';
import '../chunks';
import type { RoomLamps } from './room-lamps';
import roomLight from './room-light.glsl?raw';
import sunOnFloor from './sun-on-floor.glsl?raw';
import type { Sunlight } from './sunlight';

/** The night depends on the light as it was baked, so the level of the lamps is taken out first. */
const lit = (daylight: string) => `
  vec3 baked = light / max(uPower, 1e-3);
  light = lightRoom(baked, ${daylight}) * uPower;`;

/** Lets the baked surfaces go dark and catch the light of lamps and drawings. */
export function lightSurfaces(
  { nodes, uniforms }: SceneContext,
  sunlight: Sunlight,
  lamps: RoomLamps,
  board: Blackboard,
) {
  const { uDarkness } = sunlight.uniforms;
  const surface = {
    key: `classroom ${lamps.count}`,
    uniforms: { ...lamps.uniforms, uDarkness },
    declarations: `const int ROOM_LAMPS = ${lamps.count};\n${roomLight}`,
    light: lit('baked'),
  };
  const { bake_drop, bake_stage, dyn_lamp, ...others } = nodes;
  for (const { mesh } of Object.values(others)) mesh.material.extend(surface);
  // the pendant is a lamp itself, the night does not reach its shade
  dyn_lamp.mesh.material.extend({
    ...surface,
    uniforms: { ...surface.uniforms, uDarkness: { value: 0 } },
  });
  bake_stage.mesh.material.extend({
    key: `${surface.key} floor`,
    uniforms: { ...surface.uniforms, ...sunlight.uniforms, uWorldToSet: uniforms.uWorldToSet },
    declarations: surface.declarations + sunOnFloor,
    light: lit('sunOnFloor(baked)'),
  });
  bake_drop.mesh.material.extend({
    ...surface,
    key: `${surface.key} blackboard`,
    uniforms: { ...surface.uniforms, ...board.uniforms },
    declarations: surface.declarations + board.declarations,
    baked: 'light = wipeBoard(map, vMapUv, texel.rgb * texel.rgb) * uRange;',
  });
}
