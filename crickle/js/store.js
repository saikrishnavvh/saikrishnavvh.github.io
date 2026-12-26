// Saves every game of each tab, plus its stats and streaks. No DOM.
// crickle_games_<fmt> holds { [n]: board }; crickle_stats_<fmt> holds stats.

import { MAX_GUESSES } from './game.js';

const MAX_HINTS = 3;

// With site data blocked, even reading globalThis.localStorage throws.
function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Puzzle numbers are capped at 1e6 (about 2,700 years of days), so a key
// tampered with in storage can't reach puzzleDate as an invalid date.
const MAX_PUZZLE = 1e6;
const isPuzzleKey = key => /^[1-9]\d*$/.test(key) && Number(key) <= MAX_PUZZLE;

const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);

// Rebuilds a board from whatever was saved, so bad values can't leak out.
// done follows from the guesses, never from the saved flag.
function cleanBoard(n, saved) {
  const raw = isObject(saved) && Array.isArray(saved.guesses) ? saved.guesses : [];
  const guesses = raw.filter(g => typeof g === 'string').slice(0, MAX_GUESSES);
  const hints = Number.isInteger(saved?.hints) ? Math.min(MAX_HINTS, Math.max(0, saved.hints)) : 0;
  const won = saved?.won === true && guesses.length > 0;
  return {
    n,
    guesses,
    hints,
    archive: saved?.archive === true,
    done: won || guesses.length >= MAX_GUESSES,
    won,
  };
}

const defaultStats = () => ({
  played: 0, wins: 0, current: 0, max: 0, dist: Array(MAX_GUESSES).fill(0), lastN: null, noHintWins: 0,
});

const isCount = value => Number.isInteger(value) && value >= 0;

function isStats(s) {
  return ['played', 'wins', 'current', 'max'].every(key => isCount(s?.[key]))
    && Array.isArray(s.dist) && s.dist.length === MAX_GUESSES && s.dist.every(isCount)
    && (s.lastN === null || Number.isInteger(s.lastN));
}

export function createStore(storage = browserStorage()) {
  // Holds only the values that storage refused to take.
  const memory = new Map();

  function read(key) {
    if (memory.has(key)) return parse(memory.get(key));
    try {
      return parse(storage.getItem(key));
    } catch {
      return null;
    }
  }

  function write(key, value) {
    const text = JSON.stringify(value);
    try {
      storage.setItem(key, text);
      memory.delete(key);
    } catch {
      memory.set(key, text);
    }
  }

  function readGames(fmt) {
    const games = read(`crickle_games_${fmt}`);
    return isObject(games) ? games : {};
  }

  function loadBoard(fmt, n) {
    const games = readGames(fmt);
    return cleanBoard(n, Object.hasOwn(games, n) ? games[n] : null);
  }

  // False when the stored board has moved on from the one on screen, as when
  // the same puzzle is played in another browser tab.
  function isCurrent(fmt, board) {
    const stored = loadBoard(fmt, board.n);
    return stored.hints === board.hints
      && stored.guesses.length === board.guesses.length
      && stored.guesses.every((id, i) => id === board.guesses[i]);
  }

  // Only puzzle-number keys, each cleaned, so junk never gets written back.
  function cleanGames(fmt) {
    const games = readGames(fmt);
    const clean = {};
    for (const key of Object.keys(games)) {
      if (isPuzzleKey(key)) clean[key] = cleanBoard(Number(key), games[key]);
    }
    return clean;
  }

  function saveBoard(fmt, board) {
    const games = cleanGames(fmt);
    games[board.n] = cleanBoard(board.n, board);
    write(`crickle_games_${fmt}`, games);
  }

  // Every game with at least one guess, newest puzzle first.
  function listGames(fmt) {
    return Object.values(cleanGames(fmt))
      .filter(board => board.guesses.length > 0)
      .sort((a, b) => b.n - a.n);
  }

  function loadStats(fmt) {
    const saved = read(`crickle_stats_${fmt}`);
    if (!isStats(saved)) return defaultStats();
    return { ...saved, noHintWins: isCount(saved.noHintWins) ? saved.noHintWins : 0 };
  }

  // A game counts toward stats only when finished on its own puzzle day.
  // Each daily puzzle counts once, and older ones never count.
  // A board already finished is returned as stored, so reopening it later
  // can never change its archive flag, its hints or the stats.
  function finishGame(fmt, board, todayN) {
    const stored = loadBoard(fmt, board.n);
    if (stored.done) return stored;
    const clean = cleanBoard(board.n, board);
    if (clean.n !== todayN) {
      clean.archive = true;
    } else if (clean.done) {
      const stats = loadStats(fmt);
      if (stats.lastN === null || clean.n > stats.lastN) {
        stats.played += 1;
        if (clean.won) {
          stats.wins += 1;
          stats.dist[clean.guesses.length - 1] += 1;
          stats.current = stats.lastN === clean.n - 1 ? stats.current + 1 : 1;
          if (clean.hints === 0) stats.noHintWins += 1;
        } else {
          stats.current = 0;
        }
        stats.max = Math.max(stats.max, stats.current);
        stats.lastN = clean.n;
        write(`crickle_stats_${fmt}`, stats);
      }
    }
    saveBoard(fmt, clean);
    return clean;
  }

  return { loadBoard, isCurrent, saveBoard, listGames, finishGame, loadStats };
}
