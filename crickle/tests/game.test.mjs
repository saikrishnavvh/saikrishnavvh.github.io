import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MAX_GUESSES, istDateString, puzzleNumber, answerFor, compareText, compareBowling,
  compareNumber, evaluateGuess, searchPlayers, onlyGuessed, shareText, restoreGuesses, puzzleDate,
  archiveDays, puzzleWindow, msToNextPuzzle, formatDate, weekday, ARCHIVE_SPAN,
} from '../js/game.js';

const player = (id, n, extra = {}) => ({
  id, n, al: [], c: 'India', r: 'Batter', h: 'Right', b: 'Right-arm pace',
  runs: 100, wk: 0, ba: 20, bo: null, d: 2000, ao: '2026-12-01', ...extra,
});
const kohli = player('253802', 'Virat Kohli', { al: ['V Kohli'], runs: 9230, ba: 46.85, d: 2011 });
const asifPak = player('1001', 'Mohammad Asif', { c: 'Pakistan', d: 2005 });
const asifBan = player('1002', 'Mohammad Asif', { c: 'Bangladesh', d: 2014 });
const murali = player('49636', 'Muttiah Muralitharan', { al: ['Muralidaran'], c: 'Sri Lanka' });
const herath = player('49289', 'Rangana Herath', { c: 'Sri Lanka' });
const players = [kohli, asifPak, asifBan, murali, herath];
const ids = list => list.map(p => p.id);

test('MAX_GUESSES is 6', () => assert.equal(MAX_GUESSES, 6));

test('istDateString rolls over at midnight IST', () => {
  assert.equal(istDateString(new Date('2026-12-27T18:29:59Z')), '2026-12-27');
  assert.equal(istDateString(new Date('2026-12-27T18:30:00Z')), '2026-12-28');
});

test('puzzleNumber counts days from launch in IST', () => {
  const launch = '2026-12-28';
  assert.equal(puzzleNumber(new Date('2026-12-27T18:29:00Z'), launch), 0);
  assert.equal(puzzleNumber(new Date('2026-12-27T18:31:00Z'), launch), 1);
  assert.equal(puzzleNumber(new Date('2027-01-06T18:31:00Z'), launch), 11);
});

test('answerFor follows the answer order and wraps', () => {
  const data = { players, answers: ['49289', '253802'] };
  assert.equal(answerFor(data, 1), herath);
  assert.equal(answerFor(data, 2), kohli);
  assert.equal(answerFor(data, 3), herath);
});

test('answerFor still returns a player before launch day', () => {
  const data = { players, answers: ['49289', '253802'] };
  assert.equal(answerFor(data, 0), kohli);
  assert.equal(answerFor(data, -1), herath);
});

test('compareNumber hit, near, miss and direction', () => {
  assert.deepEqual(compareNumber(8240, 10340, 'num'), { status: 'miss', dir: 'up', gap: 2100 });
  assert.deepEqual(compareNumber(9500, 10340, 'num'), { status: 'near', dir: 'up', gap: 840 });
  assert.deepEqual(compareNumber(10340, 10340, 'num'), { status: 'hit', dir: null, gap: 0 });
  assert.deepEqual(compareNumber(2008, 2011, 'year'), { status: 'near', dir: 'up', gap: 3 });
  assert.deepEqual(compareNumber(2007, 2011, 'year'), { status: 'miss', dir: 'up', gap: 4 });
});

test('compareNumber treats exactly 10% as near and rounds the gap', () => {
  assert.deepEqual(compareNumber(63, 70, 'num'), { status: 'near', dir: 'up', gap: 7 });
  assert.deepEqual(compareNumber(77.1, 70, 'num'), { status: 'miss', dir: 'down', gap: 7.1 });
  assert.equal(compareNumber(46.85, 46.75, 'num').gap, 0.1);
});

test('bowl avg null cases', () => {
  const miss = { status: 'miss', dir: null, gap: null };
  assert.deepEqual(compareNumber(null, 24.5, 'num'), miss);
  assert.deepEqual(compareNumber(30.1, null, 'num'), miss);
  assert.deepEqual(compareNumber(null, null, 'num'), { status: 'hit', dir: null, gap: null });
});

test('zero answer', () => {
  assert.deepEqual(compareNumber(0, 0, 'num'), { status: 'hit', dir: null, gap: 0 });
  assert.deepEqual(compareNumber(3, 0, 'num'), { status: 'miss', dir: 'down', gap: 3 });
});

