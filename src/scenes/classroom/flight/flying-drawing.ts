import * as THREE from 'three';
import { Glow } from '../../../effects/glow';
import { clamp, lerp, plateau, smoothstep } from '../../../engine/math';
import { ChalkLines } from '../chalk/chalk-lines';
import type { RoomLamps } from '../light/room-lamps';
import type { Moment } from '../moment';
import type { FlightMoment } from './attitudes';
import type { Role } from './cast';

const WHITE_LIGHT = new THREE.Color(1, 0.92, 0.8);
const YELLOW_LIGHT = new THREE.Color(1, 0.78, 0.4);

/** One chalk drawing: it is drawn over once more, leaves the board, flies and crumbles away. */
export class FlyingDrawing extends THREE.Group {
  private readonly chalk: ChalkLines;
  private readonly halo?: Glow;
  /** how it is turned on the board */
  private readonly onBoard: THREE.Quaternion;

  constructor(
    private readonly role: Role,
    /** keeps the drawings from swaying in step */
    private readonly phase: number,
    uTime: THREE.IUniform<number>,
  ) {
    super();
    const { drawing, halo } = role;
    this.onBoard = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      drawing.tilt,
    );
    this.chalk = new ChalkLines(drawing.lines, uTime);
    this.add(this.chalk);
    if (halo) {
      this.halo = new Glow(new THREE.Vector3(), halo.size, halo.color, halo.intensity);
      this.add(this.halo);
    }
  }

  /** `perch` is the place where the yellow bird rests. */
  update(moment: Moment, perch: THREE.Vector3, lamps: RoomLamps) {
    const { path } = this.role;
    const { t, presence } = moment;
    this.visible = t > path.start - 0.05 && t < path.end && presence > 0.01;
    if (!this.visible) return;

    const flight = this.flightAt(moment);
    this.chalk.quaternion.copy(this.role.attitude(flight));
    flight.position.lerp(perch, flight.perched);
    this.moveChalk(flight);
    this.shine(flight, lamps);
  }

  private flightAt(moment: Moment): FlightMoment {
    const { t } = moment;
    const { path, perchesAt } = this.role;
    const age = t - path.start;
    return {
      ...moment,
      path,
      age,
      position: path.placeAt(t),
      scale: path.scaleAt(t),
      airborne: smoothstep(0, 0.05, age),
      crumbled: smoothstep(path.end - 0.055, path.end, t),
      perched: perchesAt ? plateau(t, ...perchesAt) : 0,
      onBoard: this.onBoard,
      phase: this.phase,
    };
  }

  private moveChalk(flight: FlightMoment) {
    const { chalk, phase } = this;
    const { t, time, age, position, scale, airborne, crumbled, perched } = flight;
    const sway = Math.sin(time * 1.3 + phase * 2) * 0.02 * airborne * scale;
    const hop = 0.012 * Math.max(0, Math.sin(time * 2.3)) ** 6;
    chalk.position.copy(position);
    chalk.position.y += lerp(sway, hop, perched);
    // on the board it must not touch the painting
    chalk.position.z += 0.004;
    chalk.scale.setScalar(scale);

    const beat = time * (this.role.wingBeat ?? 0) + t * 40;
    const brightness = lerp(1.15, 1 + 0.3 * flight.darkness, airborne) * (1 - crumbled * 0.5);
    chalk.show({
      drawn: drawnAt(age),
      airborne,
      crumbled,
      brightness: flight.airLevel * brightness,
      halfWidth: lerp(0.03, 0.024, airborne) * Math.max(scale, 0.05) ** 0.62,
      wingAngle: airborne * wingAngle(beat, time, perched),
      wheelAngle: airborne * (age * 46 + time * 1.2),
      folded: perched,
    });
  }

  /** The light it throws on the room, and the halo around it. */
  private shine(flight: FlightMoment, lamps: RoomLamps) {
    const { position, scale, airborne, crumbled, airLevel, darkness } = flight;
    const { drawing, lamp } = this.role;
    const glow = airborne * (1 - crumbled) * Math.min(1, scale * 1.5);
    lamps.light(lamp.name, {
      position,
      reach: lerp(0.55, 1.25, clamp(scale)),
      color: drawing.isYellow ? YELLOW_LIGHT : WHITE_LIGHT,
      level: lamp.level * glow,
    });
    this.halo?.position.copy(position);
    this.halo?.update(airLevel * glow * (0.35 + 0.65 * darkness));
  }
}

/** The chalk goes over the painted lines just before the drawing leaves. */
function drawnAt(age: number) {
  const drawn = smoothstep(-0.048, -0.004, age);
  // a little more than all, so that the glowing tip of the chalk goes out
  return drawn >= 0.999 ? 1.001 : drawn;
}

/** Beats in the air. A bird that sits only ruffles its folded wings now and then. */
function wingAngle(beat: number, time: number, perched: number) {
  const beating = 0.52 + 0.62 * Math.sin(beat);
  const ruffling = 0.35 + 0.06 * Math.sin(time * 9) * Math.max(0, Math.sin(time * 0.8));
  return lerp(beating, ruffling, perched);
}
