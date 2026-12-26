import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';
import { puzzleDate } from '../js/game.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
  };
}

const denied = () => { throw new Error('SecurityError'); };
const throwingStorage = { getItem: denied, setItem: denied };

const emptyBoard = n => ({ n, guesses: [], hints: 0, archive: false, done: false, won: false });
const defaultStats = () => ({
  played: 0, wins: 0, current: 0, max: 0, dist: [0, 0, 0, 0, 0, 0], lastN: null, noHintWins: 0,
});
const board = (n, guesses, won, extra = {}) => ({
  n, guesses, hints: 0, archive: false, done: won || guesses.length >= 6, won, ...extra,
});
const wrong = k => Array.from({ length: k }, (_, i) => `w${i + 1}`);
// A daily win in k guesses, finished on its own day.
const winIn = (store, fmt, n, k, hints = 0) =>
  store.finishGame(fmt, board(n, [...wrong(k - 1), 'ans'], true, { hints }), n);
const lose = (store, fmt, n) => store.finishGame(fmt, board(n, wrong(6), false), n);

// Plays one board through the public API so the fallback cases reuse it.
function assertStoreWorks(store) {
  assert.deepEqual(store.loadBoard('test', 1), emptyBoard(1));
  assert.deepEqual(store.loadStats('test'), defaultStats());
  const won = board(1, ['253802'], true);
  assert.deepEqual(store.finishGame('test', won, 1), won);
  assert.deepEqual(store.loadBoard('test', 1), won);
  assert.deepEqual(store.listGames('test'), [won]);
  assert.equal(store.loadStats('test').wins, 1);
}

// ---------- boards ----------

test('nothing saved gives an empty board and default stats', () => {
  const store = createStore(memoryStorage());
  assert.deepEqual(store.loadBoard('test', 3), emptyBoard(3));
  assert.deepEqual(store.loadStats('test'), defaultStats());
  assert.deepEqual(store.listGames('test'), []);
});

test('every board round-trips under crickle_games_ and crickle_stats_ keys', () => {
  const storage = memoryStorage();
  const saved = board(4, ['253802', '35320', '7133'], false, { hints: 2 });
  createStore(storage).saveBoard('odi', saved);
  winIn(createStore(storage), 'odi', 5, 4);
  assert.deepEqual(createStore(storage).loadBoard('odi', 4), saved);
  assert.deepEqual([...storage.map.keys()].sort(), ['crickle_games_odi', 'crickle_stats_odi']);
});

test('boards for two puzzle numbers coexist', () => {
  const store = createStore(memoryStorage());
  const three = board(3, ['a', 'b'], false, { hints: 1 });
  const four = board(4, ['c'], true);
  store.saveBoard('test', three);
  store.saveBoard('test', four);
  assert.deepEqual(store.loadBoard('test', 3), three);
  assert.deepEqual(store.loadBoard('test', 4), four);
});

test('new day starts an empty board and keeps the old one', () => {
  const store = createStore(memoryStorage());
  const five = board(5, ['253802'], true);
  store.saveBoard('test', five);
  assert.deepEqual(store.loadBoard('test', 6), emptyBoard(6));
  assert.deepEqual(store.loadBoard('test', 5), five);
});

test('saving a board again replaces it', () => {
  const store = createStore(memoryStorage());
  store.saveBoard('test', board(2, ['a'], false));
  const later = board(2, ['a', 'b'], false, { hints: 1 });
  store.saveBoard('test', later);
  assert.deepEqual(store.loadBoard('test', 2), later);
  assert.equal(store.listGames('test').length, 1);
});

test('the v1 crickle_board_ key is not read', () => {
  const store = createStore(memoryStorage({
    crickle_board_test: JSON.stringify({ n: 1, guesses: ['a'], done: false, won: false }),
  }));
  assert.deepEqual(store.loadBoard('test', 1), emptyBoard(1));
});

test('formats are kept apart', () => {
  const store = createStore(memoryStorage());
  store.saveBoard('test', board(1, ['253802'], false));
  winIn(store, 'test', 2, 2);
  assert.deepEqual(store.loadBoard('ipl', 1), emptyBoard(1));
  assert.deepEqual(store.loadStats('ipl'), defaultStats());
  assert.deepEqual(store.listGames('ipl'), []);
});