test('compareText, including null batting hand', () => {
  assert.equal(compareText('India', 'India'), 'hit');
  assert.equal(compareText('India', 'Pakistan'), 'miss');
  assert.equal(compareText(null, null), 'hit');
  assert.equal(compareText(null, 'Right'), 'miss');
  assert.equal(compareText('Left', null), 'miss');
});

test('compareBowling', () => {
  assert.equal(compareBowling('Right-arm pace', 'Right-arm pace'), 'hit');
  assert.equal(compareBowling('Right-arm pace', 'Right-arm off-spin'), 'near');
  assert.equal(compareBowling('Left-arm pace', 'Right-arm pace'), 'near');
  assert.equal(compareBowling('Right-arm off-spin', 'Left-arm orthodox'), 'near');
  assert.equal(compareBowling('Right-arm leg-spin', 'Left-arm wrist-spin'), 'near');
  assert.equal(compareBowling('Left-arm orthodox', 'Right-arm pace'), 'miss');
  assert.equal(compareBowling("Doesn't bowl", "Doesn't bowl"), 'hit');
  assert.equal(compareBowling("Doesn't bowl", 'Right-arm pace'), 'miss');
  assert.equal(compareBowling('Left-arm pace', "Doesn't bowl"), 'miss');
});

test('evaluateGuess maps every tile', () => {
  const guess = player('1', 'G', { c: 'India', r: 'Bowler', h: null, b: 'Left-arm pace', runs: 95, wk: 50, ba: 10, bo: 30, d: 2015 });
  const answer = player('2', 'A', { c: 'India', r: 'Batter', h: 'Right', b: 'Right-arm pace', runs: 100, wk: 0, ba: 40, bo: null, d: 2013 });
  assert.deepEqual(evaluateGuess(guess, answer), {
    country: 'hit', role: 'miss', bats: 'miss', bowl: 'near',
    runs: { status: 'near', dir: 'up', gap: 5 },
    wk: { status: 'miss', dir: 'down', gap: 50 },
    ba: { status: 'miss', dir: 'up', gap: 30 },
    bo: { status: 'miss', dir: null, gap: null },
    d: { status: 'near', dir: 'down', gap: 2 },
  });
});

test('search disambiguates duplicates', () => {
  const none = new Set();
  const asifs = searchPlayers(players, 'asif', none);
  assert.deepEqual(ids(asifs), ['1001', '1002']);
  assert.deepEqual(asifs.map(p => [p.c, p.d]), [['Pakistan', 2005], ['Bangladesh', 2014]]);
  assert.deepEqual(ids(searchPlayers(players, 'muralid', none)), ['49636']);
  assert.deepEqual(ids(searchPlayers(players, 'MURALI', none)), ['49636']);
  assert.deepEqual(ids(searchPlayers(players, 'Héràth', none)), ['49289']);
  assert.deepEqual(ids(searchPlayers([player('9', 'Chris Tavaré')], 'tavare', none)), ['9']);
  assert.deepEqual(ids(searchPlayers(players, 'asif', new Set(['1001']))), ['1002']);
});

test('search matches the full name, ignores blank queries and caps results', () => {
  const none = new Set();
  assert.deepEqual(ids(searchPlayers(players, '  virat   koh ', none)), ['253802']);
  assert.deepEqual(searchPlayers(players, '   ', none), []);
  assert.deepEqual(searchPlayers(players, 'ohl', none), [kohli]);
  const many = Array.from({ length: 12 }, (_, i) => player(String(i), `Sam Smith ${i}`));
  assert.equal(searchPlayers(many, 'smith', none).length, 8);
  assert.equal(searchPlayers(many, 'smith', none, 3).length, 3);
});

test('onlyGuessed is true only when every match is already guessed', () => {
  assert.equal(onlyGuessed(players, 'kohli', new Set(['253802'])), true);
  assert.equal(onlyGuessed(players, 'asif', new Set(['1001'])), false);
  assert.equal(onlyGuessed(players, 'asif', new Set(['1001', '1002'])), true);
  assert.equal(onlyGuessed(players, 'kohli', new Set()), false);
  assert.equal(onlyGuessed(players, 'nobody at all', new Set(['253802'])), false);
  assert.equal(onlyGuessed(players, '   ', new Set(['253802'])), false);
  // Every match counts, not just the first page of eight.
  const many = Array.from({ length: 12 }, (_, i) => player(String(i), `Sam Smith ${i}`));
  const firstEight = new Set(many.slice(0, 8).map(p => p.id));
  assert.equal(onlyGuessed(many, 'smith', firstEight), false);
});

