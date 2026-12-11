/* PM Reps levels. Each level renders into #stage, keeps its own small state, and ends in finish(). */
'use strict';

let roundT = 0; /* when the current round began: questions cleared after it count toward this round */
function frame(lv, sub, secs, label) {
  roundT = Date.now();
  view.innerHTML = `<div class="wrap"><div class="play__top"><div><h1>${esc(lv.name)}</h1><p class="meta" id="sub">${sub}</p></div>
    ${secs ? `<div class="clock" id="clock" role="timer" aria-label="${esc(label || 'Time left')}"><span class="clock__t">${mmss(secs)}</span><div class="clock__bar"><i></i></div></div>` : ''}</div>
    <div id="stage"></div></div>`;
  return $('#stage');
}
function clock(secs, opts = {}) {
  const el = $('#clock'); if (!el) return { stop() {}, elapsed: () => 0 };
  el.classList.remove('clock--over');
  const t0 = performance.now(), t = el.querySelector('.clock__t'), bar = el.querySelector('.clock__bar > i'); let ended = false, id = 0;
  const stop = () => clearInterval(id);
  const tick = () => {
    const left = secs - (performance.now() - t0) / 1000;
    t.textContent = mmss(left); bar.style.setProperty('--left', Math.max(0, left / secs).toFixed(3));
    if (left < 0) { el.classList.add('clock--over'); if (opts.hard && !ended) { ended = true; stop(); opts.onEnd && opts.onEnd(); } }
  };
  id = setInterval(tick, 250); tick(); live.push(stop);
  return { stop, elapsed: () => (performance.now() - t0) / 1000 };
}
const sub = t => { const s = $('#sub'); if (s) s.textContent = t; };
const locked = k => { if (isOpen(k)) return false; view.innerHTML = `<div class="wrap"><div class="empty sheet"><h1>${esc(LV[k].name)} is still closed</h1><p class="lead">${esc(needText(k))}.</p><div class="row"><a class="btn btn--go" href="#levels">See the levels</a><button type="button" class="btn btn--quiet" id="force">Open it anyway</button></div></div></div>`; $('#force').onclick = () => { S.unlockAll = true; save(); route(); }; return true; };
const findItem = id => BANK.find(b => b.id === id) || P.select.find(s => s.id === id);
const itemStage = q => q.kind === 'seg' ? ['design', 1] : q.kind === 'metric' ? ['design', 5] : q.kind === 'lever' ? ['strategy', 2] : ['both', -1];
function preferDue(prefix, pool, n, idOf = x => x.id) {
  const due = new Set(dueItems().filter(i => i.startsWith(prefix)));
  const a = shuffle(pool.filter(x => due.has(idOf(x)))), b = shuffle(pool.filter(x => !due.has(idOf(x)))).sort((x, y) => (S.cleared[idOf(x)] ? 1 : 0) - (S.cleared[idOf(y)] ? 1 : 0) || (S.seen[idOf(x)] || 0) - (S.seen[idOf(y)] || 0));
  return a.concat(b).slice(0, n);
}
const seen = id => { S.seen[id] = (S.seen[id] || 0) + 1; };

