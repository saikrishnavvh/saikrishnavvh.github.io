import test from 'node:test';
import assert from 'node:assert/strict';
import { cardModel, cardFileName, CARD_KEYS } from '../js/card.js';
import { shareText } from '../js/game.js';

const num = (status, dir) => ({ status, dir, gap: status === 'hit' ? 0 : 1 });
const row = {
  country: 'hit', role: 'miss', bats: 'hit', bowl: 'near',
  runs: num('miss', 'up'), wk: num('near', 'down'), ba: num('hit', null),
  bo: { status: 'miss', dir: null, gap: null }, d: num('near', 'up'),
};
const allHit = {
  country: 'hit', role: 'hit', bats: 'hit', bowl: 'hit',
  runs: num('hit', null), wk: num('hit', null), ba: num('hit', null), bo: num('hit', null), d: num('hit', null),
};

test('the card has the nine blocks in share-text order', () => {
  assert.deepEqual(CARD_KEYS, ['country', 'role', 'bats', 'bowl', 'runs', 'wk', 'ba', 'bo', 'd']);
});

test('cardModel rows: status per block, arrows only on number blocks that are not hits', () => {
  const model = cardModel({ label: 'ODI', n: 2, results: [row, allHit], won: true });
  assert.equal(model.rows.length, 2);
  assert.deepEqual(model.rows[0], [
    { status: 'hit', dir: null }, { status: 'miss', dir: null }, { status: 'hit', dir: null },
    { status: 'near', dir: null }, { status: 'miss', dir: 'up' }, { status: 'near', dir: 'down' },
    { status: 'hit', dir: null }, { status: 'miss', dir: null }, { status: 'near', dir: 'up' },
  ]);
  assert.ok(model.rows[1].every(b => b.status === 'hit' && b.dir === null));
});

test('cardModel never shows an arrow on a hit, even if one is present', () => {
  const odd = { ...allHit, runs: { status: 'hit', dir: 'up', gap: 0 } };
  assert.equal(cardModel({ label: 'Test', n: 1, results: [odd], won: true }).rows[0][4].dir, null);
});

test('cardModel arrows match the share text', () => {
  const text = shareText('Test', 3, [row], false).split('\n')[1];
  const arrows = [...text.matchAll(/(⬆️|⬇️)/g)].map(m => (m[1] === '⬆️' ? 'up' : 'down'));
  const fromModel = cardModel({ label: 'Test', n: 3, results: [row], won: false }).rows[0]
    .filter(b => b.dir).map(b => b.dir);
  assert.deepEqual(fromModel, arrows);
});

test('cardModel header: tab and number, score, archive, hints', () => {
  const win = cardModel({ label: 'ODI', n: 2, results: [row, allHit], won: true, hints: 1 });
  assert.equal(win.title, 'ODI #2');
  assert.equal(win.score, '2/6');
  assert.equal(win.archive, false);
  assert.equal(win.hints, 1);
  const loss = cardModel({ label: 'IPL', n: 9, results: Array(6).fill(row), won: false, archive: true });
  assert.equal(loss.score, 'X/6');
  assert.equal(loss.archive, true);
  assert.equal(loss.hints, 0);
  assert.equal(loss.rows.length, 6);
});

test('cardModel draws only the rows used', () => {
  assert.equal(cardModel({ label: 'T20I', n: 4, results: [allHit], won: true }).rows.length, 1);
});

test('cardModel treats bad hint counts as none', () => {
  for (const hints of [undefined, null, -1, 'x', NaN]) {
    assert.equal(cardModel({ label: 'Test', n: 1, results: [allHit], won: true, hints }).hints, 0);
  }
});

test('cardFileName', () => {
  assert.equal(cardFileName('ODI', 2), 'crickle-odi-2.png');
  assert.equal(cardFileName('T20I', 31), 'crickle-t20i-31.png');
});
