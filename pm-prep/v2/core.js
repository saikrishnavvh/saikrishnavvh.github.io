/* PM Reps core: helpers, state, spaced repetition, Claude capabilities, router and the four main views.
   Text from data, storage or Claude is escaped or set with textContent. */
'use strict';
const P = window.PM, BANK = window.PM_BANK || [];
let STORIES = window.PM_STORIES || null;
const view = document.getElementById('view');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const pad = n => String(n).padStart(2, '0');
const day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d + n)); };
const fmtDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const mmss = s => { const a = Math.abs(Math.round(s)); return `${s < -0.5 ? '+' : ''}${Math.floor(a / 60)}:${pad(a % 60)}`; };
const lc = t => (/^[A-Z]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
const LV = Object.fromEntries(P.levels.map(l => [l.key, l]));
LV.review = { key: 'review', name: 'Review mistakes', xp: 15 };
LV.stories = { key: 'stories', name: 'Story recall', xp: 20, secs: 90 };
const stageName = (map, i) => (i < 0 || !P.maps[map] ? 'Closing and habits' : P.maps[map].stages[i].t);
const onGitHub = /github\.io$/.test(location.hostname);

/* ---------- state ---------- */
const KEY = 'pm-reps-v2', BASE = KEY + ':base';
const blank = () => ({ v: 1, xp: 0, days: [], passes: {}, plays: {}, best: {}, items: {}, seen: {}, slips: [], log: [], today: { date: '', done: {} }, unlockAll: false, notes: [], chat: [], requests: [], answers: [], earned: {}, cleared: {}, epoch: 0, lastMap: 'design', updated: 0 });
/* fill in what older saves lack: XP earned per level is rebuilt from the round log */
function norm(j) {
  const s = Object.assign(blank(), j);
  if (!j.earned) { s.earned = {}; s.log.forEach(l => { s.earned[l.k] = (s.earned[l.k] || 0) + (l.xp || 0); }); }
  if (!j.cleared) s.cleared = backfillCleared(s);
  return s;
}
/* older saves never recorded cleared questions: count what was seen and isn't waiting as a miss */
function backfillCleared(s) {
  const c = {}, open = id => { const it = s.items[id]; return !!it && !it.done && it.box === 0; };
  Object.keys(s.seen || {}).forEach(id => {
    if (P.missing.some(m => m.id === id)) { if (!Object.keys(s.items).some(k => k.startsWith('ms:' + id + ':') && open(k))) c['ms:' + id] = 1; }
    else if (!open(id)) c[id] = 1;
  });
  Object.keys((s.best && s.best.shuffleTime) || {}).forEach(k => { c['sh:' + k] = 1; });
  return c;
}
/* the questions each level deals. A pass opens the next level; a level is completed once every question in it is cleared */
function levelPool(k) {
  switch (k) {
    case 'shuffle': return ['sh:design', 'sh:strategy'].concat((P.sequences || []).map(q => 'sh:' + q.id));
    case 'flash': return P.cards.map(x => x.id);
    case 'missing': return P.missing.map(m => 'ms:' + m.id);
    case 'segment': return (P.segOpen || []).map(q => 'so:' + q.id).concat(BANK.filter(b => b.kind === 'seg').map(b => b.id));
    case 'select': return P.select.concat(BANK.filter(b => b.kind !== 'seg')).map(q => q.id);
    case 'arena': return P.arena.map(a => 'ar:' + a.id);
    case 'rapid': return P.rapid.map(r => 'rp:' + r.id);
    case 'boss': return P.boss.map(b => 'bs:' + b.id);
    case 'stories': return STORIES ? STORIES.drills.filter(d => d.story).map(d => 'st:' + d.id) : [];
    default: return [];
  }
}
function coverage(k) { const pool = levelPool(k); return { n: pool.filter(id => S.cleared[id]).length, of: pool.length }; }
/* what each question is called, and whether it waits as a miss */
function poolLabel(id) {
  const by = (arr, k) => (arr || []).find(x => x.id === k);
  if (id.startsWith('sh:')) { const q = seqOf(id.slice(3)); return q ? q.name : id; }
  if (id.startsWith('ms:')) { const m = by(P.missing, id.slice(3)); return m ? m.case : id; }
  if (id.startsWith('so:')) { const q = by(P.segOpen, id.slice(3)); return q ? q.title : id; }
  if (id.startsWith('ar:')) { const a = by(P.arena, id.slice(3)); return a ? `${a.title}. ${a.brief}` : id; }
  if (id.startsWith('rp:')) { const r = by(P.rapid, id.slice(3)); return r ? r.text : id; }
  if (id.startsWith('bs:')) { const b = by(P.boss, id.slice(3)); return b ? b.text : id; }
  if (id.startsWith('st:')) { const d = STORIES && by(STORIES.drills, id.slice(3)); return d ? d.q : id; }
  const x = by(P.cards, id) || by(BANK, id) || by(P.select, id); return x ? (x.q && !x.case ? x.q : x.case) : id;
}
const waitingMiss = id => id.startsWith('ms:') ? Object.keys(S.items).some(k => k.startsWith(id + ':') && !S.items[k].done) : !!(S.items[id] && !S.items[id].done);
const leftIn = k => levelPool(k).filter(id => !S.cleared[id]);
let showLeft = ''; /* a result screen's "See which" opens that level's list */
function isComplete(k) { const cv = coverage(k); return (S.passes[k] || 0) > 0 && cv.of > 0 && cv.n >= cv.of; }
function load() { try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === 1) return norm(j); } catch (e) { /* storage off */ } return blank(); }
/* reset, a pasted progress code and undo replace everything, and that wins over any other copy */
function replaceState(next) { S = norm(next); S.epoch = Date.now(); save(); }
let S = load();
function save() { S.updated = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage off */ } cloud.push(); paintStatus(); }

function streak() { const set = new Set(S.days); let d = day(); if (!set.has(d)) d = addDays(d, -1); let n = 0; while (set.has(d)) { n++; d = addDays(d, -1); } return n; }
function rankOf(xp) { let r = P.ranks[0]; for (const k of P.ranks) if (xp >= k.from) r = k; return r; }
const nextRank = xp => P.ranks.find(k => k.from > xp) || null;
function isOpen(k) { if (S.unlockAll || !P.unlock[k]) return true; return P.unlock[k].every(r => Array.isArray(r) ? r.some(x => (S.passes[x] || 0) > 0) : (S.passes[r] || 0) > 0); }
const needText = k => 'Opens after a pass in ' + P.unlock[k].map(r => Array.isArray(r) ? r.map(x => lc(LV[x].name)).join(' or ') : lc(LV[r].name)).join(' and ');
function todayDone() { if (S.today.date !== day()) S.today = { date: day(), done: {} }; return S.today.done; }
/* a routine block whose level is still closed points at the open level that unlocks it, or waits */
const routineLevels = () => P.routine.map(r => r.level);
function stepLevel(k) {
  if (k === 'review' || isOpen(k)) return k;
  for (const r of P.unlock[k]) {
    const opts = Array.isArray(r) ? r : [r]; if (opts.some(x => (S.passes[x] || 0) > 0)) continue;
    const sub = opts.find(x => isOpen(x) && !routineLevels().includes(x)); if (sub) return sub;
  }
  return null;
}
function markRoutine(k) {
  const done = todayDone();
  const r = P.routine.find(r => !done[r.key] && (stepLevel(r.level) === k || (r.key === 'seg' && k === 'select')));
  if (r) done[r.key] = true;
}
function nextRoutine() { const done = todayDone(), due = dueItems().length; return P.routine.find(r => !done[r.key] && stepLevel(r.level) && !(r.key === 'review' && !due)) || null; }
function award(k, o) {
  const lv = LV[k], xp = o.passed ? lv.xp : Math.round(lv.xp / 2);
  markRoutine(k); S.xp += xp; S.earned[k] = (S.earned[k] || 0) + xp; if (!S.days.includes(day())) S.days.push(day());
  S.plays[k] = (S.plays[k] || 0) + 1; if (o.passed) S.passes[k] = (S.passes[k] || 0) + 1;
  const ratio = o.of ? o.score / o.of : 0, b = S.best[k];
  if (!b || ratio > b.score / b.of) S.best[k] = { score: o.score, of: o.of, d: day() };
  S.log.unshift({ d: day(), t: Date.now(), k, score: o.score, of: o.of, xp, passed: !!o.passed }); S.log = S.log.slice(0, 150);
  save(); return xp;
}

