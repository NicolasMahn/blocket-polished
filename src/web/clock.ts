import { STEP } from '../game/game.ts';

/** Seconds. A longer break, such as a visit to another tab, does not count as played time. */
const LONGEST_GAP = 0.1;

/** Turns the uneven times between pictures into whole steps of the game. */
export class Clock {
  private last: number;
  private waiting = 0;

  constructor(now: number) {
    this.last = now;
  }

  /** How many steps are due at `now`, in milliseconds. */
  stepsUntil(now: number): number {
    const passed = (now - this.last) / 1000;
    this.last = now;
    // Screens with 60 pictures a second are never exactly on time. One step for each looks smooth.
    const onTime = Math.abs(passed - STEP) < STEP / 10;
    this.waiting += onTime || passed > LONGEST_GAP ? STEP : passed;

    let steps = 0;
    for (; this.waiting >= STEP; this.waiting -= STEP) steps++;
    return steps;
  }
}
