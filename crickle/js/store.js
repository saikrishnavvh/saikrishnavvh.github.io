// Saves each tab's daily board, stats and streaks. No DOM.

import { MAX_GUESSES } from './game.js';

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

const emptyBoard = n => ({ n, guesses: [], done: false, won: false });

const defaultStats = () => ({
  played: 0, wins: 0, current: 0, max: 0, dist: Array(MAX_GUESSES).fill(0), lastN: null,
});

function isStats(s) {
  return ['played', 'wins', 'current', 'max'].every(key => Number.isInteger(s?.[key]))
    && Array.isArray(s.dist) && s.dist.length === MAX_GUESSES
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

  function loadBoard(fmt, n) {
    const saved = read(`crickle_board_${fmt}`);
    if (saved?.n !== n || !Array.isArray(saved.guesses)) return emptyBoard(n);
    const won = saved.won === true;
    const done = won || saved.guesses.length >= MAX_GUESSES;
    return { n, guesses: saved.guesses, done, won };
  }

  function saveBoard(fmt, board) {
    write(`crickle_board_${fmt}`, board);
  }

  function loadStats(fmt) {
    const saved = read(`crickle_stats_${fmt}`);
    return isStats(saved) ? saved : defaultStats();
  }

  // n is the puzzle number. Each one counts once, and older ones never count.
  function recordResult(fmt, n, won, guessCount) {
    const stats = loadStats(fmt);
    if (stats.lastN !== null && n <= stats.lastN) return;
    stats.played += 1;
    if (won) {
      stats.wins += 1;
      stats.dist[guessCount - 1] += 1;
      stats.current = stats.lastN === n - 1 ? stats.current + 1 : 1;
    } else {
      stats.current = 0;
    }
    stats.max = Math.max(stats.max, stats.current);
    stats.lastN = n;
    write(`crickle_stats_${fmt}`, stats);
  }

  return { loadBoard, saveBoard, recordResult, loadStats };
}
