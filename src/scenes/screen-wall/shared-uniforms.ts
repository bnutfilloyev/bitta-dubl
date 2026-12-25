import * as THREE from 'three';
import type { SceneContext } from '../../engine/types';
import type { Covers } from './covers/covers';
import { WALL_HEIGHT, type Layout } from './layout';
import type { Moment } from './moment';
import type { WallProgramme } from './wall/programme';
import { mapScreens } from './wall/screen-table';
import { placeVanishingPoint } from './wall/vanishing-point';

/** The noise in the shaders gets coarse when the numbers grow large. */
const CLOCK_RESTARTS = 1000;

/** Left, bottom, width and height of the large cover on the wall, in metres. */
const LARGE_COVER_AREA = new THREE.Vector4(-5.45, -0.12, 10.9, 6.13);
/** Only the middle of the wall is in the picture there. */
const UPRIGHT_LARGE_COVER_AREA = new THREE.Vector4(-3.85, 1.12, 7.9, 4.44);

export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export function createSharedUniforms(
  { uniforms: { uPower, uEye, uWorldToSet }, quality }: SceneContext,
  { screens, wall, car, softbox, turntable }: Layout,
  { atlas, large }: Covers,
  programme: WallProgramme,
) {
  return {
    uPower,
    uEye,
    uWorldToSet,
    uClock: { value: 0 },

    uScreens: { value: programme.table },
    uScreenMap: { value: mapScreens(screens, wall) },
    uWall: { value: new THREE.Vector3(wall.radius, wall.halfAngle, WALL_HEIGHT) },
    uWallCenter: { value: wall.center },
    uWallLight: { value: programme.light },

    uCovers: { value: atlas.texture },
    uCoverGrid: { value: atlas.grid },
    uLargeCover: { value: large },
    uLargeCoverArea: { value: LARGE_COVER_AREA },

    uVanishingPoint: { value: new THREE.Vector2() },
    uTravel: { value: 0 },
    uStreetLayers: { value: quality.tier === 'low' ? 2 : 3 },
    uStreetLight: { value: 0 },

    uCarPosition: { value: new THREE.Vector2(car.position.x, car.position.z) },
    uCarNose: { value: new THREE.Vector2() },
    uTurntableHeight: { value: turntable.height },
    uHeadlights: { value: 0 },

    uSoftbox: { value: softbox.center },
    uSoftboxHalfSize: { value: new THREE.Vector2(softbox.width / 2, softbox.depth / 2) },
  };
}

export function updateSharedUniforms(
  shared: SharedUniforms,
  { time, travel, drive, airLevel, headlights, presence, eye, isUpright }: Moment,
  { car, wall }: Layout,
) {
  shared.uClock.value = time % CLOCK_RESTARTS;
  shared.uTravel.value = travel;
  shared.uStreetLight.value = drive * airLevel;
  shared.uHeadlights.value = headlights * presence;
  shared.uLargeCoverArea.value = isUpright ? UPRIGHT_LARGE_COVER_AREA : LARGE_COVER_AREA;
  placeVanishingPoint(shared.uVanishingPoint.value, eye, car, wall);
}