/* finish: the result screen every level ends on */
function finish(o) {
  clean(); keepAnswer(o.ctx);
  const isLevel = P.levels.some(l => l.key === o.k), openBefore = P.levels.filter(l => isOpen(l.key)).map(l => l.key), firstPass = isLevel && o.passed && !(S.passes[o.k] > 0);
  const r0 = rankOf(S.xp), xp = award(o.k, o), r1 = rankOf(S.xp), nxt = nextRoutine();
  const opened = P.levels.filter(l => isOpen(l.key) && !openBefore.includes(l.key)).map(l => l.name);
  const cv = isLevel ? coverage(o.k) : null, left = cv ? cv.of - cv.n : 0, complete = isLevel && isComplete(o.k);
  const justDone = complete && levelPool(o.k).some(id => (S.cleared[id] || 0) >= roundT), name = isLevel ? esc(LV[o.k].name) : '';
  const openLine = opened.length ? ` New level open: ${esc(opened.join(' and '))}.` : '';
  const coverLine = !isLevel || justDone || firstPass ? '' : complete ? ` All ${cv.of} questions in ${name} are cleared.` : left ? ` ${cv.n} of ${cv.of} questions cleared in this level, ${left} to go. <a href="#levels" id="seeLeft">See which</a>` : ' Every question is cleared; a pass completes the level.';
  const nk = nxt && stepLevel(nxt.level), go = nk && nk !== o.k;
  view.innerHTML = `<div class="wrap"><div class="result">
    <section class="score" aria-labelledby="res-h"><h1 id="res-h">${esc(o.head)}</h1>
      ${o.sub ? `<p class="lead">${esc(o.sub)}</p>` : ''}
      <dl class="facts facts--xp"><div><dt>XP this round</dt><dd class="figure num">+${xp}</dd></div><div><dt>XP in this level</dt><dd class="figure num">${S.earned[o.k] || xp}</dd></div><div><dt>Total XP</dt><dd class="figure num">${S.xp}</dd></div></dl>
      ${justDone ? `<p class="rankup done-banner"><b>Level ${LV[o.k].n} complete.</b> All ${cv.of} questions cleared.${openLine}</p>`
        : firstPass ? `<p class="rankup pear"><b>Level ${LV[o.k].n} passed.</b>${openLine} Clear all ${cv.of} questions to complete it: ${left} to go. <a href="#levels" id="seeLeft">See which</a></p>` : ''}
      ${r1.name !== r0.name ? `<p class="rankup pear">New rank: <b>${esc(r1.name)}</b>. Next up, ${esc(lc(r1.aim))}.</p>` : ''}
      <p>${o.passed ? (isLevel && !firstPass ? `A pass. ${name} now passed ${plural(S.passes[o.k], 'time')}.` : 'This round counts as a pass.') : 'Not a pass yet. To pass: ' + esc(o.passText.charAt(0).toLowerCase() + o.passText.slice(1)) + '.' + (isLevel && S.passes[o.k] ? ` ${name} stays passed from an earlier round.` : '')}${coverLine}</p>
      ${o.fix && o.fix.length ? `<h2 class="h3">What to fix</h2><ul class="fix">${o.fix.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
      <div class="row">${go ? `<a class="btn btn--go" href="#play-${nk}">Next: ${esc(lc(nxt.name))}</a>` : ''}<a class="btn ${go ? '' : 'btn--go'}" href="#play-${o.k}" id="again">Play again</a><a class="btn btn--quiet" href="#today">Back to today</a></div>
    </section>
    <aside class="sheet">${o.side || ''}</aside></div>
    ${o.model ? `<section class="section sheet" aria-labelledby="model-h"><div class="cols"><div class="stack"><h2 id="model-h" class="h3">One strong answer</h2>${o.model}</div>${o.mine ? `<div class="stack"><h2 class="h3">Your answer</h2>${o.mine}</div>` : ''}</div></section>` : ''}
    ${coachPanel(o.ctx)}</div>`;
  const sl = $('#seeLeft'); if (sl) sl.onclick = () => { showLeft = o.k; };
  $('#again').onclick = e => { if (location.hash === '#play-' + o.k) { e.preventDefault(); route(); } };
  bindCoach(o.ctx);
}
const sideMap = (k, title) => `<h2 class="h3">${esc(title || P.maps[k].name + ' map')}</h2><p class="arc">${esc(P.maps[k].arc.join(', then '))}</p>${mapList(k)}`;

/* ---------- shared pieces ---------- */
function mcq(host, q, n, of, done) {
  const order = shuffle(q.o.map((_, i) => i)); seen(q.id);
  host.innerHTML = `<div class="stack">${q.case ? `<p class="case">${esc(q.case)}</p>` : ''}<p class="lead">${esc(q.q)}</p>
    <div class="choices" role="group" aria-label="Answers">${order.map(i => `<button type="button" class="choice" data-i="${i}">${esc(q.o[i])}</button>`).join('')}</div><div id="v"></div></div>`;
  $$('.choice', host).forEach(b => b.onclick = () => {
    const i = Number(b.dataset.i), ok = i === q.a;
    $$('.choice', host).forEach(c => { c.disabled = true; if (Number(c.dataset.i) === q.a) c.classList.add('choice--right'); });
    if (!ok) b.classList.add('choice--wrong');
    $('#v', host).innerHTML = `<div class="verdict" role="status"><b>${ok ? 'Right.' : 'Not this one. Best: ' + esc(q.o[q.a]) + '.'}</b>${esc(q.why)}</div>
      <div class="row section"><button type="button" class="btn btn--go" id="nx">${n < of ? 'Next' : 'See the result'}</button></div>`;
    $('#nx').focus(); $('#nx').onclick = () => done(ok);
  });
}
function cardView(host, c, done) {
  seen(c.id);
  const where = c.map === 'both' ? 'Any case' : `${P.maps[c.map].name}, stage ${c.stage + 1}`;
  host.innerHTML = `<div class="sheet card"><h2>${esc(c.map === 'both' ? 'Habits that score' : stageName(c.map, c.stage))}</h2><p class="meta">${esc(where)}</p><p class="case">${esc(c.q)}</p>
    <p class="meta" id="say">Say every cue aloud, then check.</p><div id="back"></div>
    <div class="row" id="ctl"><button type="button" class="btn btn--go" id="flip">Reveal the cues</button></div></div>`;
  $('#flip').onclick = () => {
    $('#say').remove();
    $('#back').innerHTML = `<ul class="cues">${c.a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    $('#ctl').innerHTML = '<button type="button" class="btn" id="no">Need practice</button><button type="button" class="btn btn--go" id="yes">Remembered</button>';
    $('#yes').focus(); $('#yes').onclick = () => done(true); $('#no').onclick = () => done(false);
  };
  $('#flip').focus();
}
function missingView(host, m, gone, done, last) {
  seen(m.id); const st = P.maps[m.map].stages;
  host.innerHTML = `<div class="stack"><p class="case">${esc(m.case)}</p>
    <div class="sheet transcript" aria-label="The candidate’s answer">${m.lines.map((l, i) => i === gone ? '' : `<p>${esc(l)}</p>`).join('')}</div>
    <p class="lead" id="ask-h">Which stage did they skip?</p>
    <div class="tiles" role="group" aria-labelledby="ask-h">${st.map((s, i) => `<button type="button" class="tile" data-i="${i}">${esc(s.t)}</button>`).join('')}</div><div id="v"></div></div>`;
  $$('.tile', host).forEach(b => b.onclick = () => {
    const i = Number(b.dataset.i), ok = i === gone;
    $$('.tile', host).forEach(t => { t.disabled = true; if (Number(t.dataset.i) === gone) t.classList.add('tile--right'); });
    if (!ok) b.classList.add('tile--wrong');
    $('#v', host).innerHTML = `<div class="verdict" role="status"><b>${ok ? 'Caught it.' : 'They skipped ' + esc(lc(st[gone].t)) + '.'}</b>What it could have sounded like: “${esc(m.lines[gone])}”</div>
      <div class="row section"><button type="button" class="btn btn--go" id="nx">${last ? 'See the result' : 'Next'}</button></div>`;
    $('#nx').focus(); $('#nx').onclick = () => done(ok, gone);
  });
}
/* an ordered framework: one of the two maps, or another sequence from P.sequences */
const seqOf = key => P.maps[key] ? { id: key, map: key, name: P.maps[key].name + ' map', use: P.maps[key].arc.join(', then '), steps: P.maps[key].stages.map(s => s.t) } : (P.sequences || []).find(q => q.id === key) || null;
const seqSide = q => `<h2 class="h3">${esc(q.name)}</h2><p class="arc">${esc(q.use)}</p><ol class="map">${q.steps.map(s => `<li><div><b>${esc(s)}</b></div></li>`).join('')}</ol>`;
function shuffleBoard(host, key, opts, done) {
  const st = seqOf(key).steps; let placed = 0, slips = 0, firstMiss = -1;
  host.innerHTML = `<div class="board"><div class="kraft"><ol class="slots" aria-label="Your order">${st.map(() => '<li class="slot"><span>&nbsp;</span></li>').join('')}</ol></div>
    <div class="tiles" role="group" aria-label="Steps to place">${shuffle(st.map((s, i) => i)).map(i => `<button type="button" class="tile" data-i="${i}">${esc(st[i])}</button>`).join('')}</div>
    <p class="help" id="say" aria-live="polite">Tap step 1.</p></div>`;
  const slots = $$('.slot', host), say = $('#say', host);
  $$('.tile', host).forEach(b => b.onclick = () => {
    const i = Number(b.dataset.i);
    if (i === placed) {
      slots[placed].classList.add('slot--on'); slots[placed].querySelector('span').textContent = st[i]; b.classList.add('tile--used'); b.disabled = true; placed++;
      say.textContent = placed < st.length ? `Good. Tap step ${placed + 1}.` : `All ${st.length} in order.`;
      if (placed === st.length) done({ placed, slips, firstMiss, total: st.length });
    } else {
      slips++; if (firstMiss < 0) firstMiss = placed;
      b.classList.remove('tile--wrong'); void b.offsetWidth; b.classList.add('tile--wrong'); setTimeout(() => b.classList.remove('tile--wrong'), 420);
      say.textContent = `Not step ${placed + 1}. ${opts.lives ? `${Math.max(0, opts.lives - slips)} attempts left.` : ''}`;
      if (opts.lives && slips >= opts.lives) { $$('.tile', host).forEach(t => { t.disabled = true; }); done({ placed, slips, firstMiss, out: true, total: st.length }); }
    }
  });
  return { stop: () => $$('.tile', host).forEach(t => { t.disabled = true; }), get placed() { return placed; }, get slips() { return slips; }, get firstMiss() { return firstMiss; } };
}
function form(fields) { return fields.map(f => { const h = f.help ? `<p class="help" id="${f.id}-h">${esc(f.help)}</p>` : '', d = f.help ? ` aria-describedby="${f.id}-h"` : '';
  return f.area
  ? `<div class="field"><div class="row split"><label for="${f.id}">${esc(f.label)}</label>${f.dict ? dictBtn(f.id) : ''}</div>${h}<textarea id="${f.id}" class="area" rows="${f.rows || 3}"${d}></textarea><p class="help" id="${f.id}-hint" aria-live="polite"></p></div>`
  : `<div class="field"><label for="${f.id}">${esc(f.label)}</label>${h}<input id="${f.id}" class="input" type="text" autocomplete="off"${d}></div>`; }).join(''); }
const val = id => ($('#' + id) ? $('#' + id).value.trim() : '');
function checks(legend, items) { return `<fieldset class="checks"><legend>${esc(legend)}</legend>${items.map((t, i) => `<label class="check"><input type="checkbox" name="rb" value="${i}"><span>${esc(t)}</span></label>`).join('')}</fieldset>`; }
const ticked = () => $$('input[name="rb"]:checked').length;

/* ---------- level 1: framework shuffle ---------- */
routes['play-shuffle'] = () => {
  const lv = LV.shuffle, stage = frame(lv, 'Level 1. Tap a framework to start its 30-second clock, then tap its steps in order. Three wrong taps end the round.', lv.secs);
  const all = ['design', 'strategy'].concat((P.sequences || []).map(q => q.id)).map(seqOf), bt = S.best.shuffleTime || {};
  /* missed last time, and not put right since */
  const failed = q => { const id = 'sh:' + q.id, it = S.items[id]; return !!it && !it.done && it.box === 0 && !((S.cleared[id] || 0) > (it.t || 0)); };
  const state = q => failed(q) ? 'again' : S.cleared['sh:' + q.id] ? 'done' : 'new';
  const groups = [['again', 'Practise again', 'You missed these last time. Each comes back in Review mistakes too.'], ['new', 'Not cleared yet', ''], ['done', 'Cleared', '']]
    .map(([k, h, note]) => ({ k, h, note, qs: all.filter(q => state(q) === k) })).filter(gr => gr.qs.length);
  const card = q => { const st = state(q); return `<button type="button" class="choice fw ${st === 'again' ? 'fw--again' : ''}" data-id="${esc(q.id)}"><b>${esc(q.name)}</b>${st === 'done' ? ' <span class="done-tag">Cleared</span>' : ''}<br><span class="meta">${q.steps.length} steps. ${st === 'again' ? 'Missed last time.' : st === 'done' ? (bt[q.id] ? `Best ${bt[q.id].toFixed(1)} s.` : 'Cleared.') : 'Not cleared yet.'}</span></button>`; };
  const nAgain = all.filter(failed).length;
  stage.innerHTML = `<div class="stack" id="pick"><div class="row"><button type="button" class="btn btn--go" id="any">${nAgain ? 'Practise a missed one' : 'Deal me one'}</button><p class="meta">${all.length} frameworks: ${nAgain} to practise again, ${all.filter(q => state(q) === 'new').length} not cleared yet, ${all.filter(q => state(q) === 'done').length} cleared.</p></div>
    ${groups.map(gr => `<section class="stack" aria-labelledby="fw-${gr.k}"><h2 class="h3" id="fw-${gr.k}">${gr.h} <span class="meta">(${gr.qs.length})</span></h2>${gr.note ? `<p class="meta">${gr.note}</p>` : ''}<div class="choices fw-list">${gr.qs.map(card).join('')}</div></section>`).join('')}</div>
    <div id="hd"></div><div id="b"></div>`;
  $('#any').focus();
  $('#any').onclick = () => { const pool = all.filter(failed); play(pool.length ? shuffle(pool)[0] : preferDue('sh:', all, 1, x => 'sh:' + x.id)[0]); };
  $$('.fw', stage).forEach(b => { b.onclick = () => play(seqOf(b.dataset.id)); });
  function play(q) {
    S.lastShuffle = q.id; if (q.map) S.lastMap = q.map; seen('sh:' + q.id);
    $('#pick').remove(); window.scrollTo(0, 0);
    $('#hd').innerHTML = `<p class="case">${esc(q.name)}</p><p class="meta">${esc(q.use)} ${q.steps.length} steps.</p>`;
    let board; const c = clock(lv.secs, { hard: true, onEnd: () => end(true) });
    const end = (timeout) => {
      c.stop(); board.stop(); const t = c.elapsed(), n = q.steps.length, all = board.placed === n, passed = all && board.slips <= 1 && t <= lv.secs;
      const id = 'sh:' + q.id, nm = q.map ? lc(P.maps[q.map].name) + ' map' : q.name;
      if (passed) { hit(id); const b = S.best.shuffleTime || (S.best.shuffleTime = {}); if (!b[q.id] || t < b[q.id]) b[q.id] = t; }
      else miss(id, { label: `Put the ${nm} in order`, map: q.map || 'both', stage: q.map ? (board.firstMiss < 0 ? board.placed : board.firstMiss) : -1, k: 'shuffle', noSlip: !q.map });
      finish({ k: 'shuffle', score: board.placed, of: n, passed, passText: lv.pass,
        head: all ? `All ${n}, in ${t.toFixed(1)} seconds` : `${board.placed} of ${n} ${timeout ? 'before the clock ran out' : 'before the attempts ran out'}`,
        sub: `${q.name}. ${plural(board.slips, 'wrong tap')}.`,
        fix: board.firstMiss === 0 ? [q.map ? `You opened on the wrong stage. Every ${lc(P.maps[q.map].name)} answer starts with ${lc(q.steps[0])}.` : `You opened on the wrong step. ${q.name} starts with ${lc(q.steps[0])}.`]
          : board.firstMiss > 0 ? [`You stalled at step ${board.firstMiss + 1}, ${lc(q.steps[board.firstMiss])}. Say steps ${board.firstMiss} and ${board.firstMiss + 1} together three times.`] : [],
        side: q.map ? sideMap(q.map) : seqSide(q), ctx: { level: 'Framework shuffle', caseText: `Order the ${nm}: ${q.steps.join(', ')}`, score: `${board.placed} of ${n} placed, ${board.slips} wrong taps, ${t.toFixed(1)} s` } });
    };
    board = shuffleBoard($('#b'), q.id, { lives: 3 }, r => end(false, r));
  }
};

/* ---------- level 2: flashcards ---------- */
routes['play-flash'] = () => {
  const lv = LV.flash, deck = preferDue('c-', P.cards, 10); let i = 0, got = 0; const missed = [];
  const stage = frame(lv, '', lv.secs, 'Time on this card');
  const next = () => {
    if (i === deck.length) {
      return finish({ k: 'flash', score: got, of: deck.length, passed: got >= 8, passText: lv.pass, head: `${got} of ${deck.length} remembered`,
        sub: missed.length ? 'The ones you missed come back tomorrow, then after 3, 7 and 14 days.' : 'A clean deck.',
        fix: missed.map(c => c.q), side: sideMap(missed[0] && missed[0].map === 'strategy' ? 'strategy' : 'design'),
        ctx: { level: 'Flashcard recall', score: `${got} of ${deck.length}`, answer: missed.length ? 'Cards I could not recall:\n' + missed.map(c => '- ' + c.q).join('\n') : '' } });
    }
    const c = deck[i]; sub(`Level 2. Card ${i + 1} of ${deck.length}. ${got} remembered so far.`);
    live.forEach(f => f()); live = []; clock(lv.secs);
    cardView(stage, c, ok => { if (ok) { got++; hit(c.id); } else { missed.push(c); miss(c.id, { label: c.q, map: c.map, stage: c.stage, k: 'flash' }); } i++; save(); next(); });
  };
  next();
};

/* ---------- level 3: find the missing step ---------- */
routes['play-missing'] = () => {
  const lv = LV.missing, due = dueItems().filter(x => x.startsWith('ms:'));
  const picks = due.slice(0, 4).map(id => { const [, mid, g] = id.split(':'); return { m: P.missing.find(x => x.id === mid), g: Number(g) }; }).filter(x => x.m);
  for (const m of shuffle(P.missing).sort((a, b) => (S.cleared['ms:' + a.id] ? 1 : 0) - (S.cleared['ms:' + b.id] ? 1 : 0))) { if (picks.length >= 4) break; if (!picks.some(p => p.m.id === m.id)) picks.push({ m, g: Math.floor(Math.random() * 6) }); }
  let i = 0, got = 0; const fixes = [];
  const stage = frame(lv, '', lv.secs);
  const next = () => {
    if (i === picks.length) {
      const last = picks[picks.length - 1].m.map;
      return finish({ k: 'missing', score: got, of: picks.length, passed: got >= 3, passText: lv.pass, head: `${got} of ${picks.length} gaps caught`,
        sub: 'A missing stage is the commonest way a good answer loses marks.', fix: fixes, side: sideMap(last),
        ctx: { level: 'Find the missing step', score: `${got} of ${picks.length}`, answer: fixes.length ? 'Gaps I missed:\n' + fixes.map(f => '- ' + f).join('\n') : '' } });
    }
    const { m, g } = picks[i]; sub(`Level 3. Answer ${i + 1} of ${picks.length}. ${P.maps[m.map].name} case.`);
    live.forEach(f => f()); live = []; clock(lv.secs);
    missingView(stage, m, g, ok => {
      const id = `ms:${m.id}:${g}`;
      if (ok) { got++; hit(id); } else { fixes.push(`${m.case} The gap was ${lc(stageName(m.map, g))}.`); miss(id, { label: m.case, map: m.map, stage: g, k: 'missing' }); }
      i++; save(); next();
    }, i === picks.length - 1);
  };
  next();
};

/* ---------- level 4: segmentation sprint ---------- */
routes['play-segment'] = () => {
  if (locked('segment')) return;
  const lv = LV.segment, segs = BANK.filter(b => b.kind === 'seg');
  const stage = frame(lv, 'Level 4. Three ways to split the users, pick one, defend it. Or warm up with quick picks.', lv.secs);
  stage.innerHTML = `<div class="stack"><fieldset class="seg"><legend>Mode</legend><input type="radio" name="md" id="md-o" value="open" checked><label for="md-o">Open answer</label><input type="radio" name="md" id="md-q" value="quick"><label for="md-q">Quick picks</label></fieldset>
    <div class="row"><button type="button" class="btn btn--go" id="go">Deal a case</button></div></div>`;
  $('#go').focus();
  $('#go').onclick = () => ($('input[name="md"]:checked').value === 'open' ? openSprint : quickPicks)();
  function openSprint() {
    if (!P.segOpen) return quickPicks(); /* an older cached data.js: fall back until it refreshes */
    const q = preferDue('so:', P.segOpen, 1, x => 'so:' + x.id)[0], id = 'so:' + q.id; seen(id);
    let nudged = false;
    stage.innerHTML = `<div class="cols"><div class="stack">
      <div class="sheet stack"><p class="case">${esc(q.title)}</p><p>${esc(q.brief)}</p>
        <dl class="facts facts--text"><div><dt>Goal</dt><dd>${esc(q.goal)}</dd></div><div><dt>Target</dt><dd>90 seconds</dd></div></dl></div>
      <p class="lead">Name three different ways to split these users. Pick the one that most changes what you’d build, and say why.</p>
      <form class="stack" id="f" novalidate>${form([
        { id: 'd1', label: 'Split 1', help: 'Name the split and its groups, like “trip purpose: business, family, budget”.' },
        { id: 'd2', label: 'Split 2' }, { id: 'd3', label: 'Split 3' }])}
      <fieldset class="seg"><legend>The one you’d build for first</legend>${[1, 2, 3].map(n => `<input type="radio" name="bst" id="b${n}" value="${n}"><label for="b${n}">Split ${n}</label>`).join('')}</fieldset>
      ${form([{ id: 'why', label: 'Why that one', area: true, dict: true, help: 'Say what you’d build differently for its groups, and tie it to the goal.' }])}
      <p class="help" id="err" aria-live="polite"></p><div class="row"><button type="submit" class="btn btn--go">Check my answer</button></div></form></div>
      <aside class="well stack" aria-labelledby="hint-h"><h2 id="hint-h" class="h3">Hints</h2>
        <ol class="cues"><li>Split by behaviour, need or context before age or city.</li><li>A good split changes what you’d build for each group.</li><li>Pick on size, severity, reach or fit with the goal, and say which.</li></ol>
        <div id="nudge"><button type="button" class="btn btn--sm" id="nudgeBtn">Nudge for this case</button></div>
        <details><summary>Ways to split users</summary><ul class="cues">${P.cards.find(c => c.id === 'c-d2').a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
      </aside></div>`;
    $$('[data-dictate]').forEach(bindDictate);
    $('#nudgeBtn').onclick = () => { nudged = true; $('#nudge').innerHTML = `<p><mark>${esc(q.hint)}</mark></p>`; };
    const c = clock(lv.secs); $('#d1').focus();
    $('#f').onsubmit = e => {
      e.preventDefault();
      const dims = [val('d1'), val('d2'), val('d3')], best = $('input[name="bst"]:checked'), filled = dims.filter(Boolean).length;
      if (filled < 2 || !best) { $('#err').className = 'help help--err'; $('#err').textContent = filled < 2 ? 'Write at least two splits first.' : 'Pick the split you’d build for first, then check.'; (filled < 2 ? (dims[0] ? $('#d2') : $('#d1')) : $('#b1')).focus(); return; }
      c.stop(); const t = c.elapsed(), why = val('why');
      stage.innerHTML = `<div class="cols"><div class="stack"><p class="case">${esc(q.title)}</p>
        <div class="verdict"><b>One strong answer</b><ol class="cues">${q.model.dims.map((d, n) => `<li>${esc(d)}${n === q.model.pick ? ' <mark>build for this first</mark>' : ''}</li>`).join('')}</ol><p>${esc(q.model.why)}</p></div>
        <div class="sheet stack">${checks('Score yourself honestly', ['At least two of my splits are behaviour, need or context, not only demographics', 'My pick changes what we would build for each group', 'My reason ties to the goal: size, severity, reach or fit'])}
        <div class="row"><button type="button" class="btn btn--go" id="sc">Save my score</button></div></div></div>
        <aside class="well stack"><h2 class="h3">Your answer</h2><ol class="cues">${dims.map((d, n) => `<li>${esc(d || '(blank)')}${Number(best.value) === n + 1 ? ' <mark>picked</mark>' : ''}</li>`).join('')}</ol><p>${esc(why || '(no reason given)')}</p><p class="meta">${Math.round(t)} seconds${t > lv.secs ? ', over time' : ''}${nudged ? ', with the nudge' : ''}.</p></aside></div>`;
      const modelHtml = `<ol class="cues">${q.model.dims.map((d, n) => `<li>${esc(d)}${n === q.model.pick ? ' <mark>build for this first</mark>' : ''}</li>`).join('')}</ol><p>${esc(q.model.why)}</p>`;
      const mineHtml = `<ol class="cues">${dims.map((d, n) => `<li>${esc(d || '(blank)')}${Number(best.value) === n + 1 ? ' <mark>picked</mark>' : ''}</li>`).join('')}</ol><p>${esc(why || '(no reason given)')}</p>`;
      $('#sc').onclick = () => {
        const n = ticked(), passed = n >= 2;
        if (passed) hit(id); else miss(id, { label: q.title, map: 'design', stage: 1, k: 'segment' });
        finish({ k: 'segment', score: n, of: 3, passed, passText: lv.pass, head: `${n} of 3 rubric checks`, sub: `${Math.round(t)} seconds on the clock.`,
          fix: [n < 3 ? 'Tie the split you pick to what you’d build differently for each of its groups.' : 'Now say it aloud in under 45 seconds.'],
          side: `<h2 class="h3">Pick a segment like this</h2><ul class="cues">${P.cards.find(c2 => c2.id === 'c-d3').a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, model: modelHtml, mine: mineHtml,
          ctx: { level: 'Segmentation sprint', auto: true, caseText: `${q.title} ${q.brief} Goal: ${q.goal}`, score: `${n} of 3 self-scored checks${nudged ? ', used the hint' : ''}`, answer: `Splits: ${dims.filter(Boolean).join('; ')}\nBuild for first: split ${best.value}\nWhy: ${why}`,
            model: `Splits: ${q.model.dims.join('; ')}\nBuild for first: ${q.model.dims[q.model.pick]}\nWhy: ${q.model.why}` } });
      };
    };
  }
  function quickPicks() {
    const qs = preferDue('b', segs, 5); let i = 0, got = 0; const fix = [];
    clock(lv.secs);
    const next = () => {
      if (i === qs.length) return finish({ k: 'segment', score: got, of: qs.length, passed: got >= 4, passText: lv.pass, head: `${got} of ${qs.length} quick picks`, sub: 'Quick picks warm you up; the open answer is the real rep.', fix, side: sideMap('design'), ctx: { level: 'Segmentation quick picks', score: `${got} of ${qs.length}`, answer: fix.join('\n') } });
      sub(`Level 4. Quick pick ${i + 1} of ${qs.length}.`);
      mcq(stage, qs[i], i + 1, qs.length, ok => { const q = qs[i]; if (ok) { got++; hit(q.id); } else { fix.push(`${q.case} Best: ${q.o[q.a]}.`); miss(q.id, { label: q.case, map: 'design', stage: 1, k: 'segment' }); } i++; save(); next(); });
    };
    next();
  }
};

/* ---------- level 5: framework selector ---------- */
routes['play-select'] = () => {
  if (locked('select')) return;
  const lv = LV.select, pool = P.select.concat(BANK.filter(b => b.kind !== 'seg')), qs = preferDue('', pool, 5);
  let i = 0, got = 0; const fix = []; const stage = frame(lv, '', lv.secs, 'Time on this situation');
  const next = () => {
    if (i === qs.length) return finish({ k: 'select', score: got, of: qs.length, passed: got >= 4, passText: lv.pass, head: `${got} of ${qs.length} frameworks matched`,
      sub: 'Name the framework, then use it; never recite it.', fix, side: `<h2 class="h3">The shelf</h2><ul class="cues">${P.cards.find(c => c.id === 'c-s3').a.concat(P.cards.find(c => c.id === 'c-s4').a.slice(3)).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`,
      ctx: { level: 'Framework selector', score: `${got} of ${qs.length}`, answer: fix.join('\n') } });
    sub(`Level 5. Situation ${i + 1} of ${qs.length}.`); live.forEach(f => f()); live = []; clock(lv.secs);
    mcq(stage, qs[i], i + 1, qs.length, ok => { const q = qs[i], [m, s] = itemStage(q); if (ok) { got++; hit(q.id); } else { fix.push(`${q.case} Reach for: ${q.o[q.a]}.`); miss(q.id, { label: q.case, map: m, stage: s, k: 'select' }); } i++; save(); next(); });
  };
  next();
};

/* ---------- level 6: decision arena ---------- */
routes['play-arena'] = () => {
  if (locked('arena')) return;
  const lv = LV.arena, a = preferDue('ar:', P.arena, 1, x => 'ar:' + x.id)[0]; seen('ar:' + a.id);
  const stage = frame(lv, 'Level 6. Choose one bet, say what you give up, and what would change your mind.', lv.secs);
  let chosen = -1;
  stage.innerHTML = `<div class="cols"><div class="stack"><p class="case">${esc(a.title)}</p><p class="lead">${esc(a.brief)}</p>
    <div class="choices" role="radiogroup" aria-label="Options">${a.options.map((o, n) => `<button type="button" class="choice" role="radio" aria-checked="false" data-n="${n}"><b>${esc(o.name)}</b><br><span class="meta">${esc(o.data)}</span></button>`).join('')}</div></div>
    <form class="stack" id="f" novalidate>${form([{ id: 'why', label: 'Why this one', area: true, dict: true }, { id: 'loss', label: 'What we give up', area: true, rows: 2 }, { id: 'flip', label: 'What would change my mind', area: true, rows: 2 }])}
    <p class="help" id="err" aria-live="polite"></p><div class="row"><button type="submit" class="btn btn--go">Lock in my decision</button></div></form></div>`;
  $$('[data-dictate]').forEach(bindDictate);
  $$('.choice', stage).forEach(b => b.onclick = () => { chosen = Number(b.dataset.n); $$('.choice', stage).forEach(c => { const on = c === b; c.classList.toggle('choice--picked', on); c.setAttribute('aria-checked', String(on)); }); });
  const c = clock(lv.secs);
  $('#f').onsubmit = e => {
    e.preventDefault();
    if (chosen < 0 || !val('why')) { $('#err').className = 'help help--err'; $('#err').textContent = chosen < 0 ? 'Choose one of the three bets first.' : 'Say why, even in one line.'; (chosen < 0 ? $('.choice', stage) : $('#why')).focus(); return; }
    c.stop(); const t = c.elapsed(), ans = `Chose: ${a.options[chosen].name}\nWhy: ${val('why')}\nGive up: ${val('loss')}\nWould change my mind: ${val('flip')}`;
    const mineHtml = `<p><b>${esc(a.options[chosen].name)}</b></p><dl class="facts facts--text"><div><dt>Why</dt><dd>${esc(val('why'))}</dd></div><div><dt>Give up</dt><dd>${esc(val('loss') || '(blank)')}</dd></div><div><dt>Change my mind</dt><dd>${esc(val('flip') || '(blank)')}</dd></div></dl>`;
    stage.innerHTML = `<div class="cols"><div class="stack"><div class="verdict"><b>How a strong answer might go</b>${esc(a.strong)}</div>
      <div class="sheet stack">${checks('Score yourself', ['I named the goal I was optimising for', 'I used a number from the brief', 'I said what we give up', 'I named what would change my mind'])}<div class="row"><button type="button" class="btn btn--go" id="sc">Save my score</button></div></div></div>
      <aside class="well"><h2 class="h3">Your call</h2><p><b>${esc(a.options[chosen].name)}</b></p><p>${esc(val('why'))}</p><p class="meta">${Math.round(t)} seconds${t > lv.secs ? ', over time' : ''}.</p></aside></div>`;
    $('#sc').onclick = () => {
      const n = ticked(), passed = n >= 3, id = 'ar:' + a.id;
      if (passed) hit(id); else miss(id, { label: a.title, map: 'strategy', stage: 3, k: 'arena' });
      finish({ k: 'arena', score: n, of: 4, passed, passText: lv.pass, head: `${n} of 4 on the decision rubric`, sub: `You chose ${lc(a.options[chosen].name)}.`,
        fix: n < 4 ? ['A trade-off without a loss isn’t a trade-off: say the loss out loud.'] : ['Next time, decide inside 60 seconds and spend the rest defending.'],
        side: `<h2 class="h3">Trade-off vocabulary</h2><ul class="cues"><li>Speed against quality; scope against date</li><li>Short-term revenue against long-term trust</li><li>One large customer against the long tail</li><li>Automation against human touch</li><li>Platform investment against shipped features</li></ul>`,
        model: `<p>${esc(a.strong)}</p>`, mine: mineHtml,
        ctx: { level: 'Decision arena', auto: true, caseText: `${a.title}. ${a.brief} Options: ${a.options.map(o => o.name + ' (' + o.data + ')').join('; ')}`, score: `${n} of 4 self-scored`, answer: ans, model: a.strong } });
    };
  };
};

/* ---------- level 7: rapid answer ---------- */
routes['play-rapid'] = () => {
  if (locked('rapid')) return;
  const lv = LV.rapid, fresh = a => { const u = a.filter(x => !S.cleared['rp:' + x.id]); return pick(u.length ? u : a); }; let mode = 'mixed', cs = fresh(P.rapid);
  const stage = frame(lv, 'Level 7. Answer aloud in five minutes, stage by stage, and end on one recommendation.', lv.secs);
  const how = P.closingHow, inApp = () => !!cap.sample && !cap.coachOff;
  const modelHtml = () => cs.model ? `<ol class="cues">${P.maps[cs.map].stages.map((s, i) => `<li><b>${esc(s.t)}.</b> ${esc(cs.model[i])}</li>`).join('')}</ol><div class="verdict"><b>How it closes</b>${esc(cs.close)}</div>` : '';
  const modelText = () => cs.model ? P.maps[cs.map].stages.map((s, i) => `${s.t}: ${cs.model[i]}`).join('\n') + '\nClose: ' + cs.close : '';
  const card = () => {
    stage.innerHTML = `<div class="stack"><fieldset class="seg"><legend>Case type</legend>${['mixed', 'design', 'strategy'].map(k => `<input type="radio" name="ct" id="ct-${k}" value="${k}" ${k === mode ? 'checked' : ''}><label for="ct-${k}">${k === 'mixed' ? 'Mixed' : P.maps[k].name}</label>`).join('')}</fieldset>
      <div class="cols"><div class="sheet stack"><p class="case">${esc(cs.text)}</p>${cs.brief ? `<p>${esc(cs.brief)}</p>` : ''}<dl class="facts facts--text"><div><dt>Map</dt><dd>${esc(P.maps[cs.map].name)}</dd></div><div><dt>Go deep on</dt><dd>${esc(cs.focus)}</dd></div><div><dt>Target</dt><dd>5 minutes, out loud</dd></div></dl>
      <div class="row"><button type="button" class="btn btn--go" id="go">Start the challenge</button><button type="button" class="btn" id="re">Shuffle case</button></div></div>
      ${how ? `<aside class="well stack" aria-labelledby="close-h"><h2 id="close-h" class="h3">How to close</h2><p>${esc(how.what)}</p><p><mark>${esc(how.template)}</mark></p><p class="meta">Spend about 45 seconds on each of the six stages, then close in that one sentence.</p></aside>` : ''}</div></div>`;
    $$('input[name="ct"]').forEach(r => r.onchange = () => { mode = r.value; cs = fresh(P.rapid.filter(x => mode === 'mixed' || x.map === mode)); card(); });
    $('#re').onclick = () => { cs = fresh(P.rapid.filter(x => (mode === 'mixed' || x.map === mode) && x.id !== cs.id)); card(); };
    $('#go').onclick = run; $('#go').focus();
  };
  const run = () => {
    const st = P.maps[cs.map].stages, at = Array(6).fill(null);
    stage.innerHTML = `<div class="cols"><div class="stack"><p class="case">${esc(cs.text)}</p>${cs.brief ? `<p>${esc(cs.brief)}</p>` : ''}
      <p class="meta">Tap each stage as you reach it.</p>
      <div class="tiles" role="group" aria-label="Stages covered">${st.map((s, i) => `<button type="button" class="tile" aria-pressed="false" data-i="${i}">${esc(s.t)}</button>`).join('')}</div>
      <div class="row"><button type="button" class="btn btn--go" id="done">I’m done</button></div></div>
      <div class="stack">${form([{ id: 'tr', label: 'Your answer', area: true, dict: true, rows: 8, help: inApp() ? 'Dictate as you speak, or type the key lines. Claude checks it when you finish.' : 'Type the key lines as you speak, so you can compare them after.' }])}
      ${how ? `<div class="verdict"><b>Close with</b>${esc(how.template)}</div>` : ''}</div></div>`;
    $$('[data-dictate]').forEach(bindDictate);
    const c = clock(lv.secs, { hard: true, onEnd: () => review(c.elapsed()) });
    $$('.tile', stage).forEach(b => b.onclick = () => { const i = Number(b.dataset.i); if (at[i] === null) { at[i] = c.elapsed(); b.classList.add('tile--done'); b.setAttribute('aria-pressed', 'true'); } else { at[i] = null; b.classList.remove('tile--done'); b.setAttribute('aria-pressed', 'false'); } });
    $('#done').onclick = () => { c.stop(); review(c.elapsed()); };
    function review(t) {
      clean(); const tr = val('tr'), covered = at.filter(x => x !== null).length, span = Math.max(lv.secs, t);
      stage.innerHTML = `<div class="cols"><div class="stack"><h2>${covered} of 6 stages in ${mmss(t).replace('+', '')}</h2>
        <figure class="stack bare"><div class="tl" role="img" aria-label="When you reached each stage">${at.map((x, i) => x === null ? '' : `<span class="tl__mark" style="left:${(x / span * 100).toFixed(1)}%" title="${esc(st[i].t)}"></span>`).join('')}</div><div class="tl__axis"><span>0:00</span><span>${mmss(span / 2)}</span><span>${mmss(span)}</span></div>
        <figcaption class="meta">Each mark is a stage you tapped, placed at the second you reached it.</figcaption></figure>
        <ul class="cover">${st.map((s, i) => `<li class="${at[i] === null ? 'miss' : ''}"><span>${esc(s.t)}</span><span class="num">${at[i] === null ? 'missed' : mmss(at[i])}</span></li>`).join('')}</ul>
        ${cs.model ? `<h2 class="h3">One strong answer</h2>${modelHtml()}` : ''}</div>
        <div class="sheet stack">${checks('Did you close like a PM?', P.closing)}<div class="row"><button type="button" class="btn btn--go" id="sc">Save my score</button></div></div></div>`;
      $('#sc').onclick = () => {
        const n = ticked(), passed = covered >= 5 && n >= 4, fix = []; if (passed) markCleared('rp:' + cs.id);
        st.forEach((s, i) => { if (at[i] === null) { fix.push(`You skipped ${lc(s.t)}. Its flashcard comes back tomorrow.`); const card2 = P.cards.find(x => x.map === cs.map && x.stage === i); if (card2) miss(card2.id, { label: card2.q, map: cs.map, stage: i, k: 'rapid' }); else slip(cs.map, i, 'rapid'); } });
        if (n < 4) fix.push(how ? 'End on one decision, not a summary. Say: ' + how.template : 'End on one recommendation, a metric and a guardrail.');
        if (t < 150) fix.push(`You finished in ${mmss(t).replace('+', '')}. Five minutes gives each stage about 45 seconds: a point, a reason and an example each.`);
        const words = tr.split(/\s+/).filter(Boolean).length;
        finish({ k: 'rapid', score: covered + n, of: 11, passed, passText: lv.pass, head: `${covered} of 6 stages, ${n} of 5 closing checks`, sub: cs.text, fix, side: sideMap(cs.map),
          model: modelHtml(), mine: tr ? `<p class="pre">${esc(tr)}</p>` : '<p class="meta">Nothing typed this time.</p>',
          ctx: { level: 'Rapid answer (five minutes, spoken)', auto: words >= 12, nudge: words >= 12 ? '' : 'Next time, dictate or type your answer in the answer box and Claude checks it on its own.', model: modelText(), caseText: `${cs.text} ${cs.brief || ''}`.trim(), score: `Stages covered: ${st.filter((s, i) => at[i] !== null).map(s => s.t).join(', ') || 'none'}. Missed: ${st.filter((s, i) => at[i] === null).map(s => s.t).join(', ') || 'none'}. Closing checks: ${n} of 5. Time: ${Math.round(t)} s.`, answer: tr } });
      };
    }
  };
  card();
};

/* ---------- level 8: boss battle ---------- */
routes['play-boss'] = () => {
  if (locked('boss')) return;
  const lv = LV.boss, stage = frame(lv, 'Level 8. A full case with an interviewer who interrupts. Answer each turn as you would out loud.', lv.secs, 'Time left of 25 minutes');
  stage.innerHTML = `<div class="stack"><p class="lead">${cap.sample && !cap.coachOff ? 'Claude plays the interviewer and reacts to what you actually say.' : 'A scripted interviewer pushes back at each turn. In the Claude copy of PM Reps, Claude plays the interviewer.'}</p>
    <div class="choices" role="radiogroup" aria-label="Cases">${P.boss.map((b, n) => `<button type="button" class="choice" role="radio" aria-checked="${n ? 'false' : 'true'}" data-n="${n}"><b>${esc(b.text)}</b><br><span class="meta">${esc(P.maps[b.map].name)} case</span></button>`).join('')}</div>
    <div class="row"><button type="button" class="btn btn--go" id="go">Start the interview</button></div></div>`;
  let pickN = 0; $$('.choice', stage)[0].classList.add('choice--picked');
  $$('.choice', stage).forEach(b => b.onclick = () => { pickN = Number(b.dataset.n); $$('.choice', stage).forEach(c => { const on = c === b; c.classList.toggle('choice--picked', on); c.setAttribute('aria-checked', String(on)); }); });
  $('#go').onclick = () => {
    const bs = P.boss[pickN], turns = [{ who: 'them', text: `${bs.text} ${bs.turns[0]}` }], useClaude = !!cap.sample && !cap.coachOff;
    const c = clock(lv.secs);
    const sys = `You are the interviewer in a product management case interview. The case: "${bs.text}" Stay in role for six turns. After each candidate answer, reply in at most 70 words of plain text: react to one specific thing they said, then push with exactly one of these: an interruption, a changed constraint, ambiguous data, or a direct challenge. Never coach, never praise, never give the answer. On the sixth turn, ask for a 30-second recommendation.`;
    const paint = () => {
      const mine = turns.filter(t => t.who === 'me').length, over = mine >= 6;
      stage.innerHTML = `<div class="stack"><ol class="transcript bare">${turns.map(t => `<li class="${t.who === 'them' ? 'well' : ''}"><p class="meta">${t.who === 'them' ? 'Interviewer' : 'You'}</p><p>${esc(t.text)}</p></li>`).join('')}</ol>
        ${over ? '<div class="row"><button type="button" class="btn btn--go" id="end">Finish and score</button></div>'
          : `<form class="stack" id="f" novalidate>${form([{ id: 'ans', label: `Your answer, turn ${mine + 1} of 6`, area: true, dict: true, rows: 6 }])}<p class="help" id="err" aria-live="polite"></p>
            <div class="row"><button type="submit" class="btn btn--go" id="send">Send answer</button><button type="button" class="btn btn--quiet" id="end">End the interview</button></div></form>`}</div>`;
      $$('[data-dictate]').forEach(bindDictate);
      $('#end').onclick = score;
      const f = $('#f'); if (!f) return;
      $('#ans').focus();
      f.onsubmit = async e => {
        e.preventDefault(); const text = val('ans');
        if (!text) { $('#err').className = 'help help--err'; $('#err').textContent = 'Say something first, even a structure.'; $('#ans').focus(); return; }
        turns.push({ who: 'me', text }); const n = turns.filter(t => t.who === 'me').length;
        if (n >= 6) { paint(); return; }
        if (useClaude) {
          const send = $('#send'); send.disabled = true; send.setAttribute('aria-busy', 'true'); send.innerHTML = '<span class="spin keep-motion" aria-hidden="true"></span>Interviewer is thinking';
          const msgs = [{ role: 'user', content: sys + '\n\nOpen the interview.' }];
          turns.forEach(t => msgs.push({ role: t.who === 'them' ? 'assistant' : 'user', content: t.text }));
          try { const out = await cap.sample(msgs, { modelTier: 'default', cache: false }); turns.push({ who: 'them', text: out.text.trim() || bs.turns[n] }); }
          catch (err) { turns.push({ who: 'them', text: bs.turns[n] }); }
        } else turns.push({ who: 'them', text: bs.turns[n] });
        paint();
      };
    };
    const score = () => {
      c.stop(); const t = c.elapsed(), mine = turns.filter(x => x.who === 'me').length;
      stage.innerHTML = `<div class="cols"><div class="sheet stack">${checks('The interviewer’s rubric', ['Structure: I said my plan and followed it', 'Customer empathy: a real segment with a real pain', 'Prioritisation: I chose, and said why', 'Metrics: a primary metric and a guardrail', 'Communication: short answers, signposted', 'Decisiveness: a clear recommendation at the end'])}
        <div class="row"><button type="button" class="btn btn--go" id="sc">Save my score</button></div></div>
        <aside class="well"><h2 class="h3">${mine} of 6 turns answered</h2><p class="meta">${Math.round(t / 60)} minutes on the clock.</p></aside></div>`;
      $('#sc').onclick = () => {
        const n = ticked(), passed = mine >= 6 && n >= 4; if (passed) markCleared('bs:' + bs.id);
        finish({ k: 'boss', score: n, of: 6, passed, passText: lv.pass, head: `${mine} of 6 turns, ${n} of 6 on the rubric`, sub: bs.text,
          fix: n < 6 ? ['Ask Claude below for a scorecard of the whole transcript.'] : [], side: sideMap(bs.map),
          ctx: { level: 'Boss battle (full mock interview)', auto: mine > 0, caseText: bs.text, score: `${mine} of 6 turns answered, self-scored ${n} of 6, ${Math.round(t / 60)} minutes`, answer: turns.map(x => (x.who === 'them' ? 'Interviewer: ' : 'Me: ') + x.text).join('\n') } });
      };
    };
    paint();
  };
};

/* ---------- review mistakes ---------- */
routes['play-review'] = () => {
  const lv = LV.review, ids = dueItems().slice(0, 8), stage = frame(lv, '', 0);
  if (!ids.length) { markRoutine('review'); save(); stage.innerHTML = `<div class="empty sheet"><h2>Nothing due today</h2><p class="lead">Every miss comes back after 1, 3, 7 and 14 days. Today’s list is clear.</p><a class="btn btn--go" href="#play-flash">Play a flashcard round</a></div>`; return; }
  let i = 0, got = 0; const fix = [];
  const next = () => {
    if (i === ids.length) return finish({ k: 'review', score: got, of: ids.length, passed: got >= Math.ceil(ids.length * 0.7), passText: 'Seven in ten right', head: `${got} of ${ids.length} mistakes fixed`, sub: 'Right answers move to the next gap: 3, then 7, then 14 days.', fix, side: sideMap(S.lastMap || 'design'), ctx: { level: 'Review of past mistakes', score: `${got} of ${ids.length}`, answer: fix.join('\n') } });
    const id = ids[i], it = S.items[id]; sub(`Item ${i + 1} of ${ids.length}. Missed ${plural(it.misses, 'time')} before.`);
    const done = ok => { if (ok) { got++; hit(id); } else { fix.push(it.label); S.items[id] = Object.assign(it, { box: 0, due: addDays(day(), 1), misses: it.misses + 1 }); } i++; save(); next(); };
    if (id.startsWith('c-')) cardView(stage, P.cards.find(c => c.id === id), done);
    else if (id.startsWith('ms:')) { const [, mid, g] = id.split(':'); missingView(stage, P.missing.find(m => m.id === mid), Number(g), done); }
    else if (id.startsWith('sh:')) { const q = seqOf(id.slice(3)); if (!q) { i++; next(); return; } stage.innerHTML = `<div class="stack"><p class="case">${esc(q.name)}</p><div id="b"></div></div>`; shuffleBoard($('#b'), q.id, { lives: 3 }, r => setTimeout(() => done(r.placed === r.total && r.slips <= 1), 500)); }
    else if (id.startsWith('ar:')) { const a = P.arena.find(x => 'ar:' + x.id === id); stage.innerHTML = `<div class="sheet card"><p class="case">${esc(a.title)}</p><p>${esc(a.brief)}</p><p class="meta">Say your choice and the trade-off aloud, then check.</p><div id="back"></div><div class="row" id="ctl"><button type="button" class="btn btn--go" id="flip">Show a strong answer</button></div></div>`; $('#flip').onclick = () => { $('#back').innerHTML = `<p>${esc(a.strong)}</p>`; $('#ctl').innerHTML = '<button type="button" class="btn" id="no">Mine was weaker</button><button type="button" class="btn btn--go" id="yes">Mine held up</button>'; $('#yes').onclick = () => done(true); $('#no').onclick = () => done(false); }; }
    else if (id.startsWith('so:')) { const q = P.segOpen.find(x => 'so:' + x.id === id); if (!q) { i++; next(); return; } stage.innerHTML = `<div class="sheet card"><p class="case">${esc(q.title)}</p><p>${esc(q.brief)}</p><p class="meta">Goal: ${esc(lc(q.goal))} Say three splits and the one you’d build for first, aloud, then check.</p><div id="back"></div><div class="row" id="ctl"><button type="button" class="btn btn--go" id="flip">Show a strong answer</button></div></div>`; $('#flip').onclick = () => { $('#back').innerHTML = `<ol class="cues">${q.model.dims.map((d, n) => `<li>${esc(d)}${n === q.model.pick ? ' <mark>build for this first</mark>' : ''}</li>`).join('')}</ol><p>${esc(q.model.why)}</p>`; $('#ctl').innerHTML = '<button type="button" class="btn" id="no">Mine was weaker</button><button type="button" class="btn btn--go" id="yes">Mine held up</button>'; $('#yes').onclick = () => done(true); $('#no').onclick = () => done(false); }; }
    else if (id.startsWith('st:') && STORIES) storyItem(stage, STORIES.drills.find(d => 'st:' + d.id === id), done);
    else { const q = findItem(id); if (q) mcq(stage, q, i + 1, ids.length, done); else { i++; next(); } }
  };
  next();
};

/* ---------- private: story recall (claude.ai copy only) ---------- */
function storyItem(host, d, done) {
  const s = d.story && STORIES.stories[d.story], keys = Object.keys(STORIES.stories);
  const opts = d.story ? shuffle([d.story].concat(shuffle(keys.filter(k => k !== d.story)).slice(0, 3))) : [];
  host.innerHTML = `<div class="stack"><p class="case">${esc(d.q)}</p><p class="meta">${esc(d.tag)}. Answer aloud in STAR, then name the story you used.</p>
    <div class="choices" role="group" aria-label="Stories">${opts.map(k => `<button type="button" class="choice" data-k="${k}">${esc(STORIES.stories[k].name)}</button>`).join('')}<button type="button" class="choice" data-k="">I don’t have a story for this yet</button></div><div id="v"></div></div>`;
  $$('.choice', host).forEach(b => b.onclick = () => {
    $$('.choice', host).forEach(c => { c.disabled = true; if (c.dataset.k === (d.story || '')) c.classList.add('choice--right'); });
    if (b.dataset.k !== (d.story || '')) b.classList.add('choice--wrong');
    $('#v', host).innerHTML = s ? `<div class="sheet stack"><h2 class="h3">${esc(s.name)}</h2><dl class="stack bare">
        <div><dt class="label">Situation</dt><dd>${esc(s.s)}</dd></div><div><dt class="label">Task</dt><dd>${esc(s.t)}</dd></div>
        <div><dt class="label">Action</dt><dd><ul class="cues">${s.a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></dd></div><div><dt class="label">Result</dt><dd>${esc(s.r)}</dd></div></dl>
        ${d.note ? `<p><mark>${esc(d.note)}</mark></p>` : ''}${s.check.length ? `<p class="meta">Still to confirm before you say it: ${esc(s.check.join('; '))}.</p>` : ''}</div>`
      : `<div class="verdict"><b>No story in your bank yet.</b>Write four lines: situation, what you owned, the decision, the number. Ask Claude below to help you draft one from a real moment.</div>`;
    $('#v', host).insertAdjacentHTML('beforeend', '<div class="row section"><button type="button" class="btn" id="no">Shaky</button><button type="button" class="btn btn--go" id="yes">Nailed it</button></div>');
    $('#yes').onclick = () => done(true); $('#no').onclick = () => done(false); $('#yes').focus();
  });
}
routes['play-stories'] = () => {
  if (!STORIES) { view.innerHTML = '<div class="wrap"><div class="empty sheet"><h1>Story recall lives in your Claude copy</h1><p class="lead">Your stories stay private, so this level only runs in the copy of PM Reps inside Claude.</p><a class="btn btn--go" href="#levels">Back to the levels</a></div></div>'; return; }
  const lv = LV.stories, ds = preferDue('st:', STORIES.drills.filter(d => d.story), 2, d => 'st:' + d.id).concat(shuffle(STORIES.drills.filter(d => !d.story)).slice(0, 1));
  let i = 0, got = 0; const fix = []; const stage = frame(lv, '', lv.secs);
  const next = () => {
    if (i === ds.length) return finish({ k: 'stories', score: got, of: ds.length, passed: got >= 2, passText: 'Two of three answers nailed', head: `${got} of ${ds.length} stories landed`, sub: 'Shaky answers come back tomorrow.', fix,
      side: `<h2 class="h3">90-second method</h2><ol class="cues">${STORIES.method.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`,
      ctx: { level: 'Behavioural story recall', score: `${got} of ${ds.length}`, answer: ds.map(d => `Question: ${d.q}\nMy story notes: ${d.story ? JSON.stringify(STORIES.stories[d.story]) : 'none yet'}`).join('\n\n') } });
    const d = ds[i]; sub(`Question ${i + 1} of ${ds.length}.`); live.forEach(f => f()); live = []; clock(lv.secs);
    storyItem(stage, d, ok => { const id = 'st:' + d.id; if (ok) { got++; hit(id); } else { fix.push(d.q); miss(id, { label: d.q, map: 'both', stage: -1, k: 'stories' }); } i++; save(); next(); });
  };
  next();
};

boot();
