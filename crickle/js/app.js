// DOM for Crickle: tabs, search, the guess grid, hints, modals, share.

import {
  MAX_GUESSES, ARCHIVE_SPAN, puzzleNumber, puzzleDate, archiveDays, puzzleWindow, msToNextPuzzle,
  formatDate, answerFor, evaluateGuess, searchPlayers, onlyGuessed, shareText, restoreGuesses,
} from './game.js';
import { hintsUnlocked, hintTexts } from './hints.js';
import { renderCalendar, renderHistory } from './archive.js';
import { createStore } from './store.js';
import * as motion from './motion.js';
import { cardBlob, cardFileName } from './card.js';

const FORMATS = [
  { key: 'test', label: 'Test' },
  { key: 'odi', label: 'ODI' },
  { key: 't20i', label: 'T20I' },
  { key: 'ipl', label: 'IPL' },
];
const TAB_KEY = 'crickle_tab';
const HELP_SEEN_KEY = 'crickle_help_seen';
const STATUS_WORDS = { hit: 'exact', near: 'close', miss: 'not close' };
const LONG_DATE = { day: 'numeric', month: 'long', year: 'numeric' };

const store = createStore();
const $ = id => document.getElementById(id);

// ---------- small helpers ----------

function esc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function readLocal(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage blocked: fine */ }
}

const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const avgFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const gapFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

function fmtValue(value, kind) {
  if (value === null || value === undefined) return '–';
  if (kind === 'year') return String(value);
  if (kind === 'avg') return avgFmt.format(value);
  return intFmt.format(value);
}

function fmtGap(res, kind) {
  if (!res.dir || res.gap === null) return '';
  const arrow = res.dir === 'up' ? '↑' : '↓';
  const sign = res.dir === 'up' ? '+' : '−';
  const gap = kind === 'year' ? String(res.gap) : gapFmt.format(res.gap);
  return `${arrow} ${sign}${gap}`;
}

function fmtCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map(x => String(x).padStart(2, '0')).join(':');
}

let toastTimer;
function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

// Says a message to screen readers only, through a polite live region.
// Cleared first so the same words are read again.
function announce(message) {
  const el = $('announce');
  el.textContent = '';
  setTimeout(() => { el.textContent = message; }, 50);
}

// ---------- data ----------

const dataPromises = new Map();
const loaded = new Map();

function loadData(fmt) {
  if (!dataPromises.has(fmt)) {
    const promise = fetch(`data/${fmt}.json`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => { loaded.set(fmt, data); return data; });
    // A failed load can be retried on the next tab switch.
    promise.catch(() => dataPromises.delete(fmt));
    dataPromises.set(fmt, promise);
  }
  return dataPromises.get(fmt);
}

// ---------- state ----------

// view describes the puzzle on screen. players are the restored guesses.
// mode is 'daily' for today's puzzle and 'archive' for an earlier one.
// open says whether the day can still be played (today, or inside the
// archive window when the view was opened); it stays fixed while the view
// is on screen, so an archive board left open past midnight stays playable.
let view = null;
let openToken = 0;
let activeFmt = FORMATS.some(f => f.key === readLocal(TAB_KEY)) ? readLocal(TAB_KEY) : 'test';

function buildView(fmt, data, wanted = null) {
  const todayN = puzzleNumber(new Date(), data.launch);
  if (todayN < 1) return { fmt, data, n: todayN, mode: 'daily', prelaunch: true };
  const n = Number.isInteger(wanted) && wanted >= 1 && wanted < todayN ? wanted : todayN;
  const { open, mode } = puzzleWindow(todayN, n);
  const answer = answerFor(data, n);
  // A build run with --allow-missing-answers can leave an answer id with no
  // player; show a notice instead of a board that can't be scored.
  if (!answer) return { fmt, data, n, mode, prelaunch: false, unavailable: true };
  // The board keeps its saved ids and done/won, so a data refresh that drops
  // a guessed player never reopens a finished board. Cards show only the
  // players that still resolve.
  const board = store.loadBoard(fmt, n);
  const players = restoreGuesses(board.guesses, data.players);
  return { fmt, data, n, mode, open, answer, board, players, prelaunch: false };
}

// True when the tab on screen has a board to play or show.
function playable() {
  return Boolean(view && !view.prelaunch && !view.unavailable);
}

// True when the board on screen takes guesses and hints.
function canGuess() {
  return playable() && view.open && !view.board.done;
}

