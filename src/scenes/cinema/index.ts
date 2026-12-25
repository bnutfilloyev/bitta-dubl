import * as THREE from 'three';
import { Dust } from '../../effects/dust';
import { Glow } from '../../effects/glow';
import { ProjectorBeam } from '../../effects/projector-beam';
import { lerp, smoothstep } from '../../engine/math';
import type { Quality, SceneDef } from '../../engine/types';
import { CinemaScreen } from './cinema-screen';

const BEAM_STEPS: Record<Quality['tier'], number> = { high: 20, mid: 14, low: 9 };

/** The camera starts inside the beam, whose haze would veil the projector. Here it steps out. */
const OUT_OF_BEAM = [0.1, 0.2] as const;

/** Radians per second. */
const REEL_SPEED = { full: 1.5, takeUp: 1.9 };

/** An empty cinema. The projector strikes, its beam crosses the hall, the title burns in. */
export const cinema: SceneDef = {
  id: 'cinema',
  length: 3,
  exposure: 1.35,
  grade: {
    saturation: 0.98,
    contrast: 1.1,
    gain: [1.04, 1, 0.95],
    bloom: 1.05,
    vignette: 0.62,
    grain: 0.065,
  },
  setup({ group, nodes, anchors, info, quality, uniforms, camera }) {
    const { lens } = anchors;
    const [width, height] = info.extra.screen_size as [number, number];

    const screen = new CinemaScreen(width, height);
    screen.position.copy(anchors.screen);
    const beam = new ProjectorBeam({
      lens,
      screen: anchors.screen,
      width,
      height,
      frame: screen.titles,
      color: '#ffe0b0',
      intensity: 0.3,
      steps: BEAM_STEPS[quality.tier],
    });
    const motes = new Dust({
      center: new THREE.Vector3(-0.6, 2.4, -6.5),
      size: new THREE.Vector3(5, 3.6, 10),
      count: Math.round(3200 * quality.particles),
      color: '#ffe7c4',
      pointSize: 2.4,
      ambient: 0.012,
      cone: { from: lens, to: anchors.screen, startRadius: 0.06, endRadius: 3.1 },
    });
    const flare = new Glow(lens.clone().setZ(lens.z - 0.02), 1.05, '#ffe3b8', 1.9);
    group.add(screen, beam, motes, flare);

    const lensWorld = group.localToWorld(lens.clone());
    const beamDirection = new THREE.Vector3(0, 0, -1).transformDirection(group.matrixWorld);
    const toCamera = new THREE.Vector3();
    let warmUp = 0;

    return {
      update({ t, dt, time, presence }) {
        warmUp = Math.min(1, warmUp + dt * 0.8);
        const lamp = arcLamp(warmUp);
        const level = lamp * presence;
        const burn = smoothstep(0.34, 0.62, t);

        nodes.dyn_reelA.rotation.x = time * REEL_SPEED.full;
        nodes.dyn_reelB.rotation.x = time * REEL_SPEED.takeUp;
        const haze = smoothstep(...OUT_OF_BEAM, t) * (1 - 0.55 * smoothstep(0.4, 0.64, t));
        beam.update(level * haze, time, burn);
        motes.update(level * 1.4, time);
        screen.update(level * smoothstep(0.1, 0.32, t), burn, time);

        // the lens dazzles only when the camera looks into it
        toCamera.copy(camera.position).sub(lensWorld).normalize();
        const facing = Math.max(0, beamDirection.dot(toCamera));
        const flicker = 0.94 + 0.06 * Math.sin(time * 40);
        flare.update(level * (0.1 + 0.2 * facing ** 9) * flicker);
        uniforms.uPower.value *= lerp(0.55, 1, lamp);
      },
    };
  },
};

/** The arc catches once, goes out, then burns. */
function arcLamp(warmUp: number) {
  const burning = (warmUp > 0.12 && warmUp < 0.21) || warmUp > 0.36;
  return burning ? warmUp : warmUp * 0.35;
}
