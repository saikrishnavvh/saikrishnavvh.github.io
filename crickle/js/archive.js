// DOM for the archive calendar and the play history. No storage of its own:
// app.js passes the games in and gets the picked puzzle number back.

import { MAX_GUESSES, puzzleDate, puzzleWindow, formatDate, weekday } from './game.js';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// What a saved game says about its day, in a short form for a cell and a
// spoken form for a screen reader.
function stateOf(game) {
  if (!game || game.guesses.length === 0) return { key: 'none', short: '', words: 'not played' };
  const count = game.guesses.length;
  if (game.won) return { key: 'won', short: `${count}/${MAX_GUESSES}`, words: `won in ${count}` };
  if (game.done) return { key: 'lost', short: `X/${MAX_GUESSES}`, words: 'lost' };
  return { key: 'playing', short: `${count}/${MAX_GUESSES}`, words: `in progress, ${count} of ${MAX_GUESSES} guesses` };
}

// days: the archive days, oldest first. Week rows run Monday to Sunday and
// end with today, which is marked and opens the daily game.
// gamesByN: a Map from puzzle number to its saved board.
export function renderCalendar(el, days, todayN, gamesByN, onPick, todayDate) {
  const cells = [...days, { n: todayN, date: todayDate }];
  const blanksBefore = weekday(cells[0].date);
  const blanksAfter = 6 - weekday(todayDate);

  const dayCells = cells.map(({ n, date }, i) => {
    const state = stateOf(gamesByN.get(n));
    const isToday = n === todayN;
    const dom = Number(date.slice(8));
    // The month name goes on the first cell and on each 1st.
    const month = i === 0 || dom === 1 ? `<span class="mon">${formatDate(date, { month: 'short' })}</span>` : '';
    const spoken = `${formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}, puzzle ${n}, ${state.words}${isToday ? ', today' : ''}`;
    return `<button type="button" class="day ${state.key}${isToday ? ' today' : ''}" data-n="${n}"
      aria-label="${spoken}"${isToday ? ' aria-current="date"' : ''}>
      ${state.key === 'won' ? '<span class="mark" aria-hidden="true"></span>' : ''}
      ${month}<span class="dom" aria-hidden="true">${dom}</span>
      <span class="st" aria-hidden="true">${isToday && !state.short ? 'Today' : state.short}</span>
    </button>`;
  });
  const blank = '<span class="day blank" aria-hidden="true"></span>';

  el.innerHTML = `
    <div class="cal-dow" aria-hidden="true">${WEEKDAYS.map(w => `<span>${w.slice(0, 1)}</span>`).join('')}</div>
    <div class="cal" role="group" aria-label="Puzzles by day">
      ${blank.repeat(blanksBefore)}${dayCells.join('')}${blank.repeat(blanksAfter)}
    </div>
    <ul class="cal-key" aria-hidden="true">
      <li><span class="day won"><span class="mark"></span></span>Won</li>
      <li><span class="day lost"></span>Lost</li>
      <li><span class="day playing"></span>In progress</li>
      <li><span class="day none"></span>Not played</li>
    </ul>`;

  el.querySelector('.cal').addEventListener('click', event => {
    const btn = event.target.closest('button[data-n]');
    if (btn) onPick(Number(btn.dataset.n));
  });
}

// The result a history line shows. An unfinished game older than the
// archive window can't be played any more, so it is Unfinished, not In progress.
export function historyResult(game, todayN) {
  const { key } = stateOf(game);
  if (key === 'won') return { key, words: `Won in ${game.guesses.length}` };
  if (key === 'lost') return { key, words: 'Lost' };
  if (!puzzleWindow(todayN, game.n).open) return { key: 'unfinished', words: 'Unfinished' };
  return { key, words: 'In progress' };
}

// games: saved boards, newest first. Each line: date · #n · result · 💡k · Archive.
export function renderHistory(el, games, launch, todayN, onPick) {
  if (games.length === 0) {
    el.innerHTML = '<p class="stats-note">Games you play on this tab show here.</p>';
    return;
  }
  el.innerHTML = `<ul class="history">${games.map(game => {
    const result = historyResult(game, todayN);
    const date = formatDate(puzzleDate(game.n, launch));
    const hints = game.hints > 0
      ? `<span class="h-hints"><span aria-hidden="true">💡${game.hints}</span><span class="visually-hidden">, ${game.hints} ${game.hints === 1 ? 'hint' : 'hints'}</span></span>`
      : '';
    return `<li><button type="button" data-n="${game.n}">
      <span class="h-date">${date}</span>
      <span class="h-n">#${game.n}</span>
      <span class="h-res ${result.key}">${result.words}</span>
      ${hints}
      ${game.archive ? '<span class="tag">Archive</span>' : ''}
    </button></li>`;
  }).join('')}</ul>`;

  el.querySelector('.history').addEventListener('click', event => {
    const btn = event.target.closest('button[data-n]');
    if (btn) onPick(Number(btn.dataset.n));
  });
}
