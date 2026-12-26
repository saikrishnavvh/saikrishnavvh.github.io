import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hintsUnlocked, hintTexts } from '../js/hints.js';

const player = (id, runs, wk, extra = {}) => ({
  id, n: `Player ${id}`, r: 'Batter', d: 2000, runs, wk, ...extra,
});
const pool = [
  player('a', 15000, 40),
  player('b', 9000, 500),
  player('c', 5000, 300),
  player('d', 2000, 100),
];
// The answer joins the pool, as it does in the real data.
const hints = (answer, fmt = 'test', label = 'Test', others = pool) =>
  hintTexts(answer, [...others, answer], fmt, label);
const second = (...args) => hints(...args)[1];

test('hintsUnlocked opens one hint per wrong guess from the second', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(hintsUnlocked), [0, 0, 1, 2, 3, 3, 3]);
});

test('hint 1 gives the role and the decade of his debut in this format', () => {
  assert.equal(hints(player('x', 1, 1, { r: 'Bowler', d: 1998 }))[0],
    'A Bowler who made his Test debut in the 1990s');
  assert.equal(hints(player('x', 1, 1, { r: 'All-rounder', d: 1995 }))[0],
    'An All-rounder who made his Test debut in the 1990s');
  assert.equal(hints(player('x', 1, 1, { r: 'Batter', d: 2008 }), 'ipl', 'IPL')[0],
    'A Batter who made his IPL debut in the 2000s');
});

test('hint 2 takes the better-ranked side', () => {
  assert.equal(second(player('x', 1261, 800)), 'Took 800+ Test wickets');
  assert.equal(second(player('x', 10500, 10), 'odi', 'ODI'), 'Scored 10,000+ ODI runs');
});

test('hint 2 non-bowler', () => {
  assert.equal(second(player('x', 3200, 0)), 'Scored 3,000+ Test runs');
  // Even where 0 wickets would outrank the runs figure.
  const batters = [player('a', 8000, 0), player('b', 7000, 0), player('c', 6000, 0)];
  assert.equal(second(player('x', 3200, 0), 'test', 'Test', batters), 'Scored 3,000+ Test runs');
});

test('hint 2 tie prefers runs', () => {
  // Second for runs and second for wickets.
  assert.equal(second(player('x', 12000, 450)), 'Scored 12,000+ Test runs');
});

test('hint 2 under first step', () => {
  assert.equal(second(player('x', 600, 2)), 'Scored under 1,000 Test runs');
  assert.equal(second(player('x', 10, 60)), 'Took under 100 Test wickets');
});

test('hint 2 takes wickets only past the first wicket step', () => {
  // Washington Sundar in the IPL: 888 runs, 40 wickets. Many players have
  // more runs than him, few have more wickets, but 40 is under one step.
  const ipl = [
    player('a', 5000, 10), player('b', 4000, 5), player('c', 3000, 0),
    player('d', 2000, 2), player('e', 1500, 1), player('f', 300, 60),
  ];
  assert.equal(second(player('ws', 888, 40), 'ipl', 'IPL', ipl), 'Scored 500+ IPL runs');
  // Past the step, the better-ranked wickets side still wins.
  assert.equal(second(player('ws', 888, 55), 'ipl', 'IPL', ipl), 'Took 50+ IPL wickets');
  // With runs under their step too, wickets under theirs is still the pick.
  assert.equal(second(player('x', 300, 40), 'ipl', 'IPL', ipl), 'Took under 50 IPL wickets');
});

test('hint 2 uses smaller steps for T20I and IPL', () => {
  const t20 = [player('a', 4000, 180), player('b', 3000, 150), player('c', 2000, 90)];
  assert.equal(second(player('x', 1250, 0), 't20i', 'T20I', t20), 'Scored 1,000+ T20I runs');
  assert.equal(second(player('x', 100, 120), 't20i', 'T20I', t20), 'Took 100+ T20I wickets');
  assert.equal(second(player('x', 1750, 0), 'ipl', 'IPL', t20), 'Scored 1,500+ IPL runs');
  assert.equal(second(player('x', 100, 74), 'ipl', 'IPL', []), 'Scored under 500 IPL runs');
});

test('hint 3 gives initials', () => {
  assert.equal(hints(player('x', 1, 1, { n: 'Sachin Tendulkar' }))[2], 'S. T.');
  assert.equal(hints(player('x', 1, 1, { n: 'AB de Villiers' }))[2], 'A. D. V.');
});

test('hint 3 splits on hyphens as well as spaces', () => {
  assert.equal(hints(player('x', 1, 1, { n: 'Inzamam-ul-Haq' }))[2], 'I. U. H.');
  assert.equal(hints(player('x', 1, 1, { n: 'Mohammad Abbas-Khan' }))[2], 'M. A. K.');
});

test('smoke: every real answer gets three sentences', () => {
  for (const fmt of ['test', 'odi', 't20i', 'ipl']) {
    const data = JSON.parse(readFileSync(new URL(`../data/${fmt}.json`, import.meta.url), 'utf8'));
    const byId = new Map(data.players.map(p => [p.id, p]));
    for (const id of data.answers) {
      const [one, two, three] = hintTexts(byId.get(id), data.players, fmt, fmt.toUpperCase());
      assert.match(one, /^An? [A-Z][\w-]+ who made his \S+ debut in the (18|19|20)\d0s$/);
      assert.match(two, /^(Scored|Took) (under [\d,]+|[\d,]+\+) \S+ (runs|wickets)$/);
      assert.match(three, /^\p{Lu}\.( \p{Lu}\.)*$/u);
    }
  }
});