test('a board is done once won or out of guesses', () => {
  const store = createStore(memoryStorage());
  const six = ['1', '2', '3', '4', '5', '6'];
  store.saveBoard('test', { n: 1, guesses: six, done: false, won: false });
  assert.equal(store.loadBoard('test', 1).done, true);
  store.saveBoard('odi', { n: 1, guesses: ['1'], done: false, won: true });
  assert.equal(store.loadBoard('odi', 1).done, true);
  store.saveBoard('ipl', { n: 1, guesses: six.slice(1), done: true, won: false });
  assert.equal(store.loadBoard('ipl', 1).done, false);
});

test('guesses past six or not strings are dropped', () => {
  const store = createStore(memoryStorage());
  store.saveBoard('test', { n: 1, guesses: ['1', 2, null, '3', {}, '4', '5', '6', '7', '8'], won: false });
  assert.deepEqual(store.loadBoard('test', 1).guesses, ['1', '3', '4', '5', '6', '7']);
  store.saveBoard('odi', { n: 1, guesses: [7, null], won: true });
  assert.deepEqual(store.loadBoard('odi', 1), emptyBoard(1));
});

test('hints outside 0 to 3 and a non-boolean archive are cleaned up', () => {
  const store = createStore(memoryStorage());
  store.saveBoard('test', { n: 1, guesses: ['a'], hints: 9, archive: 'yes', won: false });
  store.saveBoard('test', { n: 2, guesses: ['a'], hints: -1, archive: true, won: false });
  store.saveBoard('test', { n: 3, guesses: ['a'], hints: 1.5, won: false });
  assert.equal(store.loadBoard('test', 1).hints, 3);
  assert.equal(store.loadBoard('test', 1).archive, false);
  assert.equal(store.loadBoard('test', 2).hints, 0);
  assert.equal(store.loadBoard('test', 2).archive, true);
  assert.equal(store.loadBoard('test', 3).hints, 0);
});

test('a loaded board is a copy, not the stored object', () => {
  const store = createStore(throwingStorage);
  store.saveBoard('test', board(1, ['a'], false));
  store.loadBoard('test', 1).guesses.push('b');
  assert.deepEqual(store.loadBoard('test', 1).guesses, ['a']);
});

// ---------- listGames ----------

test('listGames lists boards with a guess, newest puzzle first', () => {
  const store = createStore(memoryStorage());
  store.saveBoard('test', board(2, ['a'], true));
  store.saveBoard('test', board(10, ['b', 'c'], false));
  store.saveBoard('test', board(7, [], false));
  store.saveBoard('test', board(9, wrong(6), false, { archive: true }));
  assert.deepEqual(store.listGames('test').map(g => g.n), [10, 9, 2]);
  assert.deepEqual(store.listGames('test')[1], board(9, wrong(6), false, { archive: true }));
});

test('listGames skips corrupt entries and orders by number, not text', () => {
  const store = createStore(memoryStorage({
    crickle_games_test: JSON.stringify({
      2: board(2, ['a'], false), 10: board(10, ['b'], false),
      x: board(1, ['c'], false), 3: 'junk', 4: null, 5: { guesses: 'abc' },
    }),
  }));
  assert.deepEqual(store.listGames('test').map(g => g.n), [10, 2]);
});

test('puzzle keys past 1e6 are dropped, so puzzleDate never sees them', () => {
  const store = createStore(memoryStorage({
    crickle_games_test: JSON.stringify({
      1000000: board(1000000, ['a'], false),
      1000001: board(1000001, ['b'], false),
      99999999999999999999: board(1, ['c'], false),
      3: board(3, ['d'], false),
    }),
  }));
  const games = store.listGames('test');
  assert.deepEqual(games.map(g => g.n), [1000000, 3]);
  for (const game of games) assert.doesNotThrow(() => puzzleDate(game.n, '2026-12-26'));
});