// Opens puzzle n of a tab, or today's when n is null or out of range.
// swap fades the new contents in, for a change the player asked for.
async function openPuzzle(fmt, n = null, swap = false) {
  activeFmt = fmt;
  writeLocal(TAB_KEY, fmt);
  renderTabs();
  const token = ++openToken;
  let data;
  try {
    data = await loadData(fmt);
  } catch {
    if (token !== openToken) return;
    view = null;
    showMessage(`Couldn't load the ${labelOf(fmt)} players. Check your connection and reload the page.`);
    return;
  }
  if (token !== openToken) return;
  view = buildView(fmt, data, n);
  renderView();
  renderTabs();
  if (swap) motion.swapBoard($('play'));
}

// Clears the search box, then opens puzzle n of a tab (today's when n is null).
function goTo(fmt, n = null, swap = false) {
  closeSuggestions();
  input.value = '';
  return openPuzzle(fmt, n, swap);
}

// Moves focus to the puzzle line so a screen reader reads the new puzzle.
function focusLabel() {
  $('puzzle-label').focus({ preventScroll: true });
}

function labelOf(fmt) {
  return FORMATS.find(f => f.key === fmt).label;
}

// True when the IST day has moved on since a daily view was opened.
// An archive view never moves.
function dayChanged() {
  return Boolean(view && view.mode === 'daily' && puzzleNumber(new Date(), view.data.launch) !== view.n);
}

function checkDay() {
  renderTabs();
  if (dayChanged()) goTo(view.fmt);
}

// ---------- tabs ----------

function tabDone(fmt) {
  const data = loaded.get(fmt);
  if (!data) return false;
  const n = puzzleNumber(new Date(), data.launch);
  return n >= 1 && store.loadBoard(fmt, n).done;
}

$('tabs').innerHTML = FORMATS.map(({ key, label }) =>
  `<button type="button" class="tab" role="tab" id="tab-${key}" data-fmt="${key}"
    aria-controls="play">${label}<span class="done" hidden><span aria-hidden="true">✓</span><span class="visually-hidden">, done today</span></span></button>`).join('');

// Updated in place so a focused tab keeps its focus.
function renderTabs() {
  $('play').setAttribute('aria-labelledby', `tab-${activeFmt}`);
  for (const { key } of FORMATS) {
    const btn = $(`tab-${key}`);
    const selected = key === activeFmt;
    btn.setAttribute('aria-selected', String(selected));
    btn.tabIndex = selected ? 0 : -1;
    btn.querySelector('.done').hidden = !tabDone(key);
  }
}

$('tabs').addEventListener('click', event => {
  const btn = event.target.closest('.tab');
  if (btn && btn.dataset.fmt !== activeFmt) goTo(btn.dataset.fmt, null, true);
});

$('tabs').addEventListener('keydown', event => {
  const i = FORMATS.findIndex(f => f.key === activeFmt);
  let next = null;
  if (event.key === 'ArrowRight') next = (i + 1) % FORMATS.length;
  if (event.key === 'ArrowLeft') next = (i + FORMATS.length - 1) % FORMATS.length;
  if (next === null) return;
  event.preventDefault();
  goTo(FORMATS[next].key, null, true).then(() => $(`tab-${FORMATS[next].key}`)?.focus());
});

// ---------- rendering ----------

function showMessage(html) {
  $('over').hidden = true;
  $('hints').hidden = true;
  $('search').hidden = true;
  $('result').hidden = true;
  $('board').hidden = true;
  $('guesses').innerHTML = '';
  const notice = $('notice');
  notice.className = 'notice';
  notice.innerHTML = html;
  notice.hidden = false;
  stopCountdown();
}

function renderView(freshIndex = -1) {
  // A reveal still running finishes at once, so the board it was drawing
  // is never left half turned when it is replaced.
  motion.settle();
  if (view.prelaunch) {
    showMessage(`<b>Crickle starts on ${esc(formatDate(view.data.launch, LONG_DATE))}</b>
      A new cricketer to find every day in each of Test, ODI, T20I and IPL.`);
    return;
  }
  if (view.unavailable) {
    const which = view.mode === 'daily' ? "Today's" : 'This';
    showMessage(`<b>${which} puzzle is unavailable</b>
      ${which} ${esc(view.data.label)} player is missing from the data. Try another tab, or come back tomorrow.`);
    renderLabel();
    return;
  }
  const { board, players, answer } = view;
  const live = canGuess();

  renderLabel();
  renderHints();

  $('search').hidden = !live;
  noteSearchHeight();
  const notice = $('notice');
  if (live && board.guesses.length === 0) {
    notice.className = 'notice quiet';
    notice.textContent = 'Start typing a name to make your first guess.';
    notice.hidden = false;
  } else if (!live && !board.done) {
    notice.className = 'notice quiet';
    notice.textContent = `This puzzle is older than ${ARCHIVE_SPAN} days, so it can't be finished now.`;
    notice.hidden = false;
  } else {
    notice.hidden = true;
  }

  // Six rows from the start, first guess at the top, as in Wordle.
  const rows = [];
  for (let i = 0; i < MAX_GUESSES; i++) {
    rows.push(i < players.length
      ? cardHTML(players[i], evaluateGuess(players[i], answer), i, i === freshIndex)
      : slotHTML(i, !live ? 'unused' : i === players.length ? 'next' : ''));
  }
  $('guesses').innerHTML = rows.join('');
  $('board').hidden = false;
  fitTiles();

  if (board.done) renderResult();
  else {
    $('result').hidden = true;
    stopCountdown();
  }
}

