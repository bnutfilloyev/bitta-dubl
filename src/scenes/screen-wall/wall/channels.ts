import * as THREE from 'three';
import type { Covers } from '../covers/covers';
import { randomOf } from '../random-of';
import { LARGE_COVER } from './schedule';

/** What a screen can show. A cover has the number of its place in the atlas, from 0 up. */
export const CHANNEL = {
  largeCover: 1000,
  static: -1,
  testCard: -2,
  noSignal: -3,
  off: -4,
} as const;

const COLOR_WITHOUT_COVER = new THREE.Color(0.1, 0.11, 0.13);

/** Decides which channel each screen shows. */
export class ChannelPlan {
  constructor(private readonly covers: Covers) {}

  /** `rank` counts the screens from the largest to the smallest. */
  channelOf(screen: number, rank: number, programme: number, isOnWall: boolean): number {
    const { atlas, count, largeMeanColor } = this.covers;
    if (programme === LARGE_COVER && isOnWall && largeMeanColor) return CHANNEL.largeCover;
    const chance = randomOf(screen * 17.3 + programme * 71.9);
    if (programme === 0) return asleep(chance);
    if (chance < 0.045) return CHANNEL.static;
    if (chance < 0.075) return CHANNEL.testCard;
    // the first in the list, the most watched ones, start on the largest screens
    const place = (rank + programme * 29) % count;
    if (atlas.meanColor(place)) return place;
    return chance < 0.55 ? CHANNEL.static : CHANNEL.testCard;
  }

  meanColor(channel: number) {
    const { atlas, largeMeanColor } = this.covers;
    const color = channel === CHANNEL.largeCover ? largeMeanColor : atlas.meanColor(channel);
    return color ?? COLOR_WITHOUT_COVER;
  }
}

/** Before the first change. */
function asleep(chance: number) {
  if (chance < 0.55) return CHANNEL.off;
  return chance < 0.9 ? CHANNEL.static : CHANNEL.noSignal;
}