test('search ignores apostrophes, full stops and hyphens on both sides', () => {
  const none = new Set();
  const obrien = player('5', "Kevin O'Brien");
  const curly = player('6', 'Niall O’Brien');
  const rp = player('7', 'R. P. Singh');
  const hyphen = player('8', 'Mohammad Al-Amin');
  const list = [obrien, curly, rp, hyphen];
  assert.deepEqual(ids(searchPlayers(list, 'O’Brien', none)), ['5', '6']);
  assert.deepEqual(ids(searchPlayers(list, 'O‘brien', none)), ['5', '6']);
  assert.deepEqual(ids(searchPlayers(list, "kevin o'brien", none)), ['5']);
  assert.deepEqual(ids(searchPlayers(list, 'obrien', none)), ['5', '6']);
  assert.deepEqual(ids(searchPlayers(list, 'r. p. sin', none)), ['7']);
  assert.deepEqual(ids(searchPlayers(list, 'r p singh', none)), ['7']);
  assert.deepEqual(ids(searchPlayers(list, 'alamin', none)), ['8']);
  assert.deepEqual(ids(searchPlayers(list, 'al-amin', none)), ['8']);
  assert.deepEqual(searchPlayers(list, "'.-", none), []);
});

test('search matches whole aliases', () => {
  const none = new Set();
  assert.deepEqual(searchPlayers(players, 'v kohli', none), [kohli]);
  assert.deepEqual(searchPlayers(players, 'Muralidaran', none), [murali]);
  const gilchrist = player('5', 'Adam Gilchrist', { al: ['AC Gilchrist'] });
  assert.deepEqual(searchPlayers([gilchrist], 'ac gil', none), [gilchrist]);
  assert.deepEqual(searchPlayers([gilchrist], 'c gilch', none), [gilchrist]);
});

test('search ranks string prefix, then word prefix, then mid-string, before the cap', () => {
  const none = new Set();
  const mid = player('m', 'Aakash Ohlan');
  const word = player('w', 'Sam Lander');
  const start = player('s', 'Lance Gibbs');
  const alias = player('a', 'Rohan Perera', { al: ['Lantra Perera'] });
  const mid2 = player('m2', 'Alan Border');
  const list = [mid2, mid, word, start, alias];
  assert.deepEqual(ids(searchPlayers(list, 'lan', none)), ['s', 'a', 'w', 'm2', 'm']);
  assert.deepEqual(ids(searchPlayers(list, 'lan', none, 2)), ['s', 'a']);
});

test('unknown saved id dropped', () => {
  assert.deepEqual(restoreGuesses(['253802', 'gone'], players), [kohli]);
  assert.deepEqual(restoreGuesses(['49289', '253802'], players), [herath, kohli]);
});

test('shareText for a win and a loss', () => {
  const num = (status, dir) => ({ status, dir, gap: 1 });
  const row = {
    country: 'hit', role: 'miss', bats: 'hit', bowl: 'near',
    runs: num('miss', 'up'), wk: num('near', 'down'), ba: num('hit', null),
    bo: { status: 'miss', dir: null, gap: null }, d: num('near', 'up'),
  };
  const line = '🟩⬜🟩🟨⬜⬆️🟨⬇️🟩⬜🟨⬆️';
  assert.equal(shareText('Test', 14, [row, row, row, row], true),
    ['Crickle Test #14 4/6', line, line, line, line].join('\n'));
  assert.equal(shareText('IPL', 2, [row], false), `Crickle IPL #2 X/6\n${line}`);
});

test('puzzleDate is the inverse of puzzleNumber', () => {
  assert.equal(puzzleDate(1, '2026-12-26'), '2026-12-26');
  assert.equal(puzzleDate(7, '2026-12-26'), '2027-01-01');
});

