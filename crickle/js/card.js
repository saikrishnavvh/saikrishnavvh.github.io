// The share image for Crickle: a 1080x1080 PNG drawn on a canvas in the
// browser, so it works offline. Like Wordle's grid it is spoiler-free: one
// row of nine coloured blocks per guess, with no names and no values. Only
// cardModel() and cardFileName() are pure; drawCard() needs a DOM canvas.

import { MAX_GUESSES } from './game.js';

// The share-text order: country, role, bats, bowl, then the numbers.
export const CARD_KEYS = ['country', 'role', 'bats', 'bowl', 'runs', 'wk', 'ba', 'bo', 'd'];

// What the card shows. results are evaluateGuess() results, first guess
// first. Each row is nine { status, dir }; dir is 'up' or 'down' on a
// number block that isn't a hit, else null, as in shareText.
export function cardModel({ label, n, results, won, archive = false, hints = 0 }) {
  const rows = results.map(result => CARD_KEYS.map(key => {
    const value = result[key];
    if (typeof value === 'string') return { status: value, dir: null };
    const { status, dir } = value;
    return { status, dir: status !== 'hit' && dir ? dir : null };
  }));
  return {
    title: `${label} #${n}`,
    score: `${won ? results.length : 'X'}/${MAX_GUESSES}`,
    archive: Boolean(archive),
    hints: Number.isInteger(hints) && hints > 0 ? hints : 0,
    rows,
  };
}

export function cardFileName(label, n) {
  return `crickle-${String(label).toLowerCase()}-${n}.png`;
}

// ---------- drawing ----------

export const CARD_SIZE = 1080;
const FOOTER = 'saikrishnavvh.github.io/crickle';

// The light theme from style.css, always, so the card reads well in any
// chat. Keep in step with :root there.
const C = {
  ground: '#eef2ec',
  surface: '#ffffff',
  ink: '#13291f',
  inkSoft: '#4d6157',
  line: '#cdd8d0',
  ball: '#a8231c',
  hit: '#1d6b3b',
  hitInk: '#ffffff',
  near: '#e9b83f',
  nearStripe: '#d29e1f',
  nearInk: '#1f1705',
  miss: '#dfe5e0',
  missInk: '#4f5f57',
};

const FALLBACK_CONDENSED = '"Avenir Next Condensed", "DIN Condensed", "Bahnschrift SemiCondensed", Bahnschrift, "Roboto Condensed", "Arial Narrow", sans-serif';
const FALLBACK_TEXT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';

// The page's own font stacks, read from its CSS custom properties.
function fonts() {
  const css = getComputedStyle(document.documentElement);
  return {
    condensed: css.getPropertyValue('--condensed').trim() || FALLBACK_CONDENSED,
    text: css.getPropertyValue('--text').trim() || FALLBACK_TEXT,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Finds the dot of an "i" in this font by drawing one off screen: the first
// run of inked rows from the top, above a blank gap and the stem. Returns
// its centre and size relative to the pen position on the baseline, or null
// if the font draws no separate dot.
function findDot(font, size) {
  const w = Math.ceil(size);
  const h = Math.ceil(size * 1.6);
  const base = Math.round(size * 1.2);
  const pen = Math.round(size * 0.3);
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  ctx.font = font;
  ctx.fillStyle = '#000';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('i', pen, base);
  const { data } = ctx.getImageData(0, 0, w, h);
  const inked = y => {
    let lo = -1;
    let hi = -1;
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 96) {
        if (lo < 0) lo = x;
        hi = x;
      }
    }
    return lo < 0 ? null : [lo, hi];
  };
  let top = -1;
  let bottom = -1;
  let left = Infinity;
  let right = -Infinity;
  for (let y = 0; y < h; y++) {
    const span = inked(y);
    if (top < 0) {
      if (span) top = y;
      else continue;
    }
    if (!span) { bottom = y - 1; break; }
    left = Math.min(left, span[0]);
    right = Math.max(right, span[1]);
  }
  if (top < 0 || bottom < 0) return null;
  // A dot is followed by a gap and then the stem.
  let stem = -1;
  for (let y = bottom + 1; y < h; y++) if (inked(y)) { stem = y; break; }
  if (stem < 0 || stem >= base) return null;
  return {
    cx: (left + right + 1) / 2 - pen,
    cy: (top + bottom + 1) / 2 - base,
    size: Math.max(right - left + 1, bottom - top + 1),
  };
}