/* spaced repetition: a miss comes back after 1 day, then 3, 7 and 14 on each correct review */
const STEPS = [1, 3, 7, 14];
function miss(id, meta) { const it = S.items[id]; S.items[id] = { box: 0, due: addDays(day(), 1), misses: (it ? it.misses : 0) + 1, label: meta.label, t: Date.now() }; if (!meta.noSlip) slip(meta.map, meta.stage, meta.k); }
function markCleared(id) { if (id.startsWith('ms:')) id = id.split(':').slice(0, 2).join(':'); if (!S.cleared[id]) S.cleared[id] = Date.now(); }
function hit(id) { markCleared(id); const it = S.items[id]; if (!it || it.done || it.due > day()) return; it.box++; if (it.box >= STEPS.length) { it.done = true; it.due = null; } else it.due = addDays(day(), STEPS[it.box]); }
function slip(map, stage, k) { S.slips.unshift({ d: day(), t: Date.now(), map: map || 'both', stage: stage ?? -1, k }); S.slips = S.slips.slice(0, 200); }
const dueItems = () => Object.entries(S.items).filter(([, it]) => !it.done && it.due && it.due <= day()).sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([id]) => id);

/* ---------- Claude, when this copy runs inside claude.ai ---------- */
const cap = { sample: null, dictation: null, desktop: null, pwa: null, coachOff: false };
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
/* key-sorted JSON, so two copies of the same state always compare equal */
const stable = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, key) => { o[key] = x[key]; return o; }, {}) : x);
const sameState = (a, b) => stable(Object.assign({}, a, { updated: 0 })) === stable(Object.assign({}, b, { updated: 0 }));
/* three-way merge: what this copy changed since the last sync, laid on top of what another copy saved */
function mergeState(base0, mine0, theirs0) {
  const clone = x => JSON.parse(JSON.stringify(x)), eq = (a, b) => stable(a) === stable(b), n = x => x || 0;
  const base = norm(base0), mine = norm(mine0), theirs = norm(theirs0);
  if (n(mine.epoch) !== n(base.epoch)) return Object.assign(clone(mine), { updated: Math.max(Date.now(), n(theirs.updated) + 1) });
  if (n(theirs.epoch) !== n(base.epoch)) return clone(theirs);
  const o = clone(theirs);
  o.xp = Math.max(0, n(theirs.xp) + n(mine.xp) - n(base.xp));
  ['plays', 'passes', 'earned'].forEach(f => { new Set([...Object.keys(mine[f]), ...Object.keys(base[f])]).forEach(k => { o[f][k] = Math.max(0, n(o[f][k]) + n(mine[f][k]) - n(base[f][k])); }); });
  Object.entries(mine.seen).forEach(([k, v]) => { o.seen[k] = Math.max(n(o.seen[k]), v); });
  Object.entries(mine.cleared).forEach(([k, v]) => { if (!o.cleared[k] || v < o.cleared[k]) o.cleared[k] = v; });
  Object.entries(mine.best).forEach(([k, v]) => {
    if (eq(v, base.best[k])) return;
    if (k === 'shuffleTime') { const t = o.best.shuffleTime = Object.assign({}, o.best.shuffleTime); Object.entries(v).forEach(([m, x]) => { if (!t[m] || x < t[m]) t[m] = x; }); return; }
    const t = o.best[k]; if (!t || v.score / v.of > t.score / t.of) o.best[k] = v;
  });
  new Set([...Object.keys(mine.items), ...Object.keys(base.items)]).forEach(k => { const m = mine.items[k]; if (eq(m, base.items[k])) return; if (m === undefined) delete o.items[k]; else o.items[k] = m; });
  o.days = [...new Set(o.days.concat(mine.days))].sort();
  const fresh = (m, b) => { if (!b.length) return m.slice(); for (let i = 0; i <= m.length; i++) { const L = Math.min(5, b.length, m.length - i); if (L === 0 || eq(m.slice(i, i + L), b.slice(0, L))) return m.slice(0, i); } return m.slice(); };
  [['log', 150], ['slips', 200], ['notes', 20]].forEach(([f, cap]) => { o[f] = fresh(mine[f], base[f]).concat(o[f]).slice(0, cap); });
  if (!eq(mine.chat, base.chat)) o.chat = mine.chat;
  [['requests', 60], ['answers', 12]].forEach(([f, cap]) => {
    const b = new Map(base[f].map(x => [x.id, x])), m = new Map(mine[f].map(x => [x.id, x]));
    const kept = o[f].filter(x => !(b.has(x.id) && !m.has(x.id))).map(x => (m.has(x.id) && !eq(m.get(x.id), b.get(x.id)) ? m.get(x.id) : x)), ids = new Set(kept.map(x => x.id));
    o[f] = mine[f].filter(x => !b.has(x.id) && !ids.has(x.id)).concat(kept).slice(0, cap);
  });
  if (mine.today.date > o.today.date) o.today = mine.today;
  else if (mine.today.date === o.today.date) o.today = { date: o.today.date, done: Object.assign({}, o.today.done, mine.today.done) };
  if (mine.unlockAll !== base.unlockAll) o.unlockAll = mine.unlockAll;
  o.lastMap = mine.lastMap; o.updated = Math.max(Date.now(), n(theirs.updated) + 1);
  return o;
}
/* a cloud document holds at most 256 KB: drop the oldest answers, chat and notes before it gets close */
function fit() {
  let size = JSON.stringify(S).length;
  while (size > 170000 && (S.answers.length > 3 || S.chat.length > 6 || S.notes.length > 5)) {
    if (S.answers.length > 3) S.answers.pop(); else if (S.chat.length > 6) S.chat.splice(0, 2); else S.notes.pop();
    size = JSON.stringify(S).length;
  }
}
const cloud = {
  ref: null, ready: false, busy: false, again: false, t: 0, state: 'local', base: null, sent: 0,
  async init() {
    let db = null, user = null;
    try { [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); } catch (e) { return; }
    if (!db || !user) return;
    this.state = 'syncing'; paintSync();
    try {
      const id = await user.id();
      this.ref = db.collection('data/users/' + id).doc('progress');
      try { const b = JSON.parse(localStorage.getItem(BASE)); this.base = b && b.v === 1 ? b : null; } catch (e) { this.base = null; }
      if (typeof this.ref.onSnapshot === 'function') this.listen();
      else this.arrive(await withTimeout(this.ref.get(), 10000));
    } catch (e) { this.state = 'failed'; paintSync(); }
  },
  listen() {
    const timer = setTimeout(() => { if (!this.ready) { this.state = 'failed'; paintSync(); } }, 10000);
    this.ref.onSnapshot(snap => { if (snap.metadata && (snap.metadata.fromCache || snap.metadata.hasPendingWrites)) return; clearTimeout(timer); this.arrive(snap); },
      () => { clearTimeout(timer); if (!this.ready) { this.state = 'failed'; paintSync(); } });
  },
  parse(snap) {
    if (!snap || !snap.exists) return null;
    try { const d = snap.data(), r = d && d.state ? JSON.parse(d.state) : null; return r && r.v === 1 ? r : null; } catch (e) { return null; }
  },
  /* a confirmed copy of the cloud document: fold it in, then send what this copy has that it lacks */
  arrive(snap) {
    if (snap.metadata && snap.metadata.fromCache) return;
    const remote = this.parse(snap), first = !this.ready;
    if (remote && remote.updated === this.sent && !first) return; /* our own save coming back */
    const ahead = this.absorb(remote);
    this.ready = true; this.state = 'cloud'; paintSync();
    if (ahead) this.push();
  },
  setBase(st) { this.base = JSON.parse(JSON.stringify(st)); try { localStorage.setItem(BASE, JSON.stringify(st)); } catch (e) { /* storage off */ } },
  adopt(st) {
    S = norm(st); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage off */ }
    paintStatus(); const h = location.hash.slice(1) || 'today'; if (h === 'today' || h === 'levels') route();
  },
  /* returns true when this copy holds rounds the cloud doesn't have yet */
  absorb(remote) {
    if (!remote) return S.log.length > 0;
    if (!this.base) {
      if ((remote.updated || 0) > (S.updated || 0) || !S.log.length) { this.adopt(remote); this.setBase(remote); return false; }
      if (sameState(S, remote)) { this.setBase(remote); return false; }
      return true;
    }
    if (sameState(remote, this.base)) return !sameState(S, this.base);
    if (sameState(S, this.base)) { this.adopt(remote); this.setBase(remote); return false; }
    this.adopt(mergeState(this.base, S, remote)); this.setBase(remote); return true;
  },
  push() { if (!this.ref || !this.ready) return; clearTimeout(this.t); this.t = setTimeout(() => this.write(), 1500); },
  async write() {
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try {
      const snap = await withTimeout(this.ref.get(), 10000); /* fold in anything another copy saved since */
      if (!(snap.metadata && snap.metadata.fromCache)) { const r = this.parse(snap); if (r && r.updated !== this.sent) this.absorb(r); }
      fit(); const st = JSON.stringify(S); this.sent = S.updated;
      await this.ref.set({ state: st, updated: S.updated });
      this.setBase(JSON.parse(st)); this.state = 'cloud';
    } catch (e) { this.state = 'failed'; }
    this.busy = false; paintSync();
    if (this.again) { this.again = false; this.write(); }
  }
};
let dictTarget = null;
async function initClaude() {
  if (!(window.claude && typeof window.claude.use === 'function')) return;
  const use = n => claude.use(n).catch(() => null);
  cloud.init();
  const [sample, dictation, desktop] = await Promise.all([use('sample'), use('dictation'), use('desktop')]);
  cap.sample = sample; cap.dictation = dictation; cap.desktop = desktop;
  if (dictation) {
    dictation.onFinal(({ text }) => { if (dictTarget && text) { const a = dictTarget.area; a.value = (a.value ? a.value.replace(/\s*$/, ' ') : '') + text.trim(); a.dispatchEvent(new Event('input')); } });
    dictation.onPartial(({ text }) => { if (dictTarget) dictTarget.hint.textContent = text ? 'Hearing: ' + text : ''; });
    dictation.onState(({ state }) => { if (!dictTarget) return; const on = state === 'listening'; dictTarget.btn.textContent = on ? 'Stop dictating' : 'Dictate'; dictTarget.btn.setAttribute('aria-pressed', String(on)); if (!on) dictTarget.hint.textContent = ''; });
  }
  if (desktop && desktop.app) { desktop.app.dock.setIcon(drawIcon()).catch(() => {}); badge(); }
  if (!location.hash.startsWith('#play-')) route(); else $$('[data-dictate]').forEach(bindDictate);
}
function badge() { const n = dueItems().length; if (cap.desktop && cap.desktop.app) cap.desktop.app.dock.setBadge(n ? String(n) : '').catch(() => {}); }
function drawIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), cs = getComputedStyle(document.documentElement);
  x.fillStyle = cs.getPropertyValue('--color-accent').trim(); x.beginPath(); x.roundRect(0, 0, 256, 256, 56); x.fill();
  x.fillStyle = cs.getPropertyValue('--color-accent-deep').trim(); x.fillRect(0, 214, 256, 42);
  x.fillStyle = cs.getPropertyValue('--color-ink').trim(); x.font = '600 112px Chillax, Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PM', 128, 118);
  return c.toDataURL('image/png');
}
function bindDictate(btn) {
  const area = document.getElementById(btn.dataset.dictate), hint = document.getElementById(btn.dataset.dictate + '-hint');
  if (!cap.dictation || !area) { btn.hidden = true; return; }
  btn.hidden = false;
  btn.onclick = () => {
    if (btn.getAttribute('aria-pressed') === 'true') { cap.dictation.stop().catch(() => {}); return; }
    dictTarget = { area, hint, btn };
    cap.dictation.start().catch(e => { if (e && e.code === 'not_granted') { cap.dictation = null; $$('[data-dictate]').forEach(b => { b.hidden = true; }); } if (hint) hint.textContent = 'Dictation did not start. Type instead.'; });
  };
}
const dictBtn = id => `<button type="button" class="btn btn--sm" data-dictate="${id}" aria-pressed="false" hidden>Dictate</button>`;

