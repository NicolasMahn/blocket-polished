import type { Dice } from './dice.ts';
import { fall, FIELD, PARTICLE_SIZE, type Falling } from './field.ts';

export interface Particle extends Falling {
  kind: 'star' | 'trail';
}

/** The stars in the background, and the trail behind the player. */
export class Particles {
  all: Particle[] = [];
  /** Only the newest star keeps changing its speed, which is what makes the sky flicker. */
  private newestStar: Particle | undefined;
  private readonly dice: Dice;

  constructor(dice: Dice) {
    this.dice = dice;
  }

  fall() {
    this.all = fall(this.all, PARTICLE_SIZE);
  }

  maybeAddStar() {
    if (this.dice(0, 5) !== 0) return;
    this.newestStar = { kind: 'star', x: this.dice(0, FIELD.width), y: FIELD.height, speed: 0 };
    this.all.push(this.newestStar);
  }

  addTrail(x: number, y: number): Particle {
    const trail: Particle = { kind: 'trail', x, y, speed: 0 };
    this.all.push(trail);
    return trail;
  }

  changeStarSpeed(score: number) {
    const speed = this.randomSpeed(score);
    if (this.newestStar) this.newestStar.speed = speed;
  }

  randomSpeed(score: number): number {
    return 3 + score / 20 + this.dice(0, 2);
  }
}
