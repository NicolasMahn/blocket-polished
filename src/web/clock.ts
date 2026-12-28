import { STEP } from '../game/game.ts';

/** Seconds. A stutter longer than this slows the game down instead of making it jump. */
const LONGEST_GAP = 0.1;

/** Turns the uneven times between pictures into whole steps of the game. */
export class Clock {
  private last: number;
  private waiting = 0;

  constructor(now: number) {
    this.last = now;
  }

  /** Leaves out the time up to `now`. */
  skipTo(now: number) {
    this.last = now;
  }

  /** How many steps are due at `now`, in milliseconds. */
  stepsUntil(now: number): number {
    const passed = (now - this.last) / 1000;
    this.last = now;
    this.waiting += Math.min(passed, LONGEST_GAP);

    // Rounding, not cutting off: a screen with 60 pictures a second is never exactly on time, and
    // would now and then get no step for one picture and two for the next.
    const steps = Math.max(0, Math.round(this.waiting / STEP));
    this.waiting -= steps * STEP;
    return steps;
  }
}
