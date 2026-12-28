import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIRST_HIGHSCORES, withScore } from '../highscores.ts';

const today = (score: number) => ({ date: '2026-12-28T14:00:00', score });

test('a score takes its place and the lowest one drops out', () => {
  const list = withScore(FIRST_HIGHSCORES, today(140));
  assert.deepEqual(
    list.map(({ score }) => score),
    [174, 170, 163, 161, 152, 140, 136, 131, 127, 121],
  );
});

test('a score that only equals another one comes after it', () => {
  assert.equal(withScore(FIRST_HIGHSCORES, today(174))[1]?.date, today(174).date);
});

test('a score below the list changes nothing', () => {
  assert.deepEqual(withScore(FIRST_HIGHSCORES, today(120)), FIRST_HIGHSCORES);
});