// A cricket ball: cherry red with a pale seam, as .tittle::after draws it.
function drawBall(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = C.ball;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillRect(cx - r * 0.08, cy - r, r * 0.16, r * 2);
  ctx.restore();
}

// "Crickle", centred on cx, with the red ball over the i's dot.
function drawWordmark(ctx, f, cx, baseline, size) {
  const font = `700 ${size}px ${f.condensed}`;
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.ink;
  const word = 'Crickle';
  const width = ctx.measureText(word).width;
  const x = cx - width / 2;
  ctx.fillText(word, x, baseline);
  const penI = x + ctx.measureText('Cr').width;
  const iWidth = ctx.measureText('i').width;
  const dot = findDot(font, size);
  // No separate dot found: put the ball where a dot usually sits.
  const ball = dot
    ? { x: penI + dot.cx, y: baseline + dot.cy, r: Math.max(size * 0.12, dot.size * 0.72) }
    : { x: penI + iWidth / 2, y: baseline - size * 0.68, r: size * 0.12 };
  drawBall(ctx, ball.x, ball.y, ball.r);
}

// A small light bulb for the hints used, so no emoji font is needed.
function drawBulb(ctx, x, midY, h) {
  const r = h * 0.3;
  const cx = x + r;
  const cy = midY - h * 0.16;
  ctx.save();
  ctx.lineWidth = Math.max(2, h * 0.07);
  ctx.strokeStyle = C.ink;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
  ctx.lineTo(cx + r * 0.42, cy + r * 1.25);
  ctx.lineTo(cx - r * 0.42, cy + r * 1.25);
  ctx.closePath();
  ctx.fillStyle = C.near;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.ink;
  roundRect(ctx, cx - r * 0.46, cy + r * 1.42, r * 0.92, r * 0.28, r * 0.1);
  ctx.fill();
  roundRect(ctx, cx - r * 0.34, cy + r * 1.8, r * 0.68, r * 0.24, r * 0.1);
  ctx.fill();
  ctx.restore();
  return r * 2;
}

// "ODI #2 · 2/6 · Archive · (bulb)1", centred on cx.
function drawHeader(ctx, f, model, cx, midY, size) {
  const bold = `700 ${size}px ${f.condensed}`;
  const soft = `600 ${size}px ${f.condensed}`;
  const parts = [
    { text: model.title, font: bold, color: C.ink },
    { text: '  ·  ', font: soft, color: C.inkSoft },
    { text: model.score, font: bold, color: C.ink },
  ];
  if (model.archive) {
    parts.push({ text: '  ·  ', font: soft, color: C.inkSoft }, { text: 'Archive', font: soft, color: C.inkSoft });
  }
  if (model.hints) {
    parts.push({ text: '  ·  ', font: soft, color: C.inkSoft }, { bulb: true },
      { text: ` ${model.hints}`, font: bold, color: C.ink });
  }
  const bulbW = size * 0.6;
  const widths = parts.map(p => {
    if (p.bulb) return bulbW;
    ctx.font = p.font;
    return ctx.measureText(p.text).width;
  });
  let x = cx - widths.reduce((a, b) => a + b, 0) / 2;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  parts.forEach((p, i) => {
    if (p.bulb) drawBulb(ctx, x, midY, size);
    else {
      ctx.font = p.font;
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, x, midY);
    }
    x += widths[i];
  });
}

// Diagonal stripes as on .tile.near: repeating-linear-gradient(135deg,
// near 0 5px, stripe 5px 8px), scaled up for the bigger block.
function drawStripes(ctx, x, y, s) {
  const period = s * 0.16;
  const band = period * 0.375;
  ctx.save();
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = C.nearStripe;
  for (let k = period - band; k < s * 1.5; k += period) ctx.fillRect(k, -s, band, s * 2);
  ctx.restore();
}

// A white disc with a green tick, as on .tile.hit .mark.
function drawTick(ctx, cx, cy, s) {
  const r = s * 0.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = C.hitInk;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.38);
  ctx.lineTo(cx + r * 0.5, cy - r * 0.36);
  ctx.lineWidth = r * 0.28;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.hit;
  ctx.stroke();
}

