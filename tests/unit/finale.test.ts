import * as THREE from 'three';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { BakedUniforms } from '../../src/engine/baked-surface';
import type { Engine } from '../../src/engine/engine';
import { ARRIVAL, cameraKeyToRow } from '../../src/engine/ring';
import { FarSets } from '../../src/finale/far-sets';
import { Finale } from '../../src/finale/finale';
import { SCENES } from '../../src/scenes';

const uniformsOf = vi.hoisted(() => new Map<string, BakedUniforms>());

vi.mock('../../src/engine/baked-set', () => ({
  loadSet: (id: string, uniforms: BakedUniforms) => {
    uniformsOf.set(id, uniforms);
    return Promise.resolve({ root: new THREE.Group(), nodes: { bake_stage: {} } });
  },
}));

/** What the last shot needs of the engine. */
function createEngine({ reducedMotion = false, time = 0 } = {}) {
  const camera = new THREE.PerspectiveCamera();
  const engine: unknown = {
    camera,
    lastCameraRow: cameraKeyToRow(ARRIVAL, 0, SCENES.length - 1),
    position: 0,
    quality: { reducedMotion },
    rig: { camera, pointer: new THREE.Vector2(1, 1) },
    scene: new THREE.Scene(),
    slots: SCENES.map((def, seat) => ({ def, seat, end: 1, group: new THREE.Group() })),
    time,
    titles: 0,
    warmup: { prepare: () => Promise.resolve() },
  };
  return engine as Engine;
}

describe('the relays of the far lamps', () => {
  const click = vi.fn();
  let farSets: FarSets;

  beforeEach(async () => {
    click.mockReset();
    farSets = new FarSets(createEngine(), click);
    await farSets.load();
  });

  test('click once for every lamp, forwards and backwards', () => {
    const shot = Array.from({ length: 501 }, (_, i) => i / 500);
    for (const t of shot) farSets.update(t);
    expect(click).toHaveBeenCalledTimes(SCENES.length);
    for (const t of shot.reverse()) farSets.update(t);
    expect(click).toHaveBeenCalledTimes(SCENES.length * 2);
  });

  test('do not click when a cut skips the lamps', () => {
    farSets.update(1);
    farSets.update(0);
    expect(click).not.toHaveBeenCalled();
  });
});

test('a second viewing starts with the rail as dark as the first one', async () => {
  const finale = new Finale(createEngine());
  await finale.loadRail();
  const { uPower } = uniformsOf.get('rail')!;
  finale.hide();
  const atFirst = uPower.value;
  finale.update(1);
  expect(uPower.value).toBeGreaterThan(atFirst);
  finale.hide();
  expect(uPower.value).toBe(atFirst);
});

test('the camera above the reel moves by itself, but not with reduced motion', () => {
  const cameraAt = (time: number, reducedMotion: boolean) => {
    const engine = createEngine({ time, reducedMotion });
    new Finale(engine).update(1);
    const { position, quaternion } = engine.camera;
    return [...position, ...quaternion];
  };
  expect(cameraAt(39, false)).not.toEqual(cameraAt(0, false));
  expect(cameraAt(39, true)).toEqual(cameraAt(0, true));
});