test('archive days clipped at launch', () => {
  const launch = '2026-12-26';
  assert.deepEqual(archiveDays(1, launch), []);
  assert.deepEqual(archiveDays(5, launch), [
    { n: 1, date: '2026-12-26' }, { n: 2, date: '2026-12-27' },
    { n: 3, date: '2026-12-28' }, { n: 4, date: '2026-12-29' },
  ]);
  const full = archiveDays(40, launch);
  assert.equal(full.length, 30);
  assert.equal(full[0].n, 10);
  assert.equal(full[29].n, 39);
  assert.deepEqual(archiveDays(40, launch, 2).map(day => day.n), [38, 39]);
});

test('shareText marks archive games and hints used', () => {
  const tile = { status: 'hit', dir: null, gap: 0 };
  const row = {
    country: 'hit', role: 'hit', bats: 'hit', bowl: 'hit',
    runs: tile, wk: tile, ba: tile, bo: tile, d: tile,
  };
  const first = (n, count, won, opts) =>
    shareText('Test', n, Array(count).fill(row), won, opts).split('\n')[0];
  assert.equal(first(9, 4, true, { archive: true }), 'Crickle Test #9 Archive 4/6');
  assert.equal(first(14, 4, true, { hints: 2 }), 'Crickle Test #14 4/6 💡2');
  assert.equal(first(9, 4, true, { archive: true, hints: 1 }), 'Crickle Test #9 Archive 4/6 💡1');
  assert.equal(first(9, 6, false, { hints: 3 }), 'Crickle Test #9 X/6 💡3');
  assert.equal(first(9, 4, true, { archive: false, hints: 0 }), 'Crickle Test #9 4/6');
});

test('smoke: real test.json answers all resolve', () => {
  const data = JSON.parse(readFileSync(new URL('../data/test.json', import.meta.url), 'utf8'));
  const first = answerFor(data, 1);
  assert.equal(first.id, data.answers[0]);
  assert.equal(typeof first.n, 'string');
  assert.equal(restoreGuesses(data.answers, data.players).length, data.answers.length);
});

test('ARCHIVE_SPAN is 30 days', () => assert.equal(ARCHIVE_SPAN, 30));

test('puzzleWindow: today is the daily game, the 30 days before it are open archive days', () => {
  assert.deepEqual(puzzleWindow(40, 40), { open: true, mode: 'daily' });
  assert.deepEqual(puzzleWindow(40, 39), { open: true, mode: 'archive' });
  assert.deepEqual(puzzleWindow(40, 10), { open: true, mode: 'archive' });
  assert.deepEqual(puzzleWindow(40, 9), { open: false, mode: 'archive' });
  assert.deepEqual(puzzleWindow(40, 1), { open: false, mode: 'archive' });
});

test('puzzleWindow takes a span', () => {
  assert.deepEqual(puzzleWindow(40, 38, 2), { open: true, mode: 'archive' });
  assert.deepEqual(puzzleWindow(40, 37, 2), { open: false, mode: 'archive' });
});

test('puzzleWindow: a day after today or before launch is never open', () => {
  assert.deepEqual(puzzleWindow(5, 6), { open: false, mode: 'archive' });
  assert.deepEqual(puzzleWindow(5, 0), { open: false, mode: 'archive' });
});

test('msToNextPuzzle counts down to midnight IST', () => {
  assert.equal(msToNextPuzzle(Date.parse('2026-12-27T18:29:59Z')), 1000);
  assert.equal(msToNextPuzzle(Date.parse('2026-12-27T18:30:00Z')), 24 * 60 * 60 * 1000);
  assert.equal(msToNextPuzzle(Date.parse('2026-12-27T06:30:00Z')), 12 * 60 * 60 * 1000);
});

test('formatDate reads an ISO date as a calendar date', () => {
  assert.equal(formatDate('2026-12-26'), '26 Dec 2026');
  assert.equal(formatDate('2026-12-26', { day: 'numeric', month: 'short' }), '26 Dec');
  assert.equal(formatDate('2027-01-01', { day: 'numeric', month: 'long', year: 'numeric' }), '1 January 2027');
  assert.equal(formatDate('2026-12-26', { month: 'short' }), 'Dec');
  assert.equal(formatDate('2026-12-28', { weekday: 'long', day: 'numeric', month: 'long' }), 'Monday 28 December');
});

test('weekday runs Monday 0 to Sunday 6', () => {
  assert.equal(weekday('2026-12-28'), 0);
  assert.equal(weekday('2026-12-26'), 5);
  assert.equal(weekday('2027-01-03'), 6);
});