// True when the board on screen is, or will be, an archive game. A
// finished board keeps the flag it was saved with, so a daily game looked
// at on a later day is not called an archive game.
function isArchiveGame() {
  if (view.mode !== 'archive') return false;
  return !view.board || !view.board.done || view.board.archive;
}

// "Test #14 · 26 Dec", or "Test #9 · 21 Dec · Archive" with a way back.
function renderLabel() {
  const { data, n, mode } = view;
  $('over').hidden = false;
  const archive = isArchiveGame() ? ' · <span class="tag">Archive</span>' : '';
  $('puzzle-label').innerHTML = `<b>${esc(data.label)} #${n}</b> · ${esc(formatDate(puzzleDate(n, data.launch), { day: 'numeric', month: 'short' }))}${archive}`;
  $('today-btn').hidden = mode !== 'archive';
}

// ---------- hints ----------

// Three slots: locked, ready to show, or shown. A finished board keeps the
// hints that were shown and offers no more.
function renderHints() {
  const el = $('hints');
  const { board, answer, data, fmt } = view;
  const live = canGuess();
  if (!live && board.hints === 0) {
    el.hidden = true;
    el.innerHTML = '';
    return;
  }
  const texts = hintTexts(answer, data.players, fmt, data.label);
  // An unfinished board has no right guess, so every guess is a wrong one.
  const unlocked = live ? hintsUnlocked(board.guesses.length) : 0;
  const slots = [1, 2, 3].map(k => {
    if (k <= board.hints) {
      return `<li class="hint shown" id="hint-${k}" tabindex="-1"><span class="k">Hint ${k}</span><span class="visually-hidden">: </span><span class="t">${esc(texts[k - 1])}</span></li>`;
    }
    if (!live) return '';
    if (k <= unlocked && k === board.hints + 1) {
      return `<li class="hint ready"><button type="button" data-hint="${k}">Show hint ${k}</button></li>`;
    }
    if (k <= unlocked) return `<li class="hint locked">Hint ${k} opens after hint ${k - 1}</li>`;
    return `<li class="hint locked">Hint ${k} unlocks after ${k + 1} wrong guesses</li>`;
  });
  el.innerHTML = slots.join('');
  el.classList.toggle('finished', !live);
  el.hidden = false;
}

function revealHint(k) {
  if (!canGuess()) return;
  // A daily page left open across IST midnight must not touch yesterday's board.
  if (dayChanged()) {
    toast("A new day's puzzle has started");
    goTo(view.fmt);
    return;
  }
  if (!store.isCurrent(view.fmt, view.board)) return reopenChanged();
  const { board } = view;
  if (k !== board.hints + 1 || k > hintsUnlocked(board.guesses.length)) return;
  board.hints = k;
  if (view.mode === 'archive') board.archive = true;
  store.saveBoard(view.fmt, board);
  renderHints();
  motion.revealHint($(`hint-${k}`));
  // Opening one hint can make the next one ready at once.
  motion.pulseHint($('hints').querySelector('.hint.ready button'));
  $(`hint-${k}`)?.focus({ preventScroll: true });
}

$('hints').addEventListener('click', event => {
  const btn = event.target.closest('button[data-hint]');
  if (btn) revealHint(Number(btn.dataset.hint));
});

$('today-btn').addEventListener('click', () => {
  goTo(view.fmt, null, true).then(focusLabel);
});

// The board is a grid whose columns are shared by the header and every
// row. On a phone a row is the player's name on a line of its own, then two
// lines of five blocks: Country, Role, Bats, Bowling, Debut over Runs,
// Wickets, Bat avg, Bowl avg. On a wide screen it is one line: the name,
// then all nine blocks. The blocks stay in share order in the page, so a
// screen reader reads them in that order; CSS moves Debut on a phone.
// ip is a block's place on a phone, for the order the flip runs in.
const COLUMNS = [
  { key: 'country', label: 'Country', ip: 1 },
  { key: 'role', label: 'Role', ip: 2 },
  { key: 'bats', label: 'Bats', ip: 3 },
  { key: 'bowl', label: 'Bowling', ip: 4 },
  { key: 'runs', label: 'Runs', ip: 6 },
  { key: 'wk', label: 'Wickets', ip: 7 },
  { key: 'ba', label: 'Bat avg', ip: 8 },
  { key: 'bo', label: 'Bowl avg', ip: 9 },
  { key: 'debut', label: 'Debut', ip: 5 },
];