/* the coach: Claude in claude.ai, a prefilled claude.ai chat on the public site */
/* rounds with a typed answer set ctx.auto: in the Claude copy, Claude checks the answer as soon as the round ends */
const CHECK_ASK = 'Check my answer the way a sharp interviewer would, on its own merits rather than how closely it matches the strong answer. Reply in under 200 words of plain text, no headings, "- " bullets allowed, in this order: a one-line verdict (strong, close, or not yet) and whether my self-score is fair; what worked; the one thing that cost me most; one line of my answer rewritten the way a strong candidate would say it; one drill for tomorrow. If the case or the strong answer has a flaw, say so in one line.';
function coachPrompt(ctx, note) {
  const ans = (ctx.answer || '').slice(0, 2600), isCheck = ctx.auto && ans && !note;
  return [
    'You are a sharp, direct PM interview coach. I practise product design and product strategy cases on a trainer built on two framework maps.',
    'Product design: clarify objective, user segmentation, pain points, solutions, MVP & experience, success metrics. Product strategy: clarify objective, assess landscape, identify opportunities, strategic choices, execution roadmap, success metrics.',
    `Drill: ${ctx.level}.`, ctx.caseText ? `Case: ${ctx.caseText}` : '',
    ctx.model ? `The strong answer the app showed me after I submitted:\n${ctx.model.slice(0, 2400)}` : '',
    ans ? `My answer:\n${ans}` : 'I typed no answer for this round.', ctx.score ? `Result: ${ctx.score}` : '',
    ctx.check && note ? `Your earlier check of my answer:\n${ctx.check.slice(0, 1200)}` : '',
    note ? `My comment: ${note}` : '',
    'You cannot change this app. If my comment asks for a change to the app itself, say in one line that the Save as an app change button below keeps it for the app’s maker, then coach.',
    isCheck ? CHECK_ASK : 'Reply in under 180 words of plain text, no headings, "- " bullets allowed. If my comment asks something, answer it first. Then name the one thing that cost me most, rewrite one line of my answer the way a strong candidate would say it, and give me one drill for tomorrow.'
  ].filter(Boolean).join('\n\n');
}
function coachPanel(ctx) {
  const inApp = !!cap.sample && !cap.coachOff, auto = inApp && ctx.auto;
  const meta = auto ? 'Claude reads your answer against the case and replies here. Ask a follow-up below if anything is unclear.'
    : inApp ? 'Claude reads your attempt and your comment, then replies here.'
    : ctx.auto ? 'Opens a new chat on claude.ai with the case, your answer and the strong answer filled in, so Claude can check it.'
    : 'Opens a new chat on claude.ai with your attempt and comment filled in.';
  return `<section class="section sheet coach" aria-labelledby="coach-h">
    <h2 id="coach-h">${auto ? 'Claude’s check of your answer' : 'Ask Claude about this round'}</h2>
    <p class="meta">${esc(meta)}${ctx.nudge ? ' ' + esc(ctx.nudge) : ''}</p>
    ${auto ? '<div class="reply" id="check" aria-live="polite"></div>' : ''}
    <div class="field"><label for="note">${auto ? 'Ask a follow-up (optional)' : 'Your comment or question (optional)'}</label><textarea id="note" class="area" rows="3"></textarea></div>
    <div class="row"><button type="button" class="btn" id="ask">${auto ? 'Ask the follow-up' : !inApp && ctx.auto ? 'Check it in claude.ai' : 'Ask Claude'}</button><button type="button" class="btn btn--quiet" id="copyP">Copy prompt</button><button type="button" class="btn btn--quiet" id="saveReq">Save as an app change</button></div>
    <div class="reply" id="reply" aria-live="polite"></div>
  </section>`;
}
function keepAnswer(ctx) {
  if (!ctx || !ctx.auto || !(ctx.answer || '').trim()) return;
  ctx.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  S.answers.unshift({ id: ctx.id, d: day(), level: ctx.level, caseText: (ctx.caseText || '').slice(0, 600), answer: ctx.answer.slice(0, 2400), model: (ctx.model || '').slice(0, 2400), score: ctx.score || '', check: '' });
  S.answers = S.answers.slice(0, 12);
}
function keepCheck(id, text) { const a = S.answers.find(x => x.id === id); if (a) { a.check = text.slice(0, 1800); save(); } }
function claudeFail(el, e) {
  el.className = 'reply reply--err';
  if (e && e.code === 'not_granted') { cap.coachOff = true; el.textContent = 'Claude access was declined for this page. Copy prompt still works in any Claude chat.'; }
  else if (e && e.code === 'rate_limited') el.textContent = 'Claude is busy right now. Try again in a minute.';
  else el.textContent = 'Claude didn’t answer this time. Try again, or copy the prompt into a chat.';
}
async function runCheck(el, ctx, onDone) {
  el.className = 'reply'; el.innerHTML = '<p class="meta"><span class="spin keep-motion" aria-hidden="true"></span> Claude is reading your answer</p>';
  try {
    const out = await cap.sample(coachPrompt(ctx, ''), { modelTier: 'default', cache: false, onText: ({ text: t }) => paintReply(el, t) });
    paintReply(el, out.text); ctx.check = out.text; keepCheck(ctx.id, out.text); if (onDone) onDone(out.text);
  } catch (e) {
    claudeFail(el, e);
    if (!cap.coachOff) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--sm'; b.textContent = 'Check again'; b.onclick = () => runCheck(el, ctx, onDone); const p = document.createElement('p'); p.appendChild(b); el.appendChild(p); }
  }
}
function paintReply(el, text) {
  el.textContent = ''; let ul = null;
  for (const line of String(text).split('\n')) {
    const t = line.trim(); if (!t) { ul = null; continue; }
    const m = t.match(/^[-*•]\s+(.*)/);
    if (m) { if (!ul) { ul = document.createElement('ul'); el.appendChild(ul); } const li = document.createElement('li'); li.textContent = m[1].replace(/\*\*/g, ''); ul.appendChild(li); }
    else { ul = null; const p = document.createElement('p'); p.textContent = t.replace(/\*\*/g, '').replace(/^#+\s*/, ''); el.appendChild(p); }
  }
}
function bindCoach(ctx) {
  const ask = $('#ask'), reply = $('#reply'), noteEl = $('#note'), chk = $('#check'); if (!ask) return;
  if (chk) runCheck(chk, ctx);
  $('#copyP').onclick = async () => {
    const text = coachPrompt(ctx, noteEl.value.trim());
    try { await navigator.clipboard.writeText(text); reply.className = 'reply'; reply.textContent = 'Prompt copied. Paste it into any Claude chat.'; }
    catch (e) { reply.className = 'reply'; reply.innerHTML = '<label class="label" for="pp">Copy this prompt</label><textarea id="pp" class="area" rows="6" readonly></textarea>'; const pp = $('#pp'); pp.value = text; pp.select(); }
  };
  $('#saveReq').onclick = () => {
    const note = noteEl.value.trim();
    if (!note) { reply.className = 'reply reply--err'; reply.textContent = 'Write the change in the comment box first.'; noteEl.focus(); return; }
    addRequest(note, ctx.level + (ctx.caseText ? ', ' + ctx.caseText.slice(0, 140) : ''));
    reply.className = 'reply'; reply.innerHTML = 'Saved as a change request. It’s listed on the <a href="#claude">Claude tab</a>.';
  };
  ask.onclick = async () => {
    const note = noteEl.value.trim(), text = coachPrompt(ctx, note);
    if (chk && !note && !cap.coachOff) { reply.className = 'reply reply--err'; reply.textContent = 'Write your follow-up in the box first.'; noteEl.focus(); return; }
    if (!cap.sample || cap.coachOff) {
      if (!navigator.onLine) { reply.className = 'reply reply--err'; reply.textContent = 'You’re offline. Copy the prompt and ask when you’re back online.'; return; }
      window.open('https://claude.ai/new?q=' + encodeURIComponent(text), '_blank', 'noopener');
      S.notes.unshift({ d: day(), level: ctx.level, note, reply: 'Sent to claude.ai' }); S.notes = S.notes.slice(0, 20); save();
      reply.className = 'reply'; reply.textContent = 'Opened claude.ai in a new tab with your round filled in.'; return;
    }
    ask.setAttribute('aria-busy', 'true'); ask.disabled = true; ask.innerHTML = '<span class="spin keep-motion" aria-hidden="true"></span>Claude is reading';
    reply.className = 'reply'; reply.textContent = '';
    try {
      const out = await cap.sample(text, { modelTier: 'default', cache: false, onText: ({ text: t }) => paintReply(reply, t) });
      paintReply(reply, out.text);
      S.notes.unshift({ d: day(), level: ctx.level, note, reply: out.text.slice(0, 1500) }); S.notes = S.notes.slice(0, 20); save();
    } catch (e) { claudeFail(reply, e); }
    ask.removeAttribute('aria-busy'); ask.disabled = false; ask.textContent = chk ? 'Ask another follow-up' : 'Ask Claude again';
  };
}

/* ---------- shell ---------- */
function paintStatus() {
  const n = streak();
  $('#st-streak').textContent = n ? `${n}-day streak` : 'No streak yet';
  $('#st-xp').textContent = `${S.xp} XP`;
  badge();
}
function paintSync() { const el = $('#sync'); if (el) el.textContent = syncText(); }
const syncText = () => ({ local: 'Progress is saved in this browser.', syncing: 'Connecting to your Claude account…', cloud: 'Progress is saved to your Claude account and follows you across devices.', failed: 'Couldn’t reach your Claude account. Progress stays in this browser for now.' }[cloud.state]);

let live = [];
function clean() { live.forEach(f => { try { f(); } catch (e) { /* already stopped */ } }); live = []; if (dictTarget && cap.dictation) cap.dictation.stop().catch(() => {}); dictTarget = null; }
const routes = {};
function route() {
  clean();
  const h = location.hash.slice(1) || 'today';
  const fn = routes[h] || routes.today;
  $$('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === h || (h.startsWith('play-') && a.dataset.tab === 'levels')));
  $$('.tabs a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
  fn();
  $$('[data-dictate]').forEach(bindDictate);
  window.scrollTo(0, 0); view.focus({ preventScroll: true });
}
addEventListener('hashchange', route);

/* ---------- today ---------- */
routes.today = () => {
  const done = todayDone(), due = dueItems().length, nxt = nextRoutine(), r = rankOf(S.xp), nr = nextRank(S.xp);
  const prog = nr ? (S.xp - r.from) / (nr.from - r.from) : 1;
  const steps = P.routine.map(st => {
    const clear = st.key === 'review' && !due && !done[st.key], k = stepLevel(st.level), lv = LV[k || st.level];
    const state = done[st.key] ? 'done' : clear ? 'clear' : !k ? 'shut' : nxt && nxt.key === st.key ? 'next' : 'later';
    const sub = st.key === 'review' ? (due ? `${plural(due, 'mistake')} due back today` : 'Nothing due today')
      : !k ? needText(st.level) : k !== st.level ? `For now, level ${lv.n}: ${lc(lv.name)}. A pass opens ${lc(LV[st.level].name)}.` : `Level ${lv.n}, ${lc(lv.name)}`;
    const act = state === 'done' ? '<span class="tick">Done ✓</span>' : state === 'clear' ? '<span class="tick">Clear</span>' : state === 'shut' ? '<span class="tick">Locked</span>'
      : `<a class="btn ${state === 'next' ? 'btn--go' : 'btn--sm'}" href="#play-${k}">${state === 'next' ? 'Start' : 'Open'}</a>`;
    return `<li class="step ${state === 'done' ? 'step--done' : state === 'next' ? 'step--next' : ''}"><span class="step__min">${st.min}<small>min</small></span><div><div class="step__name">${esc(st.name)}</div><div class="step__sub">${esc(sub)}</div></div>${act}</li>`;
  }).join('');
  const fresh = !S.log.length;
  view.innerHTML = `<div class="wrap">
    <div class="head"><h1>${fresh ? 'Your first 20 minutes' : nxt ? 'Today’s 20 minutes' : 'Today’s reps are done'}</h1>
    <p class="lead">${fresh ? 'Five short blocks. Attempt each one before you open the maps.' : nxt ? 'Five short blocks. Attempt first, check the map after.' : 'Come back tomorrow to keep the streak, or replay a level that felt shaky.'}</p></div>
    <div class="today">
      <section aria-label="Today’s routine"><ol class="route">${steps}</ol>
        <p class="meta section">${cap.sample ? 'Claude is connected. Ask anything on the <a href="#claude">Claude tab</a>, or comment after any round.' : 'Ask anything on the <a href="#claude">Claude tab</a>; your question opens in claude.ai.'}</p></section>
      <section class="sheet rank" aria-labelledby="rank-h">
        <h2 id="rank-h" class="rank__name">${esc(r.name)}</h2>
        <p>${esc(r.aim)}.</p>
        <div><div class="meter" role="img" aria-label="${nr ? `${S.xp - r.from} of ${nr.from - r.from} XP to ${nr.name}` : 'Top rank reached'}"><i style="--p:${Math.min(1, prog).toFixed(3)}"></i></div>
        <p class="meta">${nr ? `${nr.from - S.xp} XP to ${esc(nr.name)}` : 'Top rank. Keep the streak.'}</p></div>
        <dl class="facts"><div><dt>Streak</dt><dd class="num">${plural(streak(), 'day')}</dd></div><div><dt>Due back</dt><dd class="num">${due}</dd></div><div><dt>Total XP</dt><dd class="num">${S.xp}</dd></div></dl>
        ${fresh ? '<p class="meta">No rounds yet. The first block takes two minutes.</p>' : ''}
      </section>
    </div></div>`;
};

/* ---------- levels ---------- */
routes.levels = () => {
  const row = (lv, n, extra) => {
    const open = isOpen(lv.key), passes = S.passes[lv.key] || 0, plays = S.plays[lv.key] || 0, b = S.best[lv.key], earned = S.earned[lv.key] || 0, passed = passes > 0, done = isComplete(lv.key), cv = coverage(lv.key);
    const status = !open ? esc(needText(lv.key)) : passed ? `Passed ${plural(passes, 'time')} in ${plural(plays, 'round')}` : plays ? `Played ${plural(plays, 'time')}, not passed yet` : 'Open, not played yet';
    const cover = open && cv.of ? `<div class="lvl__cover"><div class="meter meter--thin" role="img" aria-label="${cv.n} of ${cv.of} questions cleared"><i style="--p:${(cv.n / cv.of).toFixed(3)}"></i></div><span class="meta">${cv.n} of ${cv.of} questions cleared${done ? '' : cv.n ? `, ${cv.of - cv.n} to go` : ''}</span></div>` : '';
    const left = open ? leftIn(lv.key) : [], missed = left.filter(waitingMiss), fresh = left.filter(id => !waitingMiss(id));
    const leftList = (h, ids) => ids.length ? `<h3 class="left__h">${h} (${ids.length})</h3><ol class="left__list">${ids.map(id => `<li>${esc(poolLabel(id))}</li>`).join('')}</ol>` : '';
    const leftBox = left.length ? `<details class="left" data-k="${esc(lv.key)}" ${showLeft === lv.key ? 'open' : ''}><summary>Show the ${left.length} still to clear</summary><p class="meta">Rounds in this level deal these first.</p>${leftList('Missed, waiting in review', missed)}${leftList('Not answered yet', fresh)}</details>` : '';
    return `<li class="lvl ${open ? '' : 'lvl--locked'} ${done ? 'lvl--done' : ''}"><span class="lvl__n">${n}</span>
      <div class="lvl__main"><div class="lvl__name">${esc(lv.name)}${done ? ' <span class="done-tag">Completed</span>' : passed ? ' <span class="done-tag done-tag--pass">Passed</span>' : ''}</div><div class="lvl__does">${esc(lv.does)}</div><div class="meta">${status}</div>${cover}${leftBox}</div>
      <div class="lvl__cells"><div class="lvl__cell"><b>${esc(lv.time)}</b></div><div class="lvl__cell"><b class="num">${earned} XP</b>earned, +${lv.xp} a round</div><div class="lvl__cell"><b>${esc(extra || lv.pri)}</b>${b ? `best ${b.score} of ${b.of}` : ''}</div></div>
      <div class="lvl__go">${open ? `<a class="btn btn--sm" href="#play-${lv.key}">${plays ? 'Play again' : 'Play'}</a>` : '<span class="meta">Locked</span>'}</div></li>`;
  };
  const locked = P.levels.some(l => !isOpen(l.key)), nDone = P.levels.filter(l => isComplete(l.key)).length, nPass = P.levels.filter(l => (S.passes[l.key] || 0) > 0).length;
  view.innerHTML = `<div class="wrap">
    <div class="head head--row"><div><h1>Eight levels, easy to hard</h1><p class="lead">${nPass ? `${nPass} of ${P.levels.length} levels passed, ${nDone} completed, ${S.xp} XP in total.` : 'Pass a round to open the next level.'} A pass opens the next level. Clear every question in a level to complete it, so new questions reopen it.</p></div>
    ${locked ? '<button type="button" class="btn btn--sm" id="openAll">Interview this week? Open all</button>' : ''}</div>
    <div class="lvls__head" aria-hidden="true"><span></span><span>Level</span><span>Time</span><span>XP earned</span><span>Priority for you</span><span></span></div>
    <ol class="lvls">${P.levels.map(l => row(l, l.n)).join('')}
    ${STORIES ? row({ key: 'stories', name: 'Story recall', does: 'A behavioural question, your STAR answer aloud, then the story notes from your bank.', time: '90 seconds a question', xp: 20 }, 'S', 'Private') : ''}</ol>
    <p class="meta section">Pass rules: ${P.levels.map(l => `${l.name}, ${l.pass.charAt(0).toLowerCase() + l.pass.slice(1)}`).join('. ')}.</p></div>`;
  const b = $('#openAll'); if (b) b.onclick = () => { S.unlockAll = true; save(); route(); };
  if (showLeft) { const d = $(`details.left[data-k="${showLeft}"]`); showLeft = ''; if (d) setTimeout(() => d.closest('.lvl').scrollIntoView({ block: 'start' }), 60); }
};

/* ---------- maps (practice first) ---------- */
let mapsShown = false;
const mapList = k => `<ol class="map">${P.maps[k].stages.map(s => `<li><div><b>${esc(s.t)}</b><span>${esc(s.q)}</span></div></li>`).join('')}</ol>`;
/* printable worksheets for practice on paper. Inside claude.ai the frame blocks downloads, so the links go to the public copy */
const SHEETS_BASE = onGitHub || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'sheets/' : 'https://saikrishnavvh.github.io/pm-prep/v2/sheets/';
function sheetsSection() {
  const link = (file, label) => `<a class="btn btn--sm" href="${SHEETS_BASE}${file}"${onGitHub ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
  const kinds = [['One page', 'All six stages and the close on one A4 sheet. Best for quick timed drills.', '-one-page'],
    ['Three pages', 'Two stages a page, with room to write in full. Print double-sided.', '']];
  return `<section class="section" aria-labelledby="ws-h"><h2 id="ws-h">Print a worksheet</h2>
    <p class="lead">Practise a case on paper: fill one box per stage, and use the shaded cues only when you’re stuck. PDF, A4.</p>
    <div class="grid2">${kinds.map(([name, note, suffix]) => `<div class="well stack"><h3 class="h3">${name}</h3><p class="meta">${note}</p>
      <div class="row">${link(`pm-reps-product-design-case${suffix}.pdf`, 'Product design')}${link(`pm-reps-product-strategy-case${suffix}.pdf`, 'Product strategy')}</div></div>`).join('')}</div></section>`;
}
routes.maps = () => {
  const tried = S.log.some(l => l.d === day());
  if (!tried && !mapsShown) {
    view.innerHTML = `<div class="wrap"><div class="empty sheet"><h1>Attempt first, then check the map</h1>
      <p class="lead">Recall is what sticks. Play one round, even a bad one, and the maps open here for the rest of the day.</p>
      <div class="row"><a class="btn btn--go" href="#play-shuffle">Play framework shuffle</a><button type="button" class="btn btn--quiet" id="peek">Show the maps anyway</button></div></div>${sheetsSection()}</div>`;
    $('#peek').onclick = () => { mapsShown = true; route(); };
    return;
  }
  const u = P.cards.filter(c => c.map === 'both').slice(0, 2);
  view.innerHTML = `<div class="wrap"><div class="head"><h1>Two maps, one spine</h1><p class="lead">Defaults to reach for, not scripts to recite.</p></div>
    <div class="maps">${['design', 'strategy'].map(k => `<section class="sheet" aria-labelledby="m-${k}"><h2 id="m-${k}">${esc(P.maps[k].name)}</h2><p class="arc">${esc(P.maps[k].arc.join(', then '))}</p>${mapList(k)}</section>`).join('')}</div>
    <div class="grid2 section">${u.map(c => `<section class="well" aria-labelledby="u-${c.id}"><h2 id="u-${c.id}" class="h3">${esc(c.q)}</h2><ul class="cues">${c.a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}</div>${sheetsSection()}</div>`;
};

/* ---------- progress ---------- */
let undoState = null;
routes.progress = () => {
  const r = rankOf(S.xp), mastered = Object.values(S.items).filter(i => i.done).length;
  const since = addDays(day(), -30), counts = {};
  S.slips.filter(s => s.d >= since).forEach(s => { const key = s.map + ':' + s.stage; counts[key] = (counts[key] || 0) + 1; });
  const slips = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6), top = slips.length ? slips[0][1] : 1;
  const best = P.levels.filter(l => S.best[l.key]);
  const sb = S.best.shuffleTime || {};
  let run = S.xp; const rounds = S.log.map(l => { const r = { l, total: run }; run -= l.xp || 0; return r; });
  const roundsTable = rs => `<table><thead><tr><th>Day</th><th>Level</th><th class="num">Score</th><th class="num">XP earned</th><th class="num">Total XP</th></tr></thead><tbody>${rs.map(({ l, total }) => `<tr><td>${fmtDay(l.d)}</td><td>${esc(LV[l.k] ? LV[l.k].name : l.k)}${l.passed ? ' ✓' : ''}</td><td class="num">${l.score} of ${l.of}</td><td class="num">+${l.xp}</td><td class="num">${total}</td></tr>`).join('')}</tbody></table>`;
  const seqName = k => k === 'design' ? 'design map' : k === 'strategy' ? 'strategy map' : ((P.sequences || []).find(q => q.id === k) || { name: k }).name;
  view.innerHTML = `<div class="wrap">
    <div class="head"><h1>Progress</h1><p class="meta" id="sync">${esc(syncText())}</p></div>
    <dl class="facts sheet"><div><dt>Total XP</dt><dd class="num">${S.xp}</dd></div><div><dt>Streak</dt><dd class="num">${plural(streak(), 'day')}</dd></div><div><dt>Days practised</dt><dd class="num">${S.days.length}</dd></div></dl>
    <div class="grid2 section">
      <section aria-labelledby="lad-h"><h2 id="lad-h">PM mastery ranks</h2><ol class="ladder">${P.ranks.map((k, i) => { const to = P.ranks[i + 1] ? P.ranks[i + 1].from - 1 : null; return `<li${k === r ? ' aria-current="step"' : ''}><div><b>${esc(k.name)}</b><br><span>${esc(k.aim)}</span></div><span class="num">${k.from}${to ? ' to ' + to : '+'} XP</span></li>`; }).join('')}</ol></section>
      <section aria-labelledby="slip-h"><h2 id="slip-h">Where you slip</h2>
        ${slips.length ? `<p class="meta">Stages missed in the last 30 days, across every level.</p><ul class="bars">${slips.map(([key, n]) => { const [m, st] = key.split(':'); return `<li><span>${esc(stageName(m, Number(st)))}<br><span class="meta">${esc(m === 'both' ? 'Any case' : P.maps[m].name)}</span></span><i style="--p:${(n / top).toFixed(3)}" aria-hidden="true"></i><b>${n}</b></li>`; }).join('')}</ul>
          <p class="meta">${plural(mastered, 'item')} cleared from review after 14 days.</p>`
          : '<div class="empty"><p>No slips recorded yet. Misses from every level land here, so you can see which stage keeps escaping.</p><a class="btn btn--sm" href="#play-missing">Play find the missing step</a></div>'}
      </section></div>
    <div class="grid2 section">
      <section aria-labelledby="best-h"><h2 id="best-h">Personal bests</h2>
        ${best.length || Object.keys(sb).length ? `<table><thead><tr><th>Level</th><th class="num">Best</th></tr></thead><tbody>
          ${Object.entries(sb).map(([k, t]) => `<tr><td>Shuffle, ${esc(seqName(k))}</td><td class="num">${t.toFixed(1)} s</td></tr>`).join('')}
          ${best.map(l => `<tr><td>${esc(l.name)}</td><td class="num">${S.best[l.key].score} of ${S.best[l.key].of}</td></tr>`).join('')}</tbody></table>`
          : '<p>Bests appear after your first round.</p>'}</section>
      <section aria-labelledby="rec-h"><h2 id="rec-h">Recent rounds</h2>
        ${S.log.length ? `<p class="meta">XP each round earned, and your total right after it. A tick marks a pass.</p>${roundsTable(rounds.slice(0, 10))}
          ${rounds.length > 10 ? `<details class="section"><summary>All ${rounds.length} rounds</summary>${roundsTable(rounds.slice(10))}</details>` : ''}`
          : '<div class="empty"><p>Nothing played yet.</p><a class="btn btn--sm" href="#play-shuffle">Start with a shuffle</a></div>'}</section></div>
    <section class="section" aria-labelledby="notes-h"><h2 id="notes-h">Your notes to Claude</h2>
      ${S.notes.length ? `<ul class="log">${S.notes.slice(0, 6).map(n => `<li><span class="meta">${fmtDay(n.d)}</span><div><b>${esc(n.note || 'No comment')}</b><p class="meta">${esc(n.reply.slice(0, 280))}${n.reply.length > 280 ? '…' : ''}</p></div><span class="meta">${esc(n.level)}</span></li>`).join('')}</ul>`
        : '<p>Comments you send to Claude after a round, and its replies, collect here.</p>'}</section>
    <div class="grid2 section">
      <section class="well stack" aria-labelledby="app-h"><h2 id="app-h" class="h3">Install and settings</h2>
        <div class="row" id="install"></div>
        <label class="check"><input type="checkbox" id="unlockAll" ${S.unlockAll ? 'checked' : ''}> <span>Open every level now, whatever you’ve passed</span></label></section>
      <section class="well stack" aria-labelledby="move-h"><h2 id="move-h" class="h3">Move or reset progress</h2>
        <p class="meta">Copy a code here, paste it on another device or copy of PM Reps.</p>
        <div class="row"><button type="button" class="btn btn--sm" id="copyCode">Copy progress code</button></div>
        <div class="field"><label for="code">Paste a progress code</label><textarea id="code" class="area" rows="2"></textarea></div>
        <div class="row"><button type="button" class="btn btn--sm" id="loadCode">Load it</button><button type="button" class="btn btn--quiet" id="reset">Reset progress</button></div>
        <p class="help" id="moveHelp" aria-live="polite"></p></section></div></div>`;
  paintInstall();
  $('#unlockAll').onchange = e => { S.unlockAll = e.target.checked; save(); };
  const help = $('#moveHelp');
  const undoable = (msg, prev) => { undoState = prev; help.className = 'help'; help.innerHTML = esc(msg) + ' <button type="button" class="btn btn--quiet" id="undo">Undo</button>'; $('#undo').onclick = () => { replaceState(undoState); route(); }; setTimeout(() => { if (undoState === prev) undoState = null; }, 10000); };
  $('#copyCode').onclick = async () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); try { await navigator.clipboard.writeText(code); help.className = 'help'; help.textContent = 'Code copied.'; } catch (e) { $('#code').value = code; $('#code').select(); help.textContent = 'Copy the selected code.'; } };
  $('#loadCode').onclick = () => { try { const j = JSON.parse(decodeURIComponent(escape(atob($('#code').value.trim())))); if (!j || j.v !== 1) throw new Error('shape'); const prev = S; replaceState(j); route(); routes.progress(); undoable('Progress loaded.', prev); } catch (e) { const c = $('#code'); c.setAttribute('aria-invalid', 'true'); help.className = 'help help--err'; help.textContent = 'That code didn’t read as PM Reps progress. Copy it again from the other device.'; c.focus(); } };
  $('#reset').onclick = () => { const prev = S; replaceState(blank()); routes.progress(); undoable('Progress reset.', prev); };
};
function paintInstall() {
  const box = $('#install'); if (!box) return;
  const standalone = matchMedia('(display-mode: standalone)').matches;
  const d = cap.desktop;
  if (d && d.install) {
    d.install.state().then(st => {
      if (st === 'available') { box.innerHTML = '<button type="button" class="btn btn--sm" id="inst">Install as a desktop app</button><span class="meta">From the Claude desktop app, with its own window and Dock icon.</span>'; $('#inst').onclick = () => d.install.request().then(paintInstall, () => {}); }
      else if (st === 'installed') { box.innerHTML = d.install.open ? '<button type="button" class="btn btn--sm" id="inst">Open the desktop app</button>' : '<span class="meta">Installed as a desktop app on this computer.</span>'; const b = $('#inst'); if (b) b.onclick = () => d.install.open().catch(() => {}); }
      else box.innerHTML = '<span class="meta">Open this page in the Claude desktop app to install it as an app.</span>';
    }).catch(() => {});
    return;
  }
  if (standalone) { box.innerHTML = '<span class="meta">Running as an installed app.</span>'; return; }
  if (cap.pwa) { box.innerHTML = '<button type="button" class="btn btn--sm" id="inst">Install PM Reps</button>'; $('#inst').onclick = async () => { cap.pwa.prompt(); await cap.pwa.userChoice.catch(() => null); cap.pwa = null; paintInstall(); }; return; }
  box.innerHTML = '<span class="meta">To install: in Chrome or Edge use the install icon in the address bar; in Safari choose File, then Add to Dock; on a phone, Share, then Add to Home Screen.</span>';
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); cap.pwa = e; paintInstall(); });

/* ---------- Claude tab: coaching chat any time, and change requests for the app ---------- */
const STARTERS = [
  'Give me a product design case, then critique my structure as I answer.',
  'Quiz me on the product strategy map, one question at a time.',
  'Based on where I slip, what should I practise this week?',
  'When do I use HEART and when AARRR? One example each.',
  'Check my latest answers and tell me the one pattern I should fix.'
];
function chatContext() {
  const r = rankOf(S.xp), since = addDays(day(), -30), counts = {};
  S.slips.filter(x => x.d >= since).forEach(x => { const k = stageName(x.map, x.stage); counts[k] = (counts[k] || 0) + 1; });
  const weak = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} (${n})`).join(', ');
  const recent = S.answers.slice(0, 4).map((a, i) => `${i + 1}. ${fmtDay(a.d)}, ${a.level}. Case: ${a.caseText.slice(0, 240)}\nMy answer: ${a.answer.slice(0, 700)}${a.score ? '\nResult: ' + a.score : ''}`).join('\n\n');
  return [
    'You are a sharp, friendly PM interview coach inside PM Reps, a practice app for product design and product strategy interviews.',
    `Product design map: ${P.maps.design.stages.map(x => x.t).join(', ')}. Product strategy map: ${P.maps.strategy.stages.map(x => x.t).join(', ')}.`,
    `My progress: rank ${r.name}, ${S.xp} XP, ${plural(streak(), 'day')} streak.${weak ? ' Stages I miss most lately: ' + weak + '.' : ''}`,
    recent ? 'My latest typed answers in PM Reps, newest first. When I ask you to check my answers, check these:\n' + recent
      : 'I have no typed answers saved yet. If I ask you to check my answers, say they appear here once I finish a Segmentation sprint open answer, a Decision arena, a Rapid answer or a Boss battle.',
    STORIES ? 'My behavioural story notes. Use only what is written here and never invent details: ' + JSON.stringify(STORIES.stories) : '',
    'Reply in plain text under 200 words, no headings, "- " bullets allowed. When you quiz me or run a case, ask one question at a time and wait for my answer.',
    'You cannot change this app. If I ask for a change to PM Reps itself, say so in one line and point me to the Suggest a change box on this page.'
  ].filter(Boolean).join('\n');
}
function addRequest(text, where) {
  S.requests.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d: day(), text: text.slice(0, 1200), where: where || '', done: false });
  S.requests = S.requests.slice(0, 60); save();
}
const reqItem = r => `<li><div><p>${esc(r.text)}</p><p class="meta">${fmtDay(r.d)}${r.where ? ', from ' + esc(r.where) : ''}</p></div>
  <div class="row"><button type="button" class="btn btn--quiet" data-done="${r.id}">${r.done ? 'Reopen' : 'Mark done'}</button><button type="button" class="btn btn--quiet" data-del="${r.id}">Remove</button></div></li>`;
function reqList() {
  if (!S.requests.length) return '<p class="empty">No requests yet. Note anything you’d change: a confusing question, a missing drill, a hint that would help.</p>';
  const open = S.requests.filter(r => !r.done), done = S.requests.filter(r => r.done);
  return `${open.length ? `<ol class="reqs">${open.map(reqItem).join('')}</ol><div class="row section"><button type="button" class="btn btn--sm" id="copyR">Copy open requests</button></div>` : '<p class="meta">Nothing open right now.</p>'}
    ${done.length ? `<details class="section"><summary>Done (${done.length})</summary><ol class="reqs reqs--done">${done.map(reqItem).join('')}</ol></details>` : ''}`;
}
function ansList() {
  if (!S.answers.length) return '<p class="empty">Nothing yet. Answers you type in Segmentation sprint (open answer), Decision arena, Rapid answer and Boss battle land here, each with Claude’s check.</p>';
  const inApp = !!cap.sample && !cap.coachOff;
  return `<ol class="reqs">${S.answers.map(a => `<li><div class="stack"><div><p><b>${esc(a.level)}</b></p><p class="meta">${fmtDay(a.d)}${a.caseText ? ', ' + esc(a.caseText.slice(0, 110)) + (a.caseText.length > 110 ? '…' : '') : ''}</p></div>
    <details data-open="${a.id}"><summary>${a.check ? 'Your answer and Claude’s check' : 'Your answer'}</summary><div class="stack"><p class="meta">You wrote</p><p class="pre">${esc(a.answer)}</p><p class="meta" data-l="${a.id}"${a.check ? '' : ' hidden'}>Claude’s check</p><div class="reply" data-r="${a.id}"></div></div></details></div>
    <div class="row"><button type="button" class="btn btn--quiet" data-chk="${a.id}">${!inApp ? 'Check in claude.ai' : a.check ? 'Check again' : 'Check with Claude'}</button></div></li>`).join('')}</ol>`;
}
function paintAns() { const box = $('#ans'); if (!box) return; box.innerHTML = ansList(); S.answers.forEach(a => { const el = $(`[data-r="${a.id}"]`); if (el && a.check) paintReply(el, a.check); }); }
function msgEl(m) {
  const li = document.createElement('li'); li.className = 'msg ' + (m.role === 'user' ? 'msg--me' : 'msg--ai');
  const who = document.createElement('p'); who.className = 'meta'; who.textContent = m.role === 'user' ? 'You' : 'Claude'; li.appendChild(who);
  const body = document.createElement('div'); body.className = 'reply'; li.appendChild(body);
  if (m.role === 'user') { const p = document.createElement('p'); p.textContent = m.text; body.appendChild(p); } else paintReply(body, m.text);
  return li;
}
routes.claude = () => {
  const inApp = !!cap.sample && !cap.coachOff, fresh = !S.chat.length;
  view.innerHTML = `<div class="wrap">
    <div class="head"><h1>Ask Claude</h1><p class="lead">${inApp ? 'Coaching on anything in your prep. Claude answers here and can see your progress.' : 'Coaching on anything in your prep. Your question opens a new claude.ai chat with your progress filled in.'}</p></div>
    <div class="today">
      <section class="stack" aria-label="Chat with Claude">
        ${inApp ? '<ol class="chat" id="chat" tabindex="0" aria-label="Conversation" aria-live="polite"></ol>' : ''}
        ${fresh || !inApp ? `<div class="stack" id="starters"><p class="meta">Try one of these, or write your own.</p><div class="row">${STARTERS.map((x, i) => `<button type="button" class="btn btn--sm btn--wrap" data-s="${i}">${esc(x)}</button>`).join('')}</div></div>` : ''}
        <form id="cf" class="stack" novalidate>
          <div class="field"><div class="row split"><label for="q">Your question</label>${dictBtn('q')}</div><textarea id="q" class="area" rows="3"></textarea><p class="help" id="q-hint" aria-live="polite"></p></div>
          <div class="row"><button type="submit" class="btn btn--go" id="send">${inApp ? 'Send' : 'Ask in claude.ai'}</button><button type="button" class="btn btn--quiet" id="copyQ">Copy prompt</button>${inApp && !fresh ? '<button type="button" class="btn btn--quiet" id="newChat">Start a new chat</button>' : ''}</div>
        </form>
      </section>
      <section class="sheet stack" aria-labelledby="req-h"><h2 id="req-h">Suggest a change to PM Reps</h2>
        <p class="meta">${cloud.ref ? 'Saved to your Claude account. In Claude Code, say “apply my PM Reps requests” and they get built.' : 'Saved in this browser. Copy them into Claude Code to get them built.'}</p>
        <form id="rf" class="stack" novalidate><div class="field"><label for="rq">What should change?</label><textarea id="rq" class="area" rows="3"></textarea><p class="help" id="rq-help" aria-live="polite"></p></div>
          <div class="row"><button type="submit" class="btn">Save request</button></div></form>
        <div id="reqs">${reqList()}</div>
      </section>
    </div>
    <section class="section stack" aria-labelledby="ans-h"><h2 id="ans-h">Your answers, checked by Claude</h2>
      <p class="meta">${inApp ? 'Every typed answer is checked when its round ends. Claude in the chat above can see your latest four, so you can ask about them there too.' : 'Your typed answers from this browser. Check in claude.ai opens a chat with the case, your answer and the strong answer filled in.'}</p>
      <div id="ans"></div></section></div>`;
  paintAns();
  $('#ans').onclick = e => {
    const b = e.target.closest('[data-chk]'); if (!b) return;
    const a = S.answers.find(x => x.id === b.dataset.chk); if (!a) return;
    const ctx = Object.assign({ auto: true }, a);
    if (!cap.sample || cap.coachOff) { window.open('https://claude.ai/new?q=' + encodeURIComponent(coachPrompt(ctx, '')), '_blank', 'noopener'); return; }
    const d = $(`[data-open="${a.id}"]`), el = $(`[data-r="${a.id}"]`); d.open = true; b.disabled = true; $(`[data-l="${a.id}"]`).hidden = false;
    runCheck(el, ctx, () => { d.querySelector('summary').textContent = 'Your answer and Claude’s check'; }).then(() => { b.disabled = false; b.textContent = 'Check again'; });
  };
  const q = $('#q'), hint = $('#q-hint'), chat = $('#chat');
  if (chat) { S.chat.forEach(m => chat.appendChild(msgEl(m))); chat.scrollTop = chat.scrollHeight; }
  $$('[data-s]').forEach(b => b.onclick = () => { q.value = STARTERS[Number(b.dataset.s)]; q.focus(); });
  q.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('#cf').requestSubmit(); } };
  $('#copyQ').onclick = async () => {
    const text = chatContext() + '\n\nMy question: ' + (q.value.trim() || '(write your question here)');
    try { await navigator.clipboard.writeText(text); hint.className = 'help'; hint.textContent = 'Prompt copied. Paste it into any Claude chat.'; }
    catch (e) { hint.className = 'help help--err'; hint.textContent = 'Copy didn’t work in this browser. Select the text in the box and copy it.'; }
  };
  const nc = $('#newChat'); if (nc) nc.onclick = () => { S.chat = []; save(); route(); };
  $('#cf').onsubmit = async e => {
    e.preventDefault(); const text = q.value.trim();
    if (!text) { hint.className = 'help help--err'; hint.textContent = 'Write a question first, or pick one above.'; q.focus(); return; }
    if (!inApp) {
      if (!navigator.onLine) { hint.className = 'help help--err'; hint.textContent = 'You’re offline. Copy the prompt and ask when you’re back online.'; return; }
      window.open('https://claude.ai/new?q=' + encodeURIComponent(chatContext() + '\n\nMy question: ' + text), '_blank', 'noopener');
      hint.className = 'help'; hint.textContent = 'Opened claude.ai in a new tab with your question.'; return;
    }
    const send = $('#send'), st = $('#starters'); if (st) st.remove();
    S.chat.push({ role: 'user', text }); chat.appendChild(msgEl({ role: 'user', text })); q.value = ''; hint.textContent = '';
    const li = msgEl({ role: 'assistant', text: '' }), body = li.querySelector('.reply'); chat.appendChild(li);
    body.innerHTML = '<p class="meta"><span class="spin keep-motion" aria-hidden="true"></span> Claude is writing</p>'; chat.scrollTop = chat.scrollHeight;
    send.disabled = true; send.setAttribute('aria-busy', 'true');
    const win = S.chat.slice(-16); while (win.length && win[0].role !== 'user') win.shift();
    const msgs = win.map((m, i) => ({ role: m.role, content: i === 0 ? chatContext() + '\n\n' + m.text : m.text }));
    try {
      const out = await cap.sample(msgs, { modelTier: 'default', cache: false, onText: ({ text: t }) => { paintReply(body, t); chat.scrollTop = chat.scrollHeight; } });
      paintReply(body, out.text); S.chat.push({ role: 'assistant', text: out.text }); S.chat = S.chat.slice(-30); save();
    } catch (err) {
      S.chat.pop(); q.value = text; li.classList.add('msg--err');
      body.textContent = err && err.code === 'rate_limited' ? 'Claude is busy right now. Your question is back in the box; send it again in a minute.'
        : err && err.code === 'not_granted' ? 'Claude access was declined for this page. Copy the prompt into a chat instead.'
        : 'Claude didn’t answer this time. Your question is back in the box; try again.';
      if (err && err.code === 'not_granted') cap.coachOff = true;
    }
    send.disabled = false; send.removeAttribute('aria-busy'); q.focus();
  };
  const help = $('#rq-help'), reqs = $('#reqs');
  $('#rf').onsubmit = e => {
    e.preventDefault(); const rq = $('#rq'), text = rq.value.trim();
    if (!text) { rq.setAttribute('aria-invalid', 'true'); help.className = 'help help--err'; help.textContent = 'Write the change first.'; rq.focus(); return; }
    rq.removeAttribute('aria-invalid'); addRequest(text, 'Claude tab'); rq.value = ''; reqs.innerHTML = reqList(); help.className = 'help'; help.textContent = 'Saved.';
  };
  reqs.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'copyR') {
      const open = S.requests.filter(r => !r.done).slice().reverse();
      const text = 'PM Reps change requests:\n' + open.map((r, i) => `${i + 1}. ${r.text}${r.where ? ` (from ${r.where}, ${fmtDay(r.d)})` : ''}`).join('\n');
      try { await navigator.clipboard.writeText(text); help.className = 'help'; help.textContent = 'Copied. Paste them into Claude Code.'; }
      catch (err) { help.className = 'help help--err'; help.textContent = 'Copy didn’t work in this browser.'; }
      return;
    }
    const id = b.dataset.done || b.dataset.del, r = S.requests.find(x => x.id === id); if (!r) return;
    if (b.dataset.done) { r.done = !r.done; save(); reqs.innerHTML = reqList(); return; }
    const at = S.requests.indexOf(r); S.requests.splice(at, 1); save(); reqs.innerHTML = reqList();
    help.className = 'help'; help.innerHTML = 'Removed. <button type="button" class="btn btn--quiet" id="undoReq">Undo</button>';
    $('#undoReq').onclick = () => { S.requests.splice(at, 0, r); save(); reqs.innerHTML = reqList(); help.textContent = 'Restored.'; };
  };
};

/* ---------- start ---------- */
function boot() {
  paintStatus(); route();
  if ('serviceWorker' in navigator && (onGitHub || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!onGitHub && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !STORIES) { const s = document.createElement('script'); s.src = 'stories.js'; s.onload = () => { STORIES = window.PM_STORIES || null; if (location.hash === '#levels') route(); }; s.onerror = () => s.remove(); document.body.appendChild(s); }
  initClaude();
}
