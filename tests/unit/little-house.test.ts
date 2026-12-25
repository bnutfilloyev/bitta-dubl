import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import type { SetInfo } from '../../src/engine/types';
import { Board } from '../../src/scenes/little-house/house/board';
import { buildingAt, LEAVES_AT } from '../../src/scenes/little-house/house/building';
import { readBoard, type LittleHouseExtra } from '../../src/scenes/little-house/layout';
import { sunSpotAt } from '../../src/scenes/little-house/light/sun-path';

const info = JSON.parse(readFileSync('public/sets/little-house/set.json', 'utf8')) as SetInfo;
const boards = (info.extra as LittleHouseExtra).boards.map(
  (board, i) => new Board(readBoard(board), i),
);

function placeAt(board: Board, t: number) {
  const place = { position: new THREE.Vector3(), rotation: new THREE.Quaternion() };
  board.placeAt(board.progressAt(t), 0, place);
  return place;
}

/** A quaternion and its negative are the same turn. */
const isSameTurn = (a: THREE.Quaternion, b: THREE.Quaternion) => Math.abs(a.dot(b)) > 0.9999;

describe('the building', () => {
  test('has a moment for every baked board', () => {
    expect(LEAVES_AT).toHaveLength(boards.length);
  });

  test('takes the boards one after the other', () => {
    expect(LEAVES_AT).toEqual([...LEAVES_AT].sort((a, b) => a - b));
    expect(boards[boards.length - 1].settlesAt).toBeLessThan(0.8);
  });

  test('starts with a full stack and ends with a whole house', () => {
    expect(buildingAt(0.3)).toEqual({ stack: 1, walls: 0, roof: 0, finished: 0, shadow: 0 });
    expect(buildingAt(0.81)).toEqual({ stack: 0, walls: 1, roof: 1, finished: 1, shadow: 1 });
  });
});

test('every board goes from its place in the stack to its seat', () => {
  for (const board of boards) {
    const { stacked, built } = board.plan;
    const before = placeAt(board, 0.3);
    const after = placeAt(board, 0.8);
    expect(before.position.distanceTo(stacked.position)).toBeLessThan(1e-6);
    expect(isSameTurn(before.rotation, stacked.rotation)).toBe(true);
    expect(after.position.distanceTo(built.position)).toBeLessThan(1e-6);
    expect(isSameTurn(after.rotation, built.rotation)).toBe(true);
  }
});

test('the sun moves to the left all day and never turns back', () => {
  const path = Array.from({ length: 501 }, (_, i) => sunSpotAt(i / 500, new THREE.Vector3()).x);
  expect(path).toEqual([...path].sort((a, b) => b - a));
});
