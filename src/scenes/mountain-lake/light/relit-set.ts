import type { SceneContext, SetNode } from '../../../engine/types';
import '../chunks';
import { treeSpace } from '../plants/tree-space';
import type { SharedUniforms } from '../shared-uniforms';
import relitSurface from './relit-surface.glsl?raw';

const RELIGHT = 'light = relight(light, texel.rgb * texel.rgb * uRange, facing);';

/** What changes on the baked surfaces: dusk, dawn, the headlights and the wind in the poplar. */
export function relightSet({ nodes }: SceneContext, shared: SharedUniforms) {
  for (const node of [nodes.bake_env, nodes.bake_hero]) relight(node, shared, false);
  relight(nodes.bake_props, shared, true);
  for (const node of [nodes.bake_drop, nodes.bake_sky]) relightBackdrop(node, shared);
  relightTree(nodes.dyn_tree, shared);
  cleanStage(nodes.bake_stage);
}

function relight({ mesh }: SetNode, shared: SharedUniforms, hasLamps: boolean) {
  mesh.material.extend({
    key: 'mountain-lake relit',
    uniforms: { ...shared, uHasLamps: { value: hasLamps ? 1 : 0 } },
    declarations: relitSurface,
    finish: RELIGHT,
  });
}

function relightBackdrop({ mesh }: SetNode, shared: SharedUniforms) {
  mesh.material.extend({
    key: 'mountain-lake backdrop',
    uniforms: shared,
    declarations: `
      #include <mountain_lake_backdrop>
      uniform mat4 uWorldToSet;`,
    finish: `
      vec3 point = (uWorldToSet * vec4(vPositionWorld, 1.0)).xyz;
      vec3 paint = light / max(uPower, 1e-3);
      light = lightBackdrop(paint, point.x, heightOnBackdrop(point.y)) * uPower;`,
  });
}

/** The baked trunk bends in the same wind as the live twigs and leaves on it. */
function relightTree({ mesh }: SetNode, shared: SharedUniforms) {
  mesh.material.extend({
    key: 'mountain-lake tree',
    uniforms: { ...shared, ...treeSpace(mesh), uHasLamps: { value: 0 } },
    vertexDeclarations: `
      #include <mountain_lake_tree_sway>
      uniform mat4 uMeshToTree, uTreeToMesh;`,
    vertexShape: `
      vec3 swayed = sway((uMeshToTree * vec4(transformed, 1.0)).xyz);
      transformed = (uTreeToMesh * vec4(swayed, 1.0)).xyz;`,
    declarations: relitSurface,
    finish: RELIGHT,
  });
}

/** The floor is nearly black, and the small textures keep only blocks of colour there. */
function cleanStage({ mesh }: SetNode) {
  mesh.material.extend({
    key: 'mountain-lake stage',
    uniforms: {},
    baked: `
      float luma = dot(texel.rgb, vec3(0.30, 0.59, 0.11));
      vec3 neutral = luma * vec3(0.95, 0.99, 1.10);
      texel.rgb = mix(neutral, texel.rgb, smoothstep(0.16, 0.34, luma));
      light = texel.rgb * texel.rgb * uRange;`,
  });
}
