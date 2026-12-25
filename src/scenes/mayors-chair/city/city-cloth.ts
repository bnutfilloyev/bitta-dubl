import type { SetNode } from '../../../engine/types';
import '../chunks';
import type { SharedUniforms } from '../shared-uniforms';
import cityCloth from './city-cloth.glsl?raw';

/** The painted cloth with the old city: its windows wake up, and the wave tints it a little. */
export function wakeCityCloth({ mesh }: SetNode, shared: SharedUniforms) {
  mesh.material.extend({
    key: 'mayors-chair city',
    uniforms: { ...shared, uPaintShare: { value: 0.12 }, uBurnShare: { value: 0 } },
    declarations: `#include <mayors_chair_paint>\n${cityCloth}`,
    light: 'light = wakeCity(light);',
    finish: 'light = max(wetPaint(light, facing), 0.0);',
  });
}
