import type { Dice } from './dice.ts';
import { BLOCK_SIZE, fall, FIELD, type Falling } from './field.ts';
import { laneCenter, Lanes } from './lanes.ts';
import { Particles } from './particles.ts';

/** The rules count in steps of this many seconds. */
export const STEP = 1 / 60;

export const PLAYER_Y = 100;
const PLAYER_SPEED = 10;

export type Direction = -1 | 0 | 1;

export interface Block extends Falling {
  kind: 'normal' | 'quick';
}

/** One round of Blocket. It behaves step by step like the Python original. */
export class Game {
  score: number;
  playerX = 245;
  direction: Direction = 0;
  blocks: Block[] = [];
  over = false;
  readonly particles: Particles;

  /** Up to three normal blocks appear side by side. The newest of each place still speeds up. */
  private readonly newestNormal: (Block | undefined)[] = [];
  private newestQuick: Block | undefined;
  private readonly lanes: Lanes;
  private readonly dice: Dice;

  constructor(dice: Dice, score = 0) {
    this.dice = dice;
    this.score = score;
    this.lanes = new Lanes(dice);
    this.particles = new Particles(dice);
  }

  step() {
    this.movePlayer();
    this.blocks = fall(this.blocks, BLOCK_SIZE);
    this.particles.fall();

    const trail = this.particles.addTrail(this.playerX + this.dice(-5, 5), PLAYER_Y - 20);
    this.particles.maybeAddStar();
    this.maybeAddNormalBlocks();
    if (this.dice(0, 100) === 0) {
      this.newestQuick = this.addBlock('quick', this.lanes.takeAny(100), 2 * FIELD.height);
    }
    this.lanes.step();

    const faster = this.score / 20;
    for (const block of this.newestNormal) if (block) block.speed = 5 + faster;
    if (this.newestQuick) this.newestQuick.speed = 10 + faster;
    this.particles.changeStarSpeed(this.score);
    trail.speed = this.particles.randomSpeed(this.score);

    this.over = this.blocks.some((block) => this.hits(block));
    if (!this.over) this.score += STEP;
  }

  private movePlayer() {
    const x = this.playerX + this.direction * PLAYER_SPEED;
    this.playerX = Math.min(FIELD.width - BLOCK_SIZE / 2, Math.max(BLOCK_SIZE / 2, x));
  }

  private maybeAddNormalBlocks() {
    // From 300 points on, blocks come with every step. It cannot get denser than that.
    const pause = Math.max(0, 30 - Math.floor(this.score / 10));
    if (this.dice(0, pause) !== 0) return;

    let lane = this.lanes.takeAny(10);
    this.newestNormal[0] = this.addBlock('normal', lane, FIELD.height);
    for (const place of [1, 2]) {
      lane = this.lanes.takeNextTo(lane, 10);
      if (lane === undefined || this.dice(0, 4) !== 0) return;
      this.newestNormal[place] = this.addBlock('normal', lane, FIELD.height);
    }
  }

  private addBlock(kind: Block['kind'], lane: number | undefined, y: number): Block | undefined {
    if (lane === undefined) return undefined;
    const block: Block = { kind, x: laneCenter(lane), y, speed: 0 };
    this.blocks.push(block);
    return block;
  }

  private hits({ x, y }: Block): boolean {
    return Math.abs(x - this.playerX) < BLOCK_SIZE && Math.abs(y - PLAYER_Y) < BLOCK_SIZE;
  }
}
