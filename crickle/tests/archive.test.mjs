import test from 'node:test';
import assert from 'node:assert/strict';
import { historyResult } from '../js/archive.js';

const game = (n, guesses, extra = {}) => ({
  n, guesses, hints: 0, archive: false, won: false, done: guesses.length >= 6, ...extra,
});
const six = ['a', 'b', 'c', 'd', 'e', 'f'];

test('historyResult names won and lost games whatever their age', () => {
  assert.deepEqual(historyResult(game(40, ['a', 'b'], { won: true, done: true }), 40),
    { key: 'won', words: 'Won in 2' });
  assert.deepEqual(historyResult(game(1, six), 40), { key: 'lost', words: 'Lost' });
});

test('historyResult: an unfinished game is in progress inside the window', () => {
  assert.deepEqual(historyResult(game(40, ['a']), 40), { key: 'playing', words: 'In progress' });
  assert.deepEqual(historyResult(game(10, ['a']), 40), { key: 'playing', words: 'In progress' });
});

test('historyResult: an unfinished game older than 30 days is Unfinished', () => {
  assert.deepEqual(historyResult(game(9, ['a']), 40), { key: 'unfinished', words: 'Unfinished' });
});
