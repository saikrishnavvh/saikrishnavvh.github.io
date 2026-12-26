import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/store.js';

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

const emptyBoard = n => ({ n, guesses: [], done: false, won: false });
const defaultStats = () => ({
  played: 0, wins: 0, current: 0, max: 0, dist: [0, 0, 0, 0, 0, 0], lastN: null,
});

// Plays one board through the public API so the fallback cases reuse it.
function assertStoreWorks(store) {
  assert.deepEqual(store.loadBoard('test', 1), emptyBoard(1));
  assert.deepEqual(store.loadStats('test'), defaultStats());
  const board = { n: 1, guesses: ['253802'], done: true, won: true };
  store.saveBoard('test', board);
  store.recordResult('test', 1, true, 1);
  assert.deepEqual(store.loadBoard('test', 1), board);
  assert.equal(store.loadStats('test').wins, 1);
}

test('nothing saved gives an empty board and default stats', () => {
  const store = createStore(memoryStorage());
  assert.deepEqual(store.loadBoard('test', 3), emptyBoard(3));
  assert.deepEqual(store.loadStats('test'), defaultStats());
});

test('saved guesses round-trip unchanged under crickle_ keys', () => {
  const storage = memoryStorage();
  const board = { n: 4, guesses: ['253802', '35320', '7133'], done: false, won: false };
  createStore(storage).saveBoard('odi', board);
  createStore(storage).recordResult('odi', 4, true, 4);
  assert.deepEqual(createStore(storage).loadBoard('odi', 4), board);
  assert.deepEqual([...storage.map.keys()].sort(), ['crickle_board_odi', 'crickle_stats_odi']);
});

test('new day resets board', () => {
  const store = createStore(memoryStorage());
  store.saveBoard('test', { n: 5, guesses: ['253802'], done: true, won: true });
  assert.deepEqual(store.loadBoard('test', 6), emptyBoard(6));
});

test('formats are kept apart', () => {
  const store = createStore(memoryStorage());
  store.saveBoard('test', { n: 1, guesses: ['253802'], done: false, won: false });
  store.recordResult('test', 1, true, 2);
  assert.deepEqual(store.loadBoard('ipl', 1), emptyBoard(1));
  assert.deepEqual(store.loadStats('ipl'), defaultStats());
});

test('a board is done once won or out of guesses', () => {
  const store = createStore(memoryStorage());
  const six = ['1', '2', '3', '4', '5', '6'];
  store.saveBoard('test', { n: 1, guesses: six, done: false, won: false });
  assert.equal(store.loadBoard('test', 1).done, true);
  store.saveBoard('odi', { n: 1, guesses: ['1'], done: false, won: true });
  assert.equal(store.loadBoard('odi', 1).done, true);
  store.saveBoard('ipl', { n: 1, guesses: six.slice(1), done: false, won: false });
  assert.equal(store.loadBoard('ipl', 1).done, false);
});

test('a win is counted in played, wins and the guess distribution', () => {
  const store = createStore(memoryStorage());
  store.recordResult('test', 1, true, 3);
  store.recordResult('test', 2, true, 6);
  store.recordResult('test', 3, true, 3);
  assert.deepEqual(store.loadStats('test'), {
    played: 3, wins: 3, current: 3, max: 3, dist: [0, 0, 2, 0, 0, 1], lastN: 3,
  });
});

test('skipped day breaks streak', () => {
  const store = createStore(memoryStorage());
  store.recordResult('test', 1, true, 1);
  store.recordResult('test', 2, true, 1);
  assert.equal(store.loadStats('test').current, 2);
  store.recordResult('test', 4, true, 1);
  const stats = store.loadStats('test');
  assert.equal(stats.current, 1);
  assert.equal(stats.max, 2);
});

test('a loss sets the current streak to 0 and leaves dist alone', () => {
  const store = createStore(memoryStorage());
  store.recordResult('test', 1, true, 2);
  store.recordResult('test', 2, false, 6);
  assert.deepEqual(store.loadStats('test'), {
    played: 2, wins: 1, current: 0, max: 1, dist: [0, 1, 0, 0, 0, 0], lastN: 2,
  });
  store.recordResult('test', 3, true, 2);
  assert.equal(store.loadStats('test').current, 1);
});

test('recording the same puzzle twice counts once', () => {
  const store = createStore(memoryStorage());
  store.recordResult('test', 1, true, 2);
  const once = store.loadStats('test');
  store.recordResult('test', 1, true, 2);
  assert.deepEqual(store.loadStats('test'), once);
});

test('an older puzzle does not change stats', () => {
  const store = createStore(memoryStorage());
  store.recordResult('test', 5, true, 2);
  const before = store.loadStats('test');
  store.recordResult('test', 4, false, 6);
  assert.deepEqual(store.loadStats('test'), before);
});

test('corrupt saved values fall back to defaults', () => {
  const bad = ['{not json', '', 'null', '5', '"text"', '[]', '{}', '{"n":1}'];
  for (const value of bad) {
    const store = createStore(memoryStorage({
      crickle_board_test: value, crickle_stats_test: value,
    }));
    assert.deepEqual(store.loadBoard('test', 1), emptyBoard(1), value);
    assert.deepEqual(store.loadStats('test'), defaultStats(), value);
    store.recordResult('test', 1, true, 1);
    assert.equal(store.loadStats('test').played, 1, value);
  }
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
