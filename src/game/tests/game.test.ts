import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Dice } from '../dice.ts';
import { Game, type Direction } from '../game.ts';
import original from './original.json' with { type: 'json' };

/** The dice the original was recorded with. */
function recordedDice(seed: number): Dice {
  let state = seed;
  return (min, max) => {
    // Python's dice refuse this, which is how the original crashed.
    assert.ok(min <= max);
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return min + ((state >> 16) % (max - min + 1));
  };
}

const rounded = (value: number, digits: number) => Number(value.toFixed(digits));

// original.json holds twelve rounds of Blocket.py: the dice, the moves (one every ten steps), and
// what was on the field every ten steps until the player was hit.
for (const round of original) {
  test(`plays like the original, dice ${round.seed}, from ${round.start} points`, () => {
    const game = new Game(recordedDice(round.seed), round.start);
    let step = 0;
    for (const [until, playerX, blocks, particles, particleHeights] of round.frames) {
      while (step < Number(until)) {
        assert.equal(game.over, false, `over after ${step} steps`);
        if (step % 10 === 0) game.direction = round.moves[step / 10] as Direction;
        game.step();
        step++;
      }
      const heights = game.particles.all.reduce((sum, { y }) => sum + y, 0);
      assert.equal(game.playerX, playerX, `player after ${step} steps`);
      assert.deepEqual(
        game.blocks.map(({ x, y }) => [x, rounded(y, 5)]),
        (blocks as number[][]).map(([x, y]) => [x, rounded(y ?? NaN, 5)]),
        `blocks after ${step} steps`,
      );
      assert.equal(game.particles.all.length, particles);
      assert.ok(Math.abs(heights - Number(particleHeights)) < 0.001);
    }
    assert.equal(game.over, round.died);
    assert.equal(Math.floor(game.score), round.score);
  });
}

test('goes on beyond 310 points, where the original crashed', () => {
  const game = new Game(recordedDice(1), 320);
  for (let step = 0; step < 60; step++) game.step();
  assert.ok(game.blocks.length > 0);
});