$('board-head').innerHTML = `<span class="h-name">Player</span>${COLUMNS.map(c =>
  `<span class="h-${c.key}">${esc(c.label)}</span>`).join('')}`;

// An empty row: outlined blocks, lower than a guess, with its number.
function slotHTML(index, state) {
  const spoken = state === 'unused' ? ', not used' : ', empty';
  return `<li class="row slot${state ? ` ${state}` : ''}">
    <span class="visually-hidden">Guess ${index + 1}${spoken}</span>
    <span class="tile name" aria-hidden="true">${index + 1}</span>
    ${COLUMNS.map(c => `<span class="tile empty c-${c.key}" aria-hidden="true"></span>`).join('')}
  </li>`;
}

// A block shows only its value; its column header names it. Words never
// break inside: "Right-arm leg-spin" wraps as "Right-arm / leg-spin". Role
// is the one value that may break after its hyphen ("Wicket- / keeper").
function textTile(col, value, status, i) {
  const shown = value ?? '–';
  const keepWords = col.key !== 'role';
  const pieces = keepWords ? shown.split(' ') : shown.split(/[\s-]+/);
  const inner = keepWords
    ? pieces.map(word => `<span class="w">${esc(word)}</span>`).join(' ')
    : esc(shown);
  return `<div class="tile ${status} c-${col.key}${sizeClass(pieces)}" style="--i:${i};--ip:${col.ip}">
    <span class="visually-hidden">${esc(`${col.label}: ${shown}, ${STATUS_WORDS[status]}.`)}</span>
    ${status === 'hit' ? '<span class="mark" aria-hidden="true"></span>' : ''}
    <span class="value" aria-hidden="true">${inner}</span>
  </div>`;
}

function numTile(col, value, res, kind, i) {
  const shown = fmtValue(value, kind);
  // Debut shows only the arrow: the year gap gives the answer away too easily.
  const year = kind === 'year';
  const gap = year ? (res.dir && res.gap !== null ? (res.dir === 'up' ? '↑' : '↓') : '') : fmtGap(res, kind);
  const spoken = !gap
    ? `${shown}, ${STATUS_WORDS[res.status]}`
    : year
      ? `${shown}, ${STATUS_WORDS[res.status]}, answer debuted ${res.dir === 'up' ? 'later' : 'earlier'}`
      : `${shown}, ${STATUS_WORDS[res.status]}, answer is ${res.dir === 'up' ? 'higher' : 'lower'} by ${gap.slice(3)}`;
  return `<div class="tile num ${res.status} c-${col.key}" style="--i:${i};--ip:${col.ip}">
    <span class="visually-hidden">${esc(`${col.label}: ${spoken}.`)}</span>
    ${res.status === 'hit' ? '<span class="mark" aria-hidden="true"></span>' : ''}
    <span class="value" aria-hidden="true">${esc(shown)}</span>
    ${gap ? `<span class="gap" aria-hidden="true">${esc(gap)}</span>` : ''}
  </div>`;
}

// A first guess at the type size for a block, from its longest piece that
// can't break. fitTiles() then shrinks anything that still doesn't fit.
function sizeClass(pieces) {
  const longest = Math.max(...pieces.map(w => w.length));
  if (longest >= 10) return ' longer';
  return longest >= 8 ? ' long' : '';
}

// Shrinks a value or gap line, half a pixel at a time, until its widest
// word fits the block, so nothing overflows whatever fonts the phone has.
function fitTiles() {
  for (const el of $('guesses').querySelectorAll('.tile:not(.name) .value, .tile .gap')) {
    el.style.fontSize = '';
    if (!el.clientWidth) continue;
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth + 0.5 && size > 8) {
      size -= 0.5;
      el.style.fontSize = `${size}px`;
    }
  }
}

// Block widths follow the page width only, so a height-only resize (the
// address bar folding away, the keyboard opening) needs no refit.
let fitFrame = 0;
let fitWidth = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth === fitWidth) return;
  fitWidth = window.innerWidth;
  cancelAnimationFrame(fitFrame);
  fitFrame = requestAnimationFrame(() => {
    // A count-up still running would be measured mid-count.
    motion.settle();
    fitTiles();
  });
});

// The column header sticks just under the sticky search box; this tells
// the CSS how tall that box is (0 while it is hidden).
function noteSearchHeight() {
  $('play').style.setProperty('--search-h', `${$('search').offsetHeight}px`);
}
if ('ResizeObserver' in window) new ResizeObserver(noteSearchHeight).observe($('search'));

