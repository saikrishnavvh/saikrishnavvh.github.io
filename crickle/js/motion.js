// Motion for Crickle, on GSAP core (js/vendor/gsap.min.js, a classic
// script that sets window.gsap). Every helper first checks that GSAP is
// there and that the reader has not asked for reduced motion; if not, it
// does nothing and the page stays in the final state app.js rendered.
//
// Rules kept here:
// - Only transforms and opacity move. Opacity is used, not autoAlpha, on
//   anything that holds screen-reader text or may have focus, because
//   autoAlpha's visibility: hidden would hide it from both for a moment.
// - Count-ups write only to aria-hidden spans; the screen-reader copy of a
//   value is never touched.
// - Every board animation is tracked, and settle() jumps it to its end, so
//   a re-render never leaves a block hidden or turned. clearProps removes
//   the inline styles once a tween ends. There-and-back moves use there()
//   rather than yoyo, and put clearProps on their last step: a yoyo ends at
//   its start state, and keyframe tweens ignore a top-level clearProps, so
//   either way the inline transform would be left behind.

const gsap = window.gsap;
let allowed = false;
const running = new Set();

if (gsap) {
  // Runs now if motion is allowed, and again whenever the setting changes.
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    allowed = true;
    return () => {
      allowed = false;
      settle();
    };
  });
}

function on() {
  return Boolean(gsap) && allowed;
}

// A timeline that settle() can finish early.
function tracked(vars = {}) {
  const tl = gsap.timeline({
    ...vars,
    onComplete() {
      running.delete(tl);
      vars.onComplete?.();
    },
  });
  running.add(tl);
  return tl;
}

// Jumps every running board animation to its end state and drops it.
// app.js calls this before it replaces the board's HTML.
export function settle() {
  for (const tl of [...running]) {
    tl.progress(1);
    tl.kill();
  }
  running.clear();
}

// The blocks of a row in the order they are read on screen: on a phone
// Debut sits at the end of the first line (--ip), on a wide screen it is
// last (--i).
const wide = () => matchMedia('(min-width: 900px)').matches;
function ordered(row) {
  const key = wide() ? '--i' : '--ip';
  const place = tile => parseFloat(tile.style.getPropertyValue(key)) || 0;
  return [...row.querySelectorAll('.tile')].sort((a, b) => place(a) - place(b));
}

// Reads a shown number ("12,345", "45.67", "2005") and returns a formatter
// that writes any value between 0 and it the same way, or null for "–".
function counter(text) {
  const m = /^(\d+(?:,\d{3})*)(?:\.(\d+))?$/.exec(text.trim());
  if (!m) return null;
  const decimals = m[2] ? m[2].length : 0;
  const fmt = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: text.includes(','),
  });
  const value = Number(text.replace(/,/g, ''));
  return value > 0 ? { value, final: text, format: v => fmt.format(v) } : null;
}

// Counts el's text up from 0 to the number it shows now, on timeline tl at
// position at. el must be aria-hidden. The text is first written on the
// tween's first frame, so if GSAP's ticker never runs (a background tab)
// the final value stays on screen.
function countUp(tl, el, at, duration, ease = 'power1.out') {
  const c = counter(el.textContent);
  if (!c) return;
  const proxy = { v: 0 };
  tl.to(proxy, {
    v: c.value,
    duration,
    ease,
    onUpdate: () => { el.textContent = c.format(proxy.v); },
    onComplete: () => { el.textContent = c.final; },
  }, at);
}

// Keyframes out to `out` and back to `back`, each step `step` seconds long,
// with the inline transform cleared at the end.
function there(step, out, back) {
  return [
    { ...out, duration: step, ease: 'sine.out' },
    { ...back, duration: step, ease: 'sine.in', clearProps: 'transform' },
  ];
}

const FLIP = 0.3;   // one block turning over
const STEP = 0.035; // between blocks; a row of ten lands in about 0.62s

// A new guess row: blocks turn over left to right, numbers count up as
// they turn, then each arrow nudges the way it points. Debut only turns
// over: a year counting up from 0 reads as noise. The timeline gets a
// 'landed' label where the last block lands, for the result to time
// itself against. Returns the timeline, or null.
export function revealRow(row) {
  if (!on() || !row) return null;
  const tl = tracked();
  const tiles = ordered(row);
  tl.addLabel('landed', (tiles.length - 1) * STEP + FLIP);
  tiles.forEach((tile, i) => {
    const at = i * STEP;
    tl.fromTo(tile,
      { rotationX: -90, transformPerspective: 400, transformOrigin: '50% 50%' },
      { rotationX: 0, duration: FLIP, ease: 'back.out(1.3)', clearProps: 'transform' },
      at);
    const counts = tile.classList.contains('num') && !tile.classList.contains('c-debut');
    const value = counts && tile.querySelector('.value[aria-hidden="true"]');
    if (value) countUp(tl, value, at, FLIP);
    const gap = tile.querySelector('.gap[aria-hidden="true"]');
    if (gap) {
      const dir = gap.textContent.trim().startsWith('↑') ? -1 : 1;
      tl.to(gap, { keyframes: there(0.08, { y: 3 * dir }, { y: 0 }) }, at + FLIP);
    }
  });
  return tl;
}