// An arrow pointing up or down, centred on the block, with a halo in the
// block's colour so it stands off the stripes.
function drawArrow(ctx, cx, cy, s, dir, ink, halo) {
  const h = s * 0.5;
  const shaft = s * 0.1;
  const headW = s * 0.36;
  const headH = s * 0.22;
  const sign = dir === 'up' ? -1 : 1;
  const tip = cy + sign * h / 2;
  const tail = cy - sign * h / 2;
  const neck = tip - sign * headH;
  ctx.beginPath();
  ctx.moveTo(cx, tip);
  ctx.lineTo(cx + headW / 2, neck);
  ctx.lineTo(cx + shaft / 2, neck);
  ctx.lineTo(cx + shaft / 2, tail);
  ctx.lineTo(cx - shaft / 2, tail);
  ctx.lineTo(cx - shaft / 2, neck);
  ctx.lineTo(cx - headW / 2, neck);
  ctx.closePath();
  ctx.lineJoin = 'round';
  if (halo) {
    ctx.lineWidth = s * 0.08;
    ctx.strokeStyle = halo;
    ctx.stroke();
  }
  ctx.fillStyle = ink;
  ctx.fill();
}

function drawBlock(ctx, x, y, s, { status, dir }) {
  const radius = s * 0.12;
  roundRect(ctx, x, y, s, s, radius);
  ctx.fillStyle = status === 'hit' ? C.hit : status === 'near' ? C.near : C.miss;
  ctx.fill();
  if (status === 'near') {
    roundRect(ctx, x, y, s, s, radius);
    drawStripes(ctx, x, y, s);
  }
  const cx = x + s / 2;
  const cy = y + s / 2;
  if (status === 'hit') drawTick(ctx, cx, cy, s);
  else if (dir) {
    drawArrow(ctx, cx, cy, s, dir, status === 'near' ? C.nearInk : C.missInk, status === 'near' ? C.near : null);
  }
}

// Draws the card on canvas (made CARD_SIZE square). Resolves when drawn.
// url is accepted for the caller's convenience; the footer always names
// the public site, so a card made on a local copy still points there.
export async function drawCard(canvas, { label, n, results, won, archive, hints, url }) {
  if (document.fonts?.ready) await document.fonts.ready;
  const model = cardModel({ label, n, results, won, archive, hints });
  const S = CARD_SIZE;
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const f = fonts();

  ctx.fillStyle = C.ground;
  ctx.fillRect(0, 0, S, S);
  const inset = 44;
  roundRect(ctx, inset, inset, S - inset * 2, S - inset * 2, 40);
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.line;
  ctx.stroke();

  const footerY = S - inset - 62;
  ctx.font = `500 34px ${f.text}`;
  ctx.fillStyle = C.inkSoft;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(FOOTER, S / 2, footerY);

  // The wordmark, the header line and the grid, centred together between
  // the top of the panel and the footer.
  const mark = 124;
  const markH = mark * 0.86; // from the top of the ball to the baseline
  const markGap = 58;
  const headerH = 56;
  const headerGap = 40;
  const block = 84;
  const gap = 12;
  const rows = model.rows.length;
  const gridW = CARD_KEYS.length * block + (CARD_KEYS.length - 1) * gap;
  const gridH = rows * block + Math.max(0, rows - 1) * gap;
  const stackH = markH + markGap + headerH + headerGap + gridH;
  const top = inset + 46;
  const bottom = footerY - 50;
  const start = top + Math.max(0, (bottom - top - stackH) / 2);

  drawWordmark(ctx, f, S / 2, start + markH, mark);
  const headerY = start + markH + markGap;
  drawHeader(ctx, f, model, S / 2, headerY + headerH / 2, 50);

  const gridX = (S - gridW) / 2;
  const gridY = headerY + headerH + headerGap;
  model.rows.forEach((row, r) => {
    row.forEach((cell, c) => drawBlock(ctx, gridX + c * (block + gap), gridY + r * (block + gap), block, cell));
  });
}

// The card as a PNG Blob.
export async function cardBlob(opts) {
  const canvas = document.createElement('canvas');
  await drawCard(canvas, opts);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('toBlob failed'))), 'image/png');
  });
}