// A soft hyphen mid-word lets "Wickramasinghe" break as "Wickrama-singhe"
// in a narrow name cell. Browsers don't hyphenate most surnames on their own.
// The break goes nearest the middle at a syllable-like point: "a|da" first,
// then between two consonants as in "Nether|lands".
const isVowel = ch => /[aeiouy]/i.test(ch);
function splitPoint(word) {
  const rules = [
    i => isVowel(word[i - 1]) && !isVowel(word[i]) && isVowel(word[i + 1]),
    i => !isVowel(word[i - 1]) && !isVowel(word[i]) && isVowel(word[i + 1]),
  ];
  for (const rule of rules) {
    let best = null;
    for (let i = 3; i <= word.length - 3; i++) {
      if (rule(i) && (best === null || Math.abs(i - word.length / 2) <= Math.abs(best - word.length / 2))) best = i;
    }
    if (best !== null) return best;
  }
  return Math.ceil(word.length / 2);
}

function breakable(name) {
  return name.split(' ').map(word => {
    if (word.length < 9 || word.includes('-')) return word;
    const at = splitPoint(word);
    return `${word.slice(0, at)}\u00AD${word.slice(at)}`;
  }).join(' ');
}

function cardHTML(p, r, index, fresh) {
  const [country, role, bats, bowl, runs, wk, ba, bo, debut] = COLUMNS;
  return `<li class="row card${fresh ? ' fresh' : ''}">
    <div class="tile name" style="--i:0;--ip:0"><span class="visually-hidden">Guess ${index + 1}: ${esc(p.n)}.</span><span class="value" aria-hidden="true">${esc(breakable(p.n))}</span></div>
    ${textTile(country, p.c, r.country, 1)}
    ${textTile(role, p.r, r.role, 2)}
    ${textTile(bats, p.h, r.bats, 3)}
    ${textTile(bowl, p.b, r.bowl, 4)}
    ${numTile(runs, p.runs, r.runs, 'int', 5)}
    ${numTile(wk, p.wk, r.wk, 'int', 6)}
    ${numTile(ba, p.ba, r.ba, 'avg', 7)}
    ${numTile(bo, p.bo, r.bo, 'avg', 8)}
    ${numTile(debut, p.d, r.d, 'year', 9)}
  </li>`;
}

function renderResult() {
  const { answer: a, board } = view;
  const heading = board.won
    ? (board.guesses.length === 1 ? 'First ball. Got it in 1.' : `Got it in ${board.guesses.length}.`)
    : 'Out of guesses. The answer was';
  const facts = [
    ['Country', a.c], ['Role', a.r], ['Bats', a.h ?? '–'], ['Bowling', a.b],
    ['Runs', fmtValue(a.runs, 'int')], ['Wickets', fmtValue(a.wk, 'int')],
    ['Bat avg', fmtValue(a.ba, 'avg')], ['Bowl avg', fmtValue(a.bo, 'avg')],
    ['Debut', fmtValue(a.d, 'year')],
  ];
  const el = $('result');
  el.innerHTML = `
    <h2 id="result-title">${esc(heading)}</h2>
    <p class="answer-name">${esc(a.n)}</p>
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${a.ao ? `<p class="asof">Stats as of ${esc(formatDate(a.ao))}</p>` : '<p class="asof"></p>'}
    <div class="result-actions">
      <button type="button" class="btn" id="share-btn">Share result</button>
      ${view.mode === 'daily'
    ? `<p class="next">Next ${esc(view.data.label)} player in <b id="countdown">${fmtCountdown(msToNextPuzzle())}</b></p>`
    : `<p class="next">${board.archive
      ? "An archive game. It doesn't count toward your stats."
      : 'Played as a daily game on its day.'}</p>`}
    </div>`;
  el.hidden = false;
  $('share-btn').addEventListener('click', share);
  prepareCard();
  if (view.mode === 'daily') startCountdown();
  else stopCountdown();
}

// ---------- countdown ----------

let countdownTimer = null;
function startCountdown() {
  stopCountdown();
  countdownTimer = setInterval(() => {
    const el = $('countdown');
    if (!el) return stopCountdown();
    const ms = msToNextPuzzle();
    el.textContent = fmtCountdown(ms);
    if (ms < 1000 || dayChanged()) {
      stopCountdown();
      setTimeout(checkDay, 1200);
    }
  }, 1000);
}
function stopCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = null;
}

// ---------- share ----------

// The result is shared as a PNG card plus a line of text and the link.
// iOS Safari only lets navigator.share run straight from the tap, with no
// await before it, so the card is drawn ahead of time: when the result
// shows, and again whenever the finished board changes.
let card = null;   // { key, file, blob, promise }
let sharing = false; // a share sheet is open
let cardToken = 0;

