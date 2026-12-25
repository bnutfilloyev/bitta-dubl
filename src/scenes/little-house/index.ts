import { Glow } from '../../effects/glow';
import type { SceneDef } from '../../engine/types';
import { Motes } from './air/motes';
import { Savings } from './air/savings';
import { SettlingDust } from './air/settling-dust';
import { Shavings } from './air/shavings';
import { Stove } from './air/stove';
import { CAMERA, UPRIGHT_CAMERA } from './camera';
import { Board } from './house/board';
import { House } from './house/house';
import { readLayout } from './layout';
import { Lantern } from './light/lantern';
import { RoomLight } from './light/room-light';
import { SunShaft } from './light/sun-shaft';
import { WindowSky } from './light/window-sky';
import { momentOf } from './moment';
import { createSharedUniforms, updateSharedUniforms } from './shared-uniforms';
import { Backdrop } from './surfaces/backdrop';
import { StillSurfaces } from './surfaces/still-surfaces';

/**
 * One day passes over a carpenter's bench. A shaft of light falls through the lattice of the window
 * and moves across floor, bench and house, turquoise at dawn, then gold. The savings leave their
 * tin box as gold dust, and a stack of boards becomes a small house. The last red sun goes, a lamp
 * comes on inside, and the little house throws its own stars back into the room.
 */
export const littleHouse: SceneDef = {
  id: 'little-house',
  length: 3.6,
  exposure: 1.4,
  grade: {
    saturation: 1,
    contrast: 1.1,
    lift: [0.002, 0.003, 0.005],
    gain: [1.03, 1, 0.96],
    bloom: 0.8,
    vignette: 0.55,
    grain: 0.05,
  },
  camera: CAMERA,
  uprightCamera: UPRIGHT_CAMERA,
  uprightBelow: 0.8,
  setup(context) {
    const { group, nodes, anchors, quality } = context;
    const layout = readLayout(context);
    const shared = createSharedUniforms(context, layout);
    const boards = layout.boards.map((plan, i) => new Board(plan, i));

    const roomLight = new RoomLight(layout, shared);
    const surfaces = new StillSurfaces(context, layout, shared);
    const backdrop = new Backdrop(nodes.bake_drop);
    const house = new House(context, layout, boards, shared);
    const windowSky = new WindowSky(layout.window.center, shared);
    const sunShaft = new SunShaft(shared, quality);
    const lantern = new Lantern(anchors.house_lamp, layout.houseToSet, shared, quality);
    const motes = new Motes(shared, quality);
    const settlingDust = new SettlingDust(boards, shared, quality);
    const savings = new Savings(context, layout.stack, shared);
    const shavings = new Shavings(layout, boards, shared, quality);
    const stove = new Stove(context, shared);
    const stageLamp = new Glow(anchors.stage_lamp, 1.1, '#ffc78a', 0.8);
    group.add(house, windowSky, sunShaft, lantern, motes, settlingDust);
    group.add(savings, shavings, stove, stageLamp);

    return {
      update(frame) {
        const moment = momentOf(frame, context);
        updateSharedUniforms(shared, moment);
        roomLight.update(moment);
        surfaces.update(moment);
        backdrop.update(moment);
        house.update(moment);
        windowSky.update(moment);
        sunShaft.update(moment);
        lantern.update(moment);
        savings.update(moment);
        stove.update(moment);
        stageLamp.update(moment.stageLamp * moment.airLevel);
      },
    };
  },
};
