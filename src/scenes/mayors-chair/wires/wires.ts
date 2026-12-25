import * as THREE from 'three';
import { interleavedPoints } from '../../../effects/points';
import { lerp } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import { GlowingPoints, randomFlights } from '../glowing-points';
import { nextTo, type Layout } from '../layout';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import shortCircuitVertex from './short-circuit.vert.glsl?raw';
import wireSparksVertex from './wire-sparks.vert.glsl?raw';

const SPARKS_PER_METRE = 16;

/** The wires of the lane: pulses run away from the pole, and a bad contact on it spits sparks. */
export class Wires extends THREE.Group {
  private readonly sparks: GlowingPoints;
  private readonly shortCircuit: GlowingPoints;

  constructor(
    { anchors, quality: { particles } }: SceneContext,
    { wires }: Layout,
    shared: SharedUniforms,
  ) {
    super();
    this.sparks = createWireSparks(wires, shared, SPARKS_PER_METRE * lerp(0.55, 1, particles));
    const badContact = nextTo(anchors.power_pole, -0.1, -0.55, 0.2);
    this.shortCircuit = new GlowingPoints(
      randomFlights(Math.round(130 * particles) + 20),
      shortCircuitVertex,
      shared,
      { uContact: { value: badContact } },
    );
    this.add(this.sparks, this.shortCircuit);
  }

  update({ wires, shortCircuit, presence }: Moment) {
    this.sparks.update(wires * presence);
    this.shortCircuit.update(shortCircuit * presence);
  }
}

function createWireSparks(
  wires: THREE.CatmullRomCurve3[],
  shared: SharedUniforms,
  perMetre: number,
) {
  const rows = wires.flatMap((wire, number) => {
    const length = wire.getLength();
    const count = Math.round(length * perMetre);
    return Array.from({ length: count }, (_, i) => {
      const place = i / count;
      return [...wire.getPoint(place).toArray(), place * length, number, Math.random()];
    });
  });
  const layout = { position: 3, aMetres: 1, aWire: 1, aSeed: 1 };
  const geometry = interleavedPoints(new Float32Array(rows.flat()), layout);
  return new GlowingPoints(geometry, wireSparksVertex, shared);
}