function shareUrl() {
  return `${location.origin}${location.pathname}`;
}

function shareParts() {
  const { data, n, players, answer, board } = view;
  const results = players.map(p => evaluateGuess(p, answer));
  const text = shareText(data.label, n, results, board.won, { archive: board.archive, hints: board.hints });
  return { results, text, title: text.split('\n')[0] };
}

// A key for what the card shows, so an unchanged board isn't redrawn.
function cardKey() {
  const { fmt, n, board } = view;
  return [fmt, n, board.guesses.join(','), board.won, board.archive, board.hints].join('|');
}

function prepareCard() {
  if (!playable() || !view.board.done) return;
  const key = cardKey();
  if (card && card.key === key) return;
  const token = ++cardToken;
  const { data, n, board } = view;
  const { results } = shareParts();
  const name = cardFileName(data.label, n);
  const promise = cardBlob({
    label: data.label, n, results, won: board.won, archive: board.archive, hints: board.hints,
  });
  card = { key, file: null, blob: null, promise };
  promise.then(blob => {
    if (token !== cardToken) return;
    card.blob = blob;
    try { card.file = new File([blob], name, { type: 'image/png' }); } catch { card.file = null; }
  }).catch(() => {
    if (token === cardToken) card = null;
  });
}

// Runs inside the click: the first await is navigator.share itself. A tap
// while the share sheet is still open is ignored; otherwise share() would
// reject with InvalidStateError and fall through to an unasked-for copy.
async function share() {
  if (sharing) return;
  if (playable() && view.board.done) prepareCard();
  const ready = card && card.key === cardKey() ? card : null;
  const { text, title } = shareParts();
  const caption = `${title}\n${shareUrl()}`;

  const file = ready?.file;
  if (file && navigator.canShare?.({ files: [file] })) {
    sharing = true;
    try {
      await navigator.share({ files: [file], text: caption });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return; // the player closed the share sheet
      // Anything else: try the clipboard instead.
    } finally {
      sharing = false;
    }
  }

  const image = ready && (ready.blob || ready.promise);
  if (image && typeof ClipboardItem === 'function' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'image/png': image,
        'text/plain': new Blob([caption], { type: 'text/plain' }),
      })]);
      toast('Image copied');
      return;
    } catch {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
        toast('Image copied');
        return;
      } catch { /* fall through to the text copy */ }
    }
  }

  copyText(`${text}\n${shareUrl()}`);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copied');
  } catch {
    // Clipboard API is missing outside secure contexts; fall back to a selection copy.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    toast(ok ? 'Copied' : "Couldn't copy. Try again.");
  }
}

// ---------- search ----------

const input = $('guess-input');
const list = $('suggestions');
let matches = [];
let activeIndex = -1;

function closeSuggestions() {
  matches = [];
  activeIndex = -1;
  list.hidden = true;
  list.innerHTML = '';
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
}