test('isCurrent says whether a board on screen still matches the stored one', () => {
  const store = createStore(memoryStorage());
  const mine = board(4, ['a'], false);
  store.saveBoard('test', mine);
  assert.equal(store.isCurrent('test', board(4, ['a'], false)), true);
  // Another tab added a guess.
  store.saveBoard('test', board(4, ['a', 'b'], false));
  assert.equal(store.isCurrent('test', mine), false);
  // Another tab showed a hint.
  store.saveBoard('test', board(4, ['a'], false, { hints: 1 }));
  assert.equal(store.isCurrent('test', mine), false);
  // An empty board matches nothing saved.
  assert.equal(store.isCurrent('test', board(5, [], false)), true);
  assert.equal(store.isCurrent('test', board(5, ['x'], false)), false);
});

test('saveBoard writes back only integer keys, each cleaned', () => {
  const storage = memoryStorage({
    crickle_games_test: JSON.stringify({
      x: board(1, ['c'], false), '01': board(1, ['d'], false), '-2': board(2, ['e'], false),
      3: { guesses: ['a', 7], hints: 9, archive: 'yes', extra: 'junk' },
      4: board(4, ['b'], true),
    }),
  });
  createStore(storage).saveBoard('test', board(2, ['a'], false));
  const games = JSON.parse(storage.map.get('crickle_games_test'));
  assert.deepEqual(Object.keys(games).sort(), ['2', '3', '4']);
  assert.deepEqual(games[3], { n: 3, guesses: ['a'], hints: 3, archive: false, done: false, won: false });
  assert.deepEqual(games[4], board(4, ['b'], true));
  assert.deepEqual(games[2], board(2, ['a'], false));
});

// ---------- finishGame ----------

test('a win is counted in played, wins and the guess distribution', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 1, 3);
  winIn(store, 'test', 2, 6);
  winIn(store, 'test', 3, 3);
  assert.deepEqual(store.loadStats('test'), {
    played: 3, wins: 3, current: 3, max: 3, dist: [0, 0, 2, 0, 0, 1], lastN: 3, noHintWins: 3,
  });
});

test('finishGame saves the board and returns it', () => {
  const store = createStore(memoryStorage());
  const done = board(4, ['a', 'b'], true, { hints: 1 });
  assert.deepEqual(store.finishGame('test', done, 4), done);
  assert.deepEqual(store.loadBoard('test', 4), done);
});

test('late finish counts as archive', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 2, 2);
  const before = store.loadStats('test');
  // Started on day 3, finished on day 4.
  const late = store.finishGame('test', board(3, ['a', 'ans'], true), 4);
  assert.equal(late.archive, true);
  assert.equal(store.loadBoard('test', 3).archive, true);
  assert.deepEqual(store.loadStats('test'), before);
  // Day 3 never counted, so day 4's own win starts a new streak.
  winIn(store, 'test', 4, 1);
  assert.equal(store.loadStats('test').current, 1);
});

test('finishing an already finished board returns it unchanged', () => {
  const storage = memoryStorage();
  const store = createStore(storage);
  // A daily win on day 5, reopened from history on day 6.
  const daily = winIn(store, 'test', 5, 2);
  assert.equal(daily.archive, false);
  const before = storage.map.get('crickle_stats_test');
  const again = store.finishGame('test', { ...daily, archive: true, hints: 3 }, 6);
  assert.deepEqual(again, daily);
  assert.deepEqual(store.loadBoard('test', 5), daily);
  assert.equal(storage.map.get('crickle_stats_test'), before);
});

test('an archive loss leaves stats alone', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 5, 2);
  const before = store.loadStats('test');
  const old = store.finishGame('test', board(1, wrong(6), false), 5);
  assert.equal(old.archive, true);
  assert.deepEqual(store.loadStats('test'), before);
});

test('a daily win with no hints counts in noHintWins; with a hint it does not', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 1, 3, 0);
  assert.equal(store.loadStats('test').noHintWins, 1);
  winIn(store, 'test', 2, 3, 1);
  assert.equal(store.loadStats('test').noHintWins, 1);
  assert.equal(store.loadStats('test').wins, 2);
  lose(store, 'test', 3);
  assert.equal(store.loadStats('test').noHintWins, 1);
});