// A win. The answer card rises in with a little overshoot while the row
// turns over, landing with its last block, so a phone scrolled to the top
// never waits on an empty card. Then a small hop runs across the row.
export function celebrate(row, card, after) {
  if (!on() || !after) return;
  // The rise overshoots; the fade must not (opacity can't pass 1).
  after.fromTo(card, { y: 18 }, { y: 0, duration: 0.45, ease: 'back.out(1.6)', clearProps: 'transform' }, 'landed-=0.45');
  after.fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out', clearProps: 'opacity' }, '<');
  after.to(ordered(row), { keyframes: there(0.14, { y: -7 }, { y: 0 }), stagger: 0.035 }, 'landed');
}

// A loss. The answer card rises and fades in with no bounce, landing with
// the row's last block.
export function showAnswer(card, after) {
  if (!on() || !after) return;
  after.fromTo(card,
    { opacity: 0, y: 14 },
    { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'opacity,transform' },
    'landed-=0.35');
}

// A guess that can't be taken: a quick side-to-side shake.
export function shake(el) {
  if (!on() || !el) return;
  gsap.killTweensOf(el);
  const steps = [-8, 7, -5, 3, 0].map(x => ({ x, duration: 0.064, ease: 'sine.inOut' }));
  steps[steps.length - 1].clearProps = 'transform';
  gsap.to(el, { keyframes: steps });
}

// A hint just opened: its text fades and slides up into the slot.
export function revealHint(li) {
  const text = li?.querySelector('.t');
  if (!on() || !text) return;
  tracked().fromTo(text,
    { opacity: 0, y: 8 },
    { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', clearProps: 'opacity,transform' });
}

// A hint button that has just become ready: one soft pulse.
export function pulseHint(btn) {
  if (!on() || !btn) return;
  tracked().to(btn, { keyframes: there(0.2, { scale: 1.05 }, { scale: 1 }) });
}

// The board's contents changed (tab, archive day, back to today): the new
// contents fade and slide in. The sticky search box stays still.
export function swapBoard(play) {
  if (!on() || !play) return;
  const parts = [...play.children].filter(el => !el.hidden && !el.classList.contains('search'));
  if (!parts.length) return;
  tracked().fromTo(parts,
    { opacity: 0, y: 6 },
    { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'opacity,transform' });
}

// A dialog opening: a small scale and fade.
export function openSheet(dialog) {
  if (!on() || !dialog) return;
  gsap.fromTo(dialog,
    { opacity: 0, scale: 0.96 },
    { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out', overwrite: true, clearProps: 'opacity,transform' });
}

// The stats sheet: guess-distribution bars grow from the left and the
// figures count up.
export function growBars(body) {
  if (!on() || !body) return;
  const tl = gsap.timeline();
  const bars = body.querySelectorAll('.dist .bar');
  if (bars.length) {
    tl.fromTo(bars,
      { scaleX: 0, transformOrigin: 'left center' },
      { scaleX: 1, duration: 0.4, ease: 'power3.out', stagger: 0.04, clearProps: 'transform' },
      0.08);
  }
  body.querySelectorAll('.figures .count[aria-hidden="true"]')
    .forEach(el => countUp(tl, el, 0.08, 0.5, 'power2.out'));
}

// The cricket ball over the i in the wordmark hops once on page load.
// It is drawn by .tittle::after, which reads --ball-y and --ball-r.
let introDone = false;
export function introLogo(tittle) {
  if (introDone || !on() || !tittle) return;
  introDone = true;
  const tl = gsap.timeline({
    delay: 0.25,
    onComplete: () => {
      tittle.style.removeProperty('--ball-y');
      tittle.style.removeProperty('--ball-r');
    },
  });
  tl.to(tittle, { '--ball-y': '-0.35em', duration: 0.22, ease: 'power2.out' })
    .to(tittle, { '--ball-y': '0em', duration: 0.5, ease: 'bounce.out' })
    .fromTo(tittle, { '--ball-r': '0deg' }, { '--ball-r': '360deg', duration: 0.72, ease: 'power1.inOut' }, 0);
}
