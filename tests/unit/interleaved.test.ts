import * as THREE from 'three';
import { expect, test } from 'vitest';
import { interleavedInstances } from '../../src/effects/instances';
import { interleavedPoints } from '../../src/effects/points';

const ROWS = new Float32Array([1, 2, 3, 0.1, 4, 5, 6, 0.2]);

test('rows of numbers become points', () => {
  const { position, aSeed } = interleavedPoints(ROWS, { position: 3, aSeed: 1 }).attributes;
  expect(position.count).toBe(2);
  expect([position.getX(1), position.getY(1), position.getZ(1)]).toEqual([4, 5, 6]);
  expect(aSeed.getX(1)).toBeCloseTo(0.2);
});

test('rows of numbers place copies of a shape', () => {
  const blade = new THREE.PlaneGeometry();
  const grass = interleavedInstances(blade, ROWS, { aRoot: 3, aBend: 1 });
  expect(grass.attributes.position).toBe(blade.attributes.position);
  expect(grass.index).toBe(blade.index);
  expect(grass.attributes.aRoot.count).toBe(2);
  expect(grass.attributes.aBend.getX(0)).toBeCloseTo(0.1);
});
