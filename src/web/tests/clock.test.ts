import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Clock } from '../clock.ts';

/** The steps of each picture, when the pictures are these milliseconds apart. */
function steps(gaps: number[]): number[] {
  const clock = new Clock(0);
  let now = 0;
  return gaps.map((gap) => clock.stepsUntil((now += gap)));
}

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);

test('a screen with 60 pictures a second shows one step in each, even if they are not on time', () => {
  const gaps = Array.from({ length: 600 }, (_, i) => 1000 / 60 + (i % 2 ? -0.7 : 0.7));
  assert.ok(steps(gaps).every((count) => count === 1));
});

for (const gaps of [[25 / 3, 50 / 3], [18, 18, 14], [1000 / 144]]) {
  test(`no time is lost with pictures ${gaps.map((gap) => gap.toFixed(1)).join(', ')} ms apart`, () => {
    const all = Array.from({ length: 900 }, (_, i) => gaps[i % gaps.length] ?? 0);
    assert.ok(Math.abs(sum(steps(all)) - sum(all) * 0.06) <= 1);
  });
}

test('the game goes on where it was after a visit to another tab', () => {
  assert.deepEqual(steps([1000 / 60, 60_000, 1000 / 60]), [1, 1, 1]);
});
