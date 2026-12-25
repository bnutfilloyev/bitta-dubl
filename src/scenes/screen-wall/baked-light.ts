import type { SceneContext } from '../../engine/types';

/** Lets a shader of this scene read the light that was baked for a part of the set. */
export const bakedLightOf = ({ nodes, info }: SceneContext, part: string) => ({
  uBakedLight: { value: nodes[part].mesh.material.map },
  uBakedRange: { value: info.nodes[part].range },
});
