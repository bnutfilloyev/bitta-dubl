import * as THREE from 'three';
import type { SceneDef } from '../../engine/types';
import { SandGiant } from './body/sand-giant';
import { CAMERA, UPRIGHT_BELOW, UPRIGHT_CAMERA } from './camera';
import { Foreground } from './ground/foreground';
import { Grass } from './ground/grass';
import { Ground } from './ground/ground';
import { SandStreams } from './ground/sand-streams';
import { momentOf } from './moment';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';
import { KeyLamp } from './stage/key-lamp';
import { SetLight } from './stage/set-light';
import { WindMachine } from './stage/wind-machine';
import { LampCover } from './storm/lamp-cover';
import { StormDust } from './storm/storm-dust';
import { StormVeil } from './storm/storm-veil';

/**
 * A village in the steppe, in front of a painted sandstorm. The sand starts to run, rises into a
 * whirlwind behind the houses and packs into a giant. He bends down to the boy and lays his open
 * hand on the ground, his eyes light up, and the wind carries him off, from the horns down.
 */
export const giant: SceneDef = {
  id: 'giant',
  length: 3.8,
  exposure: 1.32,
  grade: {
    saturation: 1.12,
    contrast: 1.2,
    lift: [0.004, 0.004, 0.001],
    gain: [1.05, 1.02, 0.86],
    bloom: 0.8,
    vignette: 0.66,
  },
  camera: CAMERA,
  uprightCamera: UPRIGHT_CAMERA,
  uprightBelow: UPRIGHT_BELOW,
  setup(context) {
    const { group, anchors, quality, renderer } = context;
    const shared = createSharedUniforms(context);
    const ground = new Ground(context.info);

    const setLight = new SetLight(context);
    const windMachine = new WindMachine(context, shared);
    const keyLamp = new KeyLamp(context);
    const streams = new SandStreams(ground, anchors.hand, shared);
    const foreground = new Foreground(shared);
    const veil = new StormVeil(shared);
    const lampCover = new LampCover(anchors.key_lamp, shared);
    const dust = new StormDust(shared, quality.tier);
    group.add(windMachine, keyLamp, streams, foreground, veil, lampCover, dust);

    let sandGiant: SandGiant | undefined;
    void context.loadBuffer('points.bin').then((file) => {
      sandGiant = new SandGiant(context, file, ground, shared);
      group.add(sandGiant);
    });
    void context.loadBuffer('grass.bin').then((file) => {
      group.add(new Grass(file, shared, quality.tier));
    });

    const canvasSize = new THREE.Vector2();
    return {
      update(frame) {
        const moment = momentOf(frame, context);
        updateSharedUniforms(shared, moment, renderer.getDrawingBufferSize(canvasSize).y);
        setLight.update(moment);
        windMachine.update(moment);
        keyLamp.update(moment);
        streams.update(moment);
        foreground.update(moment);
        veil.update(moment);
        lampCover.update(moment);
        dust.update(moment);
        sandGiant?.update(moment);
      },
    };
  },
};