test('an archive win with no hints does not count in noHintWins', () => {
  const store = createStore(memoryStorage());
  store.finishGame('test', board(1, ['ans'], true), 2);
  assert.equal(store.loadStats('test').noHintWins, 0);
});

test('finishing the same puzzle twice counts once', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 1, 2);
  const once = store.loadStats('test');
  winIn(store, 'test', 1, 2);
  assert.deepEqual(store.loadStats('test'), once);
});

test('an older puzzle finished on its day does not change stats', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 5, 2);
  const before = store.loadStats('test');
  lose(store, 'test', 4);
  assert.deepEqual(store.loadStats('test'), before);
});

test('a board that is not finished does not change stats', () => {
  const store = createStore(memoryStorage());
  store.finishGame('test', board(1, ['a', 'b'], false), 1);
  assert.deepEqual(store.loadStats('test'), defaultStats());
});

test('skipped day breaks streak', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 1, 1);
  winIn(store, 'test', 2, 1);
  assert.equal(store.loadStats('test').current, 2);
  winIn(store, 'test', 4, 1);
  const stats = store.loadStats('test');
  assert.equal(stats.current, 1);
  assert.equal(stats.max, 2);
});

test('a loss sets the current streak to 0 and leaves dist alone', () => {
  const store = createStore(memoryStorage());
  winIn(store, 'test', 1, 2);
  lose(store, 'test', 2);
  assert.deepEqual(store.loadStats('test'), {
    played: 2, wins: 1, current: 0, max: 1, dist: [0, 1, 0, 0, 0, 0], lastN: 2, noHintWins: 1,
  });
  winIn(store, 'test', 3, 2);
  assert.equal(store.loadStats('test').current, 1);
});

test('a bad guess count cannot corrupt dist', () => {
  const store = createStore(memoryStorage());
  store.finishGame('test', { n: 1, guesses: wrong(9).concat('ans'), won: true, done: true }, 1);
  store.finishGame('test', { n: 2, guesses: [], won: true, done: true }, 2);
  store.finishGame('test', { n: 3, guesses: 'ans', won: true, done: true }, 3);
  const stats = store.loadStats('test');
  assert.equal(stats.dist.length, 6);
  assert.ok(stats.dist.every(c => Number.isInteger(c) && c >= 0));
  assert.equal(stats.dist.reduce((a, b) => a + b, 0), stats.wins);
});

// ---------- corrupt and blocked storage ----------

test('corrupt saved values fall back to defaults', () => {
  const bad = ['{not json', '', 'null', '5', '"text"', '[]', '{}', '{"n":1}', '{"1":"x"}', '{"1":[]}'];
  for (const value of bad) {
    const store = createStore(memoryStorage({
      crickle_games_test: value, crickle_stats_test: value,
    }));
    assert.deepEqual(store.loadBoard('test', 1), emptyBoard(1), value);
    assert.deepEqual(store.listGames('test'), [], value);
    assert.deepEqual(store.loadStats('test'), defaultStats(), value);
    winIn(store, 'test', 1, 1);
    assert.equal(store.loadStats('test').played, 1, value);
    assert.equal(store.loadBoard('test', 1).won, true, value);
  }
});

test('stats with a bad dist fall back to defaults', () => {
  const stats = { ...defaultStats(), dist: [0, 0, 'x', 0, 0, 0] };
  const store = createStore(memoryStorage({ crickle_stats_test: JSON.stringify(stats) }));
  assert.deepEqual(store.loadStats('test'), defaultStats());
});

test('throwing storage still works in memory', () => {
  assertStoreWorks(createStore(throwingStorage));
});

test('storage that reads but cannot write keeps values in memory', () => {
  assertStoreWorks(createStore({ getItem: () => null, setItem: denied }));
});

test('works with undefined storage, as with no localStorage', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: undefined, configurable: true });
  try {
    assertStoreWorks(createStore(undefined));
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('works when merely reading globalThis.localStorage throws', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { get: denied, configurable: true });
  try {
    assertStoreWorks(createStore());
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
