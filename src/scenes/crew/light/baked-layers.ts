import * as THREE from 'three';
import type { SurfaceExtension } from '../../../engine/baked-surface';
import { smoothstep } from '../../../engine/math';
import { textureUniform } from '../../../engine/texture-uniform';
import type { SceneContext } from '../../../engine/types';
import canvas from '../chairs/canvas.glsl?raw';
import canvasVertex from '../chairs/canvas.vert.glsl?raw';
import '../chunks';
import { CHAIRS } from '../cues';
import type { Chair, Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import layers from './baked-layers.glsl?raw';
import floorSheen from './floor-sheen.glsl?raw';
import lampHoles from './lamp-holes.glsl?raw';
import outside from './outside.glsl?raw';

type SurfaceCode = Omit<SurfaceExtension, 'uniforms' | 'light' | 'finish'>;

/** What single parts of the set need on top of the three layers. */
const SPECIAL_PARTS: Record<string, SurfaceCode | undefined> = {
  bake_env: {
    key: 'crew outside',
    declarations: outside,
    baked: 'if (isBehindWall()) discard;',
  },
  bake_floor: {
    key: 'crew floor',
    declarations: floorSheen,
    baked: 'light += floorSheen();',
  },
  bake_stage: {
    key: 'crew stage',
    declarations: lampHoles,
    baked: 'if (isLampHead()) discard;',
  },
  bake_canvas: {
    key: 'crew canvas',
    vertexDeclarations: canvasVertex,
    vertexShape: 'transformed += clothOffset(aCloth, uTime);',
    vertexMain: 'passBulge();',
    declarations: canvas,
    baked: 'light = canvasLight(light);',
  },
};

const FAINT_BULB = new THREE.Color(1, 0.5, 0.2);
const WHITE = new THREE.Color(1, 1, 1);

/** A lamp over a pale canvas needs less light. */
const strengthOver = ({ cloth: [red, green, blue] }: Chair) =>
  red + green + blue > 1.2 ? 1.02 : 1.3;

/**
 * The baked light of the set in three layers: the lamps, the evening, and the light from the centre
 * of the stage. The lamp layer is split up again, so that every lamp lights its own chair.
 */
export class BakedLayers {
  private readonly lampLight = Array.from({ length: CHAIRS }, () => new THREE.Color(0, 0, 0));

  constructor(
    private readonly context: SceneContext,
    private readonly layout: Layout,
    { uEvening, uCenterLight }: SharedUniforms,
  ) {
    const { group, nodes, uniforms } = context;
    const { chairs, door } = layout;
    const shared = {
      uEvening,
      uCenterLight,
      uWorldToSet: uniforms.uWorldToSet,
      uEye: uniforms.uEye,
      uBulbs: { value: chairs.map(({ lamp }) => group.localToWorld(lamp.clone())) },
      uLampAxes: {
        value: chairs.map(({ lamp, seat }) =>
          lamp.clone().sub(seat).transformDirection(group.matrixWorld),
        ),
      },
      uLampLight: { value: this.lampLight },
      uChairFacing: { value: chairs.map(({ back }) => back.facing) },
      uDoor: { value: door },
    };
    for (const [part, { mesh }] of Object.entries(nodes)) {
      const special = SPECIAL_PARTS[part];
      mesh.material.extend({
        key: 'crew',
        ...special,
        uniforms: { ...shared, ...this.layersOf(part) },
        declarations: layers + (special?.declarations ?? ''),
        baked: `light = bakedLayers(light, vMapUv);\n${special?.baked ?? ''}`,
      });
    }
  }

  update({ t, lamps }: Moment) {
    const groupBoost = 1 + 0.22 * smoothstep(0.655, 0.73, t);
    this.lampLight.forEach((light, i) => {
      const level = lamps[i];
      light
        .lerpColors(FAINT_BULB, WHITE, smoothstep(0.05, 0.85, level))
        .multiplyScalar(level * strengthOver(this.layout.chairs[i]) * groupBoost);
    });
  }

  /** The names of their textures end in _b and _c. */
  private layersOf(part: string) {
    return {
      uEveningLayer: textureUniform(this.context, `${part}_b`),
      uEveningRange: { value: this.layout.eveningRanges[part] },
      uCenterLayer: textureUniform(this.context, `${part}_c`),
      uCenterRange: { value: this.layout.centerLightRanges[part] },
      uCenterIsClipped: { value: part === 'bake_floor' ? 1 : 0 },
    };
  }
}
