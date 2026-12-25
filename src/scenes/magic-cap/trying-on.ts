import { approach, lerp } from '../../engine/math';

/** Seconds for which the cap stays on. */
const WORN_FOR = 4.2;

/** The visitor puts the cap on with the button in the caption. It comes off by itself. */
export class TryingOn {
  /** 0..1, how far the cap is on */
  worn = 0;
  private secondsLeft = 0;

  start() {
    this.secondsLeft = WORN_FOR;
  }

  update(dt: number) {
    this.secondsLeft = Math.max(0, this.secondsLeft - dt);
    const target = this.secondsLeft > 0 ? 1 : 0;
    this.worn = lerp(this.worn, target, approach(1.3, dt));
    if (Math.abs(target - this.worn) < 1e-4) this.worn = target;
  }
}