function renderSuggestions() {
  if (!input.value.trim()) return closeSuggestions();
  if (matches.length === 0) {
    const why = onlyGuessed(view.data.players, input.value, new Set(view.board.guesses))
      ? 'Already guessed' : 'No player by that name in this pool';
    list.innerHTML = `<li class="empty" role="option" aria-disabled="true">${why}</li>`;
  } else {
    list.innerHTML = matches.map((p, i) => `<li role="option" id="opt-${i}" data-i="${i}"
      aria-selected="${i === activeIndex}"><span class="who">${esc(p.n)}</span>
      <span class="meta">${esc(p.c)} · ${esc(p.d)}</span></li>`).join('');
  }
  list.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  if (activeIndex >= 0) {
    input.setAttribute('aria-activedescendant', `opt-${activeIndex}`);
    $(`opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  } else {
    input.removeAttribute('aria-activedescendant');
  }
}

input.addEventListener('input', () => {
  if (!canGuess()) return;
  matches = searchPlayers(view.data.players, input.value, new Set(view.board.guesses), 8);
  activeIndex = matches.length ? 0 : -1;
  renderSuggestions();
});

input.addEventListener('keydown', event => {
  if (list.hidden) return;
  if (event.key === 'ArrowDown' && matches.length) {
    event.preventDefault();
    activeIndex = (activeIndex + 1) % matches.length;
    renderSuggestions();
  } else if (event.key === 'ArrowUp' && matches.length) {
    event.preventDefault();
    activeIndex = (activeIndex - 1 + matches.length) % matches.length;
    renderSuggestions();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    if (activeIndex >= 0) submitGuess(matches[activeIndex]);
    else motion.shake($('search'));
  } else if (event.key === 'Escape') {
    closeSuggestions();
  }
});

// mousedown keeps focus in the input; click does the pick.
list.addEventListener('mousedown', event => event.preventDefault());
list.addEventListener('click', event => {
  const li = event.target.closest('li[data-i]');
  if (li) submitGuess(matches[Number(li.dataset.i)]);
});

input.addEventListener('blur', () => setTimeout(closeSuggestions, 150));

function submitGuess(player) {
  if (!player || !canGuess()) return;
  // A daily page left open across IST midnight must not add to yesterday's
  // board. An archive page stays on its day.
  if (dayChanged()) {
    toast("A new day's puzzle has started");
    goTo(view.fmt);
    return;
  }
  // The same puzzle open in another tab may have saved since this board was
  // loaded; appending to the stale copy would overwrite that tab's guesses.
  if (!store.isCurrent(view.fmt, view.board)) return reopenChanged();
  if (view.board.guesses.includes(player.id)) {
    motion.shake($('search'));
    return;
  }

  const { board, answer, fmt, data } = view;
  const unlockedBefore = hintsUnlocked(board.guesses.length);
  // An archive game is marked from its first save, so history tags it
  // while it is still in progress.
  if (view.mode === 'archive') board.archive = true;
  board.guesses.push(player.id);
  view.players.push(player);
  board.won = player.id === answer.id;
  board.done = board.won || board.guesses.length >= MAX_GUESSES;
  if (board.done) view.board = store.finishGame(fmt, board, puzzleNumber(new Date(), data.launch));
  else store.saveBoard(fmt, board);

  closeSuggestions();
  input.value = '';
  renderView(view.players.length - 1);
  renderTabs();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const row = $('guesses').querySelector('.card.fresh');
  const reveal = motion.revealRow(row);
  if (view.board.done) {
    if (view.board.won) motion.celebrate(row, $('result'), reveal);
    else motion.showAnswer($('result'), reveal);
    // The result sits at the top, under the tabs.
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    $('share-btn').focus({ preventScroll: true });
  } else {
    input.focus({ preventScroll: true });
    showFreshCard(calm);
    const unlocked = hintsUnlocked(view.board.guesses.length);
    // Only a hint that can be opened now is ready; the next one waits on it.
    if (unlocked > unlockedBefore && unlocked === view.board.hints + 1) {
      announce(`Hint ${unlocked} is ready`);
      motion.pulseHint($('hints').querySelector('.hint.ready button'));
    }
  }
}

// Reloads the puzzle on screen from storage, so this tab shows what the
// other tab saved and nothing is appended to the stale copy.
function reopenChanged() {
  toast('This puzzle was played in another tab');
  const { fmt, n } = view;
  goTo(fmt, n);
}

// Rows fill top-down, so on a phone the new row can fall below the fold,
// or behind the on-screen keyboard. The search box and the column header
// are sticky, so scrolling down keeps them at the top of the screen; this
// scrolls just far enough to bring the new row above the keyboard, and
// never so far that the row's top slides under the header.
function showFreshCard(calm) {
  const card = $('guesses').querySelector('.card.fresh');
  if (!card) return;
  const vv = window.visualViewport;
  const visibleTop = vv ? vv.offsetTop : 0;
  const visibleBottom = visibleTop + (vv ? vv.height : window.innerHeight);
  const box = card.getBoundingClientRect();
  // The search box sticks below the top safe-area inset (its CSS top), and
  // the column header sticks under it.
  const search = $('search');
  const insetTop = parseFloat(getComputedStyle(search).top) || 0;
  const covered = insetTop + search.offsetHeight + $('board-head').offsetHeight;
  const below = box.bottom + 8 - visibleBottom;
  const room = box.top - (visibleTop + covered + 8);
  const delta = Math.min(Math.max(below, 0), room);
  if (delta > 0) window.scrollBy({ top: delta, behavior: calm ? 'auto' : 'smooth' });
}

// ---------- dialogs ----------

function openDialog(dialog) {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
  motion.openSheet(dialog);
}

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    // A click on the backdrop lands on the dialog element itself.
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
  });
});

async function openHelp() {
  let data = loaded.get(activeFmt);
  if (!data) data = await loadData(activeFmt).catch(() => null);
  $('credit').textContent = data
    ? `Data: Wikipedia (figures sourced from ESPNcricinfo) and Cricsheet; as of ${formatDate(data.builtAt)}.`
    : 'Data: Wikipedia (figures sourced from ESPNcricinfo) and Cricsheet.';
  openDialog($('help-dialog'));
  writeLocal(HELP_SEEN_KEY, '1');
}

async function openStats() {
  const fmt = activeFmt;
  const stats = store.loadStats(fmt);
  // History needs the tab's launch day, so wait for its data as openArchive does.
  const data = loaded.get(fmt) || await loadData(fmt).catch(() => null);
  const n = data ? puzzleNumber(new Date(), data.launch) : null;
  // A skipped day breaks the streak; the stored value catches up at the next result.
  const current = n !== null && stats.lastN !== null && stats.lastN < n - 1 ? 0 : stats.current;
  const winPct = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
  // Saved counts are coerced to whole numbers before they reach the page.
  const dist = stats.dist.map(c => Math.max(0, Math.trunc(Number(c)) || 0));
  const top = Math.max(1, ...dist);
  const todayWin = playable() && view.fmt === fmt && view.mode === 'daily' && view.board.won
    ? view.board.guesses.length : null;

  $('stats-title').textContent = `${labelOf(fmt)} statistics`;
  $('stats-body').innerHTML = `
    <div class="figures">${[
      [stats.played, 'Played'], [winPct, 'Win %'], [current, 'Current streak'], [stats.max, 'Best streak'],
    ].map(([value, label]) => figureHTML(value, label)).join('')}</div>
    <p class="dist-title">Guesses needed</p>
    <ol class="dist">${dist.map((count, i) => `<li><span class="k">${i + 1}</span>
      <span class="bar${todayWin === i + 1 ? ' today' : ''}" style="width:${Math.max(8, (count / top) * 100)}%">${count}</span></li>`).join('')}</ol>
    ${stats.played ? '' : '<p class="stats-note">Finish a puzzle to start your record.</p>'}
    <p class="nohint"><b>${stats.noHintWins}</b> Wins without hints</p>
    <p class="note-small">Stats count daily games only: archive games are kept in your history.</p>
    <h3 class="dist-title">Your history</h3>
    <div id="history"></div>`;
  if (data) {
    renderHistory($('history'), store.listGames(fmt), data.launch, n, picked => {
      $('stats-dialog').close();
      pickPuzzle(fmt, picked);
    });
  } else {
    $('history').innerHTML = `<p class="stats-note">Couldn't load history. Check your connection and try again.</p>`;
  }
  openDialog($('stats-dialog'));
  motion.growBars($('stats-body'));
}

// A stat figure. The number shown counts up when the sheet opens, so a
// screen reader gets its own copy that never changes.
function figureHTML(value, label) {
  const n = Math.max(0, Math.trunc(Number(value)) || 0);
  return `<div><b><span class="count" aria-hidden="true">${n}</span><span class="visually-hidden">${n}</span></b><span>${esc(label)}</span></div>`;
}

// n null opens today's puzzle.
function pickPuzzle(fmt, n) {
  goTo(fmt, n, true).then(() => {
    window.scrollTo({ top: 0 });
    focusLabel();
  });
}

async function openArchive() {
  const fmt = activeFmt;
  const data = loaded.get(fmt) || await loadData(fmt).catch(() => null);
  const body = $('archive-body');
  $('archive-title').textContent = `${labelOf(fmt)} archive`;
  const todayN = data ? puzzleNumber(new Date(), data.launch) : 0;
  if (!data) {
    body.innerHTML = `<p>Couldn't load the ${esc(labelOf(fmt))} players. Check your connection and try again.</p>`;
  } else if (todayN < 1) {
    body.innerHTML = `<p class="stats-note">Crickle starts on ${esc(formatDate(data.launch, LONG_DATE))}.</p>`;
  } else {
    const days = archiveDays(todayN, data.launch, ARCHIVE_SPAN);
    body.innerHTML = `<p class="cal-note">${days.length
      ? `The last ${days.length === 1 ? 'day' : `${days.length} days`} and today. Tap a day to play it or look back at it.`
      : 'No past puzzles yet. Each day joins the archive once it is over.'}
      Archive games don't count toward your stats.</p>
      <div id="calendar"></div>`;
    const games = new Map(store.listGames(fmt).map(game => [game.n, game]));
    renderCalendar($('calendar'), days, todayN, games, picked => {
      $('archive-dialog').close();
      // A calendar left open across midnight: its "Today" cell is now
      // yesterday, but it still means today's daily game.
      pickPuzzle(fmt, picked === todayN ? null : picked);
    }, puzzleDate(todayN, data.launch));
  }
  openDialog($('archive-dialog'));
}

$('archive-btn').addEventListener('click', openArchive);
$('help-btn').addEventListener('click', openHelp);
$('stats-btn').addEventListener('click', openStats);

// ---------- day rollover ----------

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkDay();
});
setInterval(checkDay, 60 * 1000);

// ---------- start ----------

renderTabs();
motion.introLogo(document.querySelector('.wordmark .tittle'));
openPuzzle(activeFmt).then(() => {
  if (!readLocal(HELP_SEEN_KEY) && playable()) openHelp();
});
// Load the other tabs quietly so their ticks show.
FORMATS.forEach(({ key }) => loadData(key).then(renderTabs).catch(() => {}));

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
}
