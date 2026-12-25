import * as THREE from 'three';
import { lerp, plateau, smoothstep } from '../../../engine/math';
import type { SceneContext } from '../../../engine/types';
import type { Covers } from '../covers/covers';
import type { Layout, Screen } from '../layout';
import type { Moment } from '../moment';
import { randomOf } from '../random-of';
import { ChannelPlan } from './channels';
import { changesOf, cueAt, type ScreenCue } from './schedule';
import { ScreenTable } from './screen-table';

const STREET_COLOR = new THREE.Color(0.34, 0.17, 0.06);

interface PlannedScreen extends Screen {
  /** place in the list of screens from the largest to the smallest */
  rank: number;
  changes: number[];
  centerInWorld: THREE.Vector3;
  isLeft: boolean;
  /** its part in the light of its half of the wall */
  lightShare: number;
}

/** Decides for every frame what each screen shows, how bright it is and what light it throws. */
export class WallProgramme {
  /** what the shaders read */
  readonly table: ScreenTable;
  /** mean colour of the left and of the right half of the wall */
  readonly light: [left: THREE.Color, right: THREE.Color] = [new THREE.Color(), new THREE.Color()];

  private readonly screens: PlannedScreen[];
  private readonly channels: ChannelPlan;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly inPicture = new THREE.Vector3();
  private readonly color = new THREE.Color();

  constructor({ group, camera }: SceneContext, { screens }: Layout, covers: Covers) {
    this.table = new ScreenTable(screens);
    this.screens = planScreens(screens, group);
    this.channels = new ChannelPlan(covers);
    this.camera = camera;
  }

  update(moment: Moment) {
    const captions = captionsAt(moment.t, this.camera.aspect > 1);
    for (const half of this.light) half.setRGB(0, 0, 0);
    this.screens.forEach((screen, i) => {
      const cue = cueAt(screen.changes, moment.t);
      const calm = this.calmBehind(captions, screen);
      const brightness = brightnessOf(i, screen, cue, calm, moment);
      const isOnWall = screen.area !== undefined;
      const street = isOnWall ? cue.street : 0;

      const channelAfter = (programme: number) =>
        this.channels.channelOf(i, screen.rank, programme, isOnWall);
      const before = channelAfter(Math.max(cue.programme - 1, 0));
      const now = channelAfter(cue.programme);
      const tear = Math.max(cue.tear, badContact(i, moment.time)) * (1 - calm);
      this.table.write('channels', i, before, now, cue.progress, tear);
      this.table.write('levels', i, brightness, street, calm);

      const color = this.color.copy(this.channels.meanColor(now)).lerp(STREET_COLOR, street);
      this.light[screen.isLeft ? 0 : 1].add(color.multiplyScalar(brightness * screen.lightShare));
    });
  }

  /** Behind a caption the screens are dim and blurred. */
  private calmBehind(captions: { left: number; right: number }, { centerInWorld }: PlannedScreen) {
    const { x } = this.inPicture.copy(centerInWorld).project(this.camera);
    return Math.max(
      captions.left * smoothstep(-0.02, -0.42, x),
      captions.right * smoothstep(0.16, 0.46, x),
    );
  }
}

/** On an upright screen the captions stand below the wall. */
function captionsAt(t: number, isWide: boolean) {
  if (!isWide) return { left: 0, right: 0 };
  return {
    left: plateau(t, 0.24, 0.32, 0.622, 0.668),
    right: plateau(t, 0.665, 0.72, 0.9, 0.97),
  };
}

function planScreens(screens: Screen[], group: THREE.Group): PlannedScreen[] {
  const area = ({ width, height }: Screen) => width * height;
  const isLeft = ({ center }: Screen) => center.x < 0;
  const areaOf = (half: Screen[]) => half.reduce((sum, screen) => sum + area(screen), 0);
  const leftArea = areaOf(screens.filter(isLeft));
  const rightArea = areaOf(screens) - leftArea;
  const bySize = [...screens].sort((a, b) => area(b) - area(a));
  return screens.map((screen, i) => ({
    ...screen,
    rank: bySize.indexOf(screen),
    changes: changesOf(i, screen.across, screen.rise),
    centerInWorld: group.localToWorld(screen.center.clone()),
    isLeft: isLeft(screen),
    lightShare: area(screen) / (isLeft(screen) ? leftArea : rightArea),
  }));
}

function brightnessOf(
  index: number,
  { across, rise }: Screen,
  { crest, evenness }: ScreenCue,
  calm: number,
  { t, time, onePicture, brownout }: Moment,
) {
  // a slow swell rolls over the wall while the visitor scrolls
  const swell = Math.max(0, Math.sin(across * 2.6 + rise * 1.4 - t * 30)) ** 2;
  const many = 0.46 + 0.2 * randomOf(index * 2.9) + 0.26 * swell + 0.62 * crest;
  const one = 1.12 + 0.25 * crest;
  const level = lerp(lerp(many, one, onePicture), 1.05, evenness);
  const hum = 0.97 + 0.03 * Math.sin(time * (3 + randomOf(index) * 5) + index);
  return level * hum * (1 - 0.74 * calm) * (1 - brownout);
}

/** Now and then a screen loses its signal for a moment. */
function badContact(index: number, time: number) {
  const clock = time * 0.7 + randomOf(index * 5.3) * 9;
  const isDue = randomOf(index * 9.1 + Math.floor(clock) * 3.3) > 0.965;
  return isDue && clock % 1 < 0.16 ? 0.55 : 0;
}
