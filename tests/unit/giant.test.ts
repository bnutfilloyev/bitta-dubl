import { readFileSync } from 'node:fs';
import type * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { fromBlender } from '../../src/engine/ring';
import type { SetInfo, Vec3 } from '../../src/engine/types';
import { poseAt } from '../../src/scenes/giant/body/gestures';
import { readPoints } from '../../src/scenes/giant/body/points-file';
import { Skeleton } from '../../src/scenes/giant/body/skeleton';
import { cuesAt } from '../../src/scenes/giant/cues';

const SET = 'public/sets/giant';
const TIMELINE = Array.from({ length: 201 }, (_, i) => i / 200);

const sculpture = readPoints(new Uint8Array(readFileSync(`${SET}/points.bin`)).buffer);
const { joints } = sculpture;

test('the sculpture knows no other bones than the skeleton', () => {
  const { bones } = new Skeleton(joints);
  const { array, count } = sculpture.attributes.aSkin;
  expect(count).toBe(sculpture.count);
  for (let i = 0; i < count; i++) {
    expect(Math.max(array[i * 4], array[i * 4 + 1])).toBeLessThan(bones.length);
  }
});

describe('the skeleton', () => {
  const skeleton = new Skeleton(joints);
  const [upperArm, forearm, hand, fingers] = skeleton.bones.slice(4, 8);
  const placeOf = (joint: Vec3, bone: THREE.Matrix4) => fromBlender(joint).applyMatrix4(bone);

  test('keeps the joints of the arm together in every pose', () => {
    for (const t of TIMELINE) {
      skeleton.take(poseAt(t, t * 60));
      const gaps = [
        placeOf(joints.elbow, upperArm).distanceTo(placeOf(joints.elbow, forearm)),
        placeOf(joints.wrist, forearm).distanceTo(placeOf(joints.wrist, hand)),
        placeOf(joints.knuckles, hand).distanceTo(placeOf(joints.knuckles, fingers)),
      ];
      expect(Math.max(...gaps)).toBeLessThan(1e-6);
    }
  });

  test('lays the hand down where its shadow lies', () => {
    const { anchors } = JSON.parse(readFileSync(`${SET}/set.json`, 'utf8')) as SetInfo;
    const shadow = fromBlender(anchors.hand).sub(fromBlender(anchors.giant));
    skeleton.take(poseAt(0.76, 0));
    const knuckles = placeOf(joints.knuckles, hand);
    expect(Math.hypot(knuckles.x - shadow.x, knuckles.z - shadow.z)).toBeLessThan(0.2);
    expect(knuckles.y).toBeGreaterThan(shadow.y);
  });
});

test('the giant is not there at first and gone at the end', () => {
  expect(cuesAt(0, 0)).toMatchObject({ gathered: 0, eroded: 0, eyes: 0 });
  expect(cuesAt(0.7, 0)).toMatchObject({ gathered: 1, eroded: 0 });
  expect(cuesAt(1, 0)).toMatchObject({ eroded: 1, eyes: 0 });
});
