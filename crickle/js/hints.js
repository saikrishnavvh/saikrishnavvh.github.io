// Pure hint logic for Crickle: no DOM, no storage.

// The rounding step per format for the runs and wickets hint.
const STEPS = {
  test: { runs: 1000, wk: 100 },
  odi: { runs: 1000, wk: 100 },
  t20i: { runs: 500, wk: 50 },
  ipl: { runs: 500, wk: 50 },
};

// Hint 1 opens after the 2nd wrong guess, hint 2 after the 3rd, hint 3 after the 4th.
export function hintsUnlocked(wrongGuesses) {
  return Math.max(0, Math.min(3, wrongGuesses - 1));
}

// d is the debut year in this format, so the hint names the format.
function roleHint({ r, d }, label) {
  const article = r === 'All-rounder' ? 'An' : 'A';
  return `${article} ${r} who made his ${label} debut in the ${Math.floor(d / 10) * 10}s`;
}

// Runs or wickets, whichever ranks the answer higher among the players.
function figureHint(answer, players, fmt, label) {
  const rank = key => 1 + players.filter(p => p[key] > answer[key]).length;
  const steps = STEPS[fmt];
  // Wickets are the hint only past one wicket step, or when runs are under
  // their step too: "Took under 50 IPL wickets" is a weak hint for a player
  // with 888 runs. No wickets is never worth a hint.
  const wicketsWorthIt = answer.wk >= steps.wk || answer.runs < steps.runs;
  const key = answer.wk > 0 && wicketsWorthIt && rank('wk') < rank('runs') ? 'wk' : 'runs';
  const step = steps[key];
  const floor = Math.floor(answer[key] / step) * step;
  const figure = floor > 0
    ? `${floor.toLocaleString('en-US')}+`
    : `under ${step.toLocaleString('en-US')}`;
  const [verb, unit] = key === 'runs' ? ['Scored', 'runs'] : ['Took', 'wickets'];
  return `${verb} ${figure} ${label} ${unit}`;
}

// Hyphens split too: "Inzamam-ul-Haq" gives "I. U. H.".
function initials(name) {
  return name.split(/[\s-]+/).filter(Boolean).map(word => `${word[0].toUpperCase()}.`).join(' ');
}

// label is the tab's name (Test, ODI, T20I, IPL); players is that tab's list.
export function hintTexts(answer, players, fmt, label) {
  return [roleHint(answer, label), figureHint(answer, players, fmt, label), initials(answer.n)];
}
