import * as THREE from 'three';
import { plateau, smoothstep } from '../../../engine/math';
import type { Quality } from '../../../engine/types';
import type { Moment } from '../moment';
import type { SharedUniforms } from '../shared-uniforms';
import bankVertex from './bank.vert.glsl?raw';
import { Billows } from './billows';
import columnVertex from './column.vert.glsl?raw';
import plumeVertex from './plume.vert.glsl?raw';
import puffsVertex from './puffs.vert.glsl?raw';

type Kind = 'bank' | 'column' | 'puffs' | 'plume';

const COUNTS: Record<Quality['tier'], Record<Kind, number>> = {
  high: { bank: 13, column: 20, puffs: 12, plume: 22 },
  mid: { bank: 10, column: 14, puffs: 9, plume: 16 },
  low: { bank: 7, column: 11, puffs: 7, plume: 12 },
};

/** The soft dust in which the grains of the giant fly. */
export class StormDust extends THREE.Group {
  private readonly bank: Billows;
  private readonly column: Billows;
  private readonly puffs: Billows;
  private readonly plume: Billows;
  private readonly handLevel = { value: 0 };

  constructor(shared: SharedUniforms, tier: Quality['tier']) {
    super();
    const counts = COUNTS[tier];
    this.bank = new Billows(
      { vertexShader: bankVertex, count: counts.bank, warmth: 0, series: 0 },
      shared,
    );
    this.column = new Billows(
      { vertexShader: columnVertex, count: counts.column, warmth: 1, series: 1 },
      shared,
    );
    this.puffs = new Billows(
      { vertexShader: puffsVertex, count: counts.puffs, warmth: 0, series: 2 },
      { ...shared, uHandLevel: this.handLevel },
    );
    this.plume = new Billows(
      { vertexShader: plumeVertex, count: counts.plume, warmth: 1, series: 3 },
      shared,
    );
    this.add(this.bank, this.column, this.puffs, this.plume);
  }

  update({ t, eroded, airLevel }: Moment) {
    this.bank.show((0.45 + 0.55 * smoothstep(0.1, 0.4, t)) * airLevel);
    this.column.show(plateau(t, 0.22, 0.3, 0.46, 0.6) * airLevel);
    // round his feet when he comes up, round his hand when it lands
    this.puffs.show(plateau(t, 0.36, 0.56, 0.8, 0.9) * airLevel);
    this.handLevel.value = plateau(t, 0.715, 0.755, 0.8, 0.88) * airLevel;
    this.plume.visible = eroded > 0;
  }
}
