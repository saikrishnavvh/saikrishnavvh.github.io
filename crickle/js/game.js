// Pure game logic for Crickle: no DOM, no storage.

export const MAX_GUESSES = 6;
// Days before today that can still be played from the archive.
export const ARCHIVE_SPAN = 30;

export const IST_OFFSET_MS = 330 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export function istDateString(now) {
  return new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function utcDay(dateString) {
  const [y, m, d] = dateString.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY_MS;
}

// Launch day is puzzle 1.
export function puzzleNumber(now, launch) {
  return utcDay(istDateString(now)) - utcDay(launch) + 1;
}

// The IST date of puzzle n, as "YYYY-MM-DD".
export function puzzleDate(n, launch) {
  return new Date((utcDay(launch) + n - 1) * DAY_MS).toISOString().slice(0, 10);
}

// How long until the next puzzle, at midnight IST. now is in milliseconds.
export function msToNextPuzzle(now = Date.now()) {
  return DAY_MS - ((now + IST_OFFSET_MS) % DAY_MS);
}

// "2026-12-26" -> "26 Dec 2026", read as a calendar date with no time zone
// shift. opts are toLocaleDateString options and replace the default.
export function formatDate(iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(utcDay(iso) * DAY_MS).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
}

// Monday is 0, Sunday is 6. Day 0 of the epoch, 1 Jan 1970, was a Thursday.
export function weekday(iso) {
  return (utcDay(iso) + 3) % 7;
}

// Puzzle n seen on day todayN: today's is the daily game; the `span` days
// before it are archive days that can still be played; older ones, and any
// number out of range, are read-only.
export function puzzleWindow(todayN, n, span = ARCHIVE_SPAN) {
  if (n === todayN) return { open: true, mode: 'daily' };
  return { open: n >= 1 && n < todayN && n >= todayN - span, mode: 'archive' };
}

// The puzzles of the `span` days before today, from launch on, oldest first.
export function archiveDays(todayN, launch, span = ARCHIVE_SPAN) {
  const days = [];
  for (let n = Math.max(1, todayN - span); n < todayN; n++) {
    days.push({ n, date: puzzleDate(n, launch) });
  }
  return days;
}

export function answerFor(data, n) {
  const len = data.answers.length;
  // Double modulo so that days before launch (n <= 0) still get an answer.
  const id = data.answers[(((n - 1) % len) + len) % len];
  return data.players.find(p => p.id === id);
}

// Two nulls (unknown batting hand) match; one null does not.
export function compareText(g, a) {
  return g === a ? 'hit' : 'miss';
}

// "Right-arm off-spin" -> arm "Right-arm", type "spin".
function bowlingParts(bucket) {
  const arm = bucket.split(' ')[0];
  return { arm, type: bucket.endsWith('pace') ? 'pace' : 'spin' };
}

export function compareBowling(g, a) {
  if (g === a) return 'hit';
  if (g === "Doesn't bowl" || a === "Doesn't bowl") return 'miss';
  const x = bowlingParts(g);
  const y = bowlingParts(a);
  return x.arm === y.arm || x.type === y.type ? 'near' : 'miss';
}

// dir points from the guess towards the answer.
export function compareNumber(g, a, kind) {
  if (g === null || a === null) {
    return { status: g === a ? 'hit' : 'miss', dir: null, gap: null };
  }
  const gap = Math.round(Math.abs(g - a) * 100) / 100;
  if (gap === 0) return { status: 'hit', dir: null, gap: 0 };
  // gap * 10 <= a is "within 10%" without the float error of 0.1 * a.
  const near = kind === 'year' ? gap <= 3 : gap * 10 <= a + 1e-9;
  return { status: near ? 'near' : 'miss', dir: a > g ? 'up' : 'down', gap };
}

export function evaluateGuess(guess, answer) {
  return {
    country: compareText(guess.c, answer.c),
    role: compareText(guess.r, answer.r),
    bats: compareText(guess.h, answer.h),
    bowl: compareBowling(guess.b, answer.b),
    runs: compareNumber(guess.runs, answer.runs, 'num'),
    wk: compareNumber(guess.wk, answer.wk, 'num'),
    ba: compareNumber(guess.ba, answer.ba, 'num'),
    bo: compareNumber(guess.bo, answer.bo, 'num'),
    d: compareNumber(guess.d, answer.d, 'year'),
  };
}

// Apostrophes (straight and curly, as an iPhone types them), full stops and
// hyphens are dropped from both the query and the names, so "O’Brien" finds
// "Kevin O'Brien" and "inzamamulhaq" finds "Inzamam-ul-Haq". Spaces are kept.
function normalise(text) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    .replace(/['\u2018\u2019\u02BC.\-]/g, '')
    .trim().replace(/\s+/g, ' ');
}

// Lower is better: 0 a name or alias starts with q, 1 a word in one does,
// 2 q appears elsewhere in one. null means no match.
function matchRank(player, q) {
  const names = [player.n, ...player.al].map(normalise);
  if (names.some(name => name.startsWith(q))) return 0;
  if (names.some(name => name.split(' ').some(word => word.startsWith(q)))) return 1;
  return names.some(name => name.includes(q)) ? 2 : null;
}

export function searchPlayers(players, query, exclude, limit = 8) {
  const q = normalise(query);
  if (!q) return [];
  const found = [];
  for (const player of players) {
    if (exclude.has(player.id)) continue;
    const rank = matchRank(player, q);
    if (rank !== null) found.push({ player, rank });
  }
  // The sort is stable, so data order breaks ties within a rank.
  return found.sort((x, y) => x.rank - y.rank).slice(0, limit).map(f => f.player);
}

// True when the query names players but every one of them is already
// guessed, so the search can say "Already guessed" rather than that no
// player matches.
export function onlyGuessed(players, query, guessed) {
  const all = searchPlayers(players, query, new Set(), Infinity);
  return all.length > 0 && all.every(p => guessed.has(p.id));
}

const SQUARES = { hit: '🟩', near: '🟨', miss: '⬜' };
const ARROWS = { up: '⬆️', down: '⬇️' };
const TEXT_TILES = ['country', 'role', 'bats', 'bowl'];
const NUMBER_TILES = ['runs', 'wk', 'ba', 'bo', 'd'];

// opts.archive marks a past day's game; opts.hints counts the hints used.
export function shareText(label, n, results, won, opts = {}) {
  const rows = results.map(result => [
    ...TEXT_TILES.map(key => SQUARES[result[key]]),
    ...NUMBER_TILES.map(key => {
      const { status, dir } = result[key];
      return SQUARES[status] + (status !== 'hit' && dir ? ARROWS[dir] : '');
    }),
  ].join(''));
  const score = won ? results.length : 'X';
  const archive = opts.archive ? ' Archive' : '';
  const hints = opts.hints > 0 ? ` 💡${opts.hints}` : '';
  const title = `Crickle ${label} #${n}${archive} ${score}/${MAX_GUESSES}${hints}`;
  return [title, ...rows].join('\n');
}

export function restoreGuesses(ids, players) {
  const byId = new Map(players.map(p => [p.id, p]));
  return ids.map(id => byId.get(id)).filter(Boolean);
}
