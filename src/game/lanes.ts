import type { Dice } from './dice.ts';
import { BLOCK_SIZE } from './field.ts';

const LANES = 10;

export const laneCenter = (lane: number) => BLOCK_SIZE / 2 + lane * BLOCK_SIZE;

/** The ten columns blocks fall in. A column that was just used rests for a while. */
export class Lanes {
  private readonly rest = Array.from({ length: LANES }, () => 0);
  private readonly taken = Array.from({ length: LANES }, () => false);
  private readonly dice: Dice;

  constructor(dice: Dice) {
    this.dice = dice;
  }

  /** Takes a random lane, or none if that one is resting. */
  takeAny(steps: number): number | undefined {
    return this.take(this.dice(0, LANES - 1), steps);
  }

  /** Takes the lane to the right of `lane`, or else the one to its left. */
  takeNextTo(lane: number | undefined, steps: number): number | undefined {
    if (lane === undefined) return this.take(0, steps);
    const right = this.take(lane + 1, steps);
    if (right !== undefined) return right;
    if (lane > 0) return this.take(lane - 1, steps);
    // The original looks for a lane left of the first one and finds the last. No block appears, but
    // the last lane rests.
    this.take(LANES - 1, steps);
    return undefined;
  }

  step() {
    for (let lane = 0; lane < LANES; lane++) {
      const rest = this.rest[lane] ?? 0;
      if (rest > 0) this.rest[lane] = rest - 1;
      else this.taken[lane] = false;
    }
  }

  private take(lane: number, steps: number): number | undefined {
    if (lane >= LANES || this.taken[lane]) return undefined;
    this.taken[lane] = true;
    this.rest[lane] = steps;
    return lane;
  }
}
