/* Backend stand-ins: claim store, SOP rule engine, payouts, audit log.
   The assistant never decides on its own: every approve / decline / escalate
   comes from evaluate() below, which only applies SOP values. */

const store = {
  claims: seedClaims(),
  notifications: seedNotifications(),
  drafts: {},        // orderId -> transcript of a call that dropped before a claim was opened
  payouts: {},       // idempotency key -> payout record
  transfers: [],     // live voice transfers to agents
  nextId: 48213,
  gen: 0,            // bumps on reset so timers from an earlier demo run can't touch the new one
};
const SOP_DEFAULTS = JSON.parse(JSON.stringify(SOP));
function registerSeedPayouts() { store.claims.forEach(c => { if (c.payout) store.payouts[c.payout.key] = c.payout; }); }
registerSeedPayouts();

function resetStore() {
  store.gen++;
  Object.assign(store, { claims: seedClaims(), notifications: seedNotifications(), drafts: {}, payouts: {}, transfers: [], nextId: 48213 });
  registerSeedPayouts();
  Object.assign(SOP, JSON.parse(JSON.stringify(SOP_DEFAULTS)));
  DRIVER.auth.verifiedAt = null; DRIVER.auth.sessionValid = true;
  sopEdits = 0;
}

// Demo pacing: 1 = normal speed; tests set window.__pace = 0 to run instantly.
const PACE = () => (typeof window !== 'undefined' && window.__pace != null ? window.__pace : 1);
function later(fn, ms) { const g = store.gen; setTimeout(() => { if (g === store.gen) fn(); }, ms * PACE()); }

let onStoreChange = () => {};
function changed() { onStoreChange(); }

const orderById = id => ORDERS.find(o => o.id === id);
const claimById = id => store.claims.find(c => c.id === id);
const claimForOrder = orderId => store.claims.find(c => c.orderId === orderId);
const isOpen = c => ['Created', 'Awaiting Evidence'].includes(c.status);
const iso = d => new Date(d).toISOString();

function clause(id) {
  const t = {
    '2.1': `Only drivers delivering by ${SOP.eligibleVehicles.join(' or ').toLowerCase()} can claim parking fees.`,
    '2.2': `A claim must be opened within ${SOP.filingWindowHours} hours of delivery.`,
    '3.1': 'Proof of payment is required. A photo of the car park receipt is preferred.',
    '3.2': 'Without a receipt photo, accept a Parking.sg session screenshot, a card or NETS transaction showing the car park name, or the operator\'s e-receipt.',
    '3.3': 'The car park name, time and amount must be readable.',
    '4.1': `The car park must be within ${SOP.locationRadiusM} m of the order's pickup or drop-off.`,
    '4.2': `The parking session must overlap the time from arriving at pickup to delivering, give or take ${SOP.timeGraceMin} minutes.`,
    '4.3': `A session up to ${SOP.ambiguousGapMin} minutes outside that window needs an agent's judgement.`,
    '5.1': `The assistant can approve up to ${money(SOP.autoApproveLimit)} per order. Higher amounts need an agent.`,
    '6.1': 'Each order can have one parking claim, and each receipt can be used once.',
    '7.1': 'Contested decisions and unclear cases go to a support agent with full context.',
    '7.2': 'Once a claim is with a support agent, new proof goes to the agent, not the automatic check.',
  };
  return t[id];
}

function logEvent(claim, actor, action, detail = '') {
  claim.events.push({ at: iso(now()), actor, action, detail });
}

function notify(title, body, claimId, link = 'claim', from = null) {
  const n = { id: 'n' + Date.now() + Math.random(), at: iso(now()), title, body, claimId, link, read: false, from };
  store.notifications.unshift(n);
  if (typeof showPush === 'function') showPush(n);
  return n;
}

/* Proof deadline. Prototype assumption: proof must arrive within the same window as opening the claim. */
function proofDeadline(claim) { return new Date(new Date(orderById(claim.orderId).delivered).getTime() + SOP.filingWindowHours * 36e5); }

/* How far a parking session is from the actual pickup arrival or delivery time (no grace), for plain-language reasons. */
function sessionGap(f, order) {
  const start = new Date(f.entry || f.exit), end = new Date(f.exit || f.entry);
  if (start > new Date(order.delivered)) return { after: true, mins: Math.round((start - new Date(order.delivered)) / 6e4) };
  if (end < new Date(order.arrivedPickup)) return { after: false, mins: Math.round((new Date(order.arrivedPickup) - end) / 6e4) };
  return { after: null, mins: 0 };
}

/* D5: quick checks shown on the upload screen before the driver sends anything. */
function precheck(claim, ev) {
  if (!ev || !ev.fields) return null;
  if (ev.legibility < SOP.minLegibility) return { type: 'unreadable' };
  const o = orderById(claim.orderId), f = ev.fields;
  if (!f.place) return null;
  const t = timingFit(f, o);
  if (locationFit(f, o).ok && (t.ok || t.borderline)) return null;
  const match = ORDERS.find(x => x.id !== o.id && locationFit(f, x).ok && timingFit(f, x).ok);
  const mc = match && claimForOrder(match.id);
  return { type: 'mismatch', matchOrder: match || null, matchClaim: mc && isOpen(mc) ? mc : null };
}

/* ---------- Preliminary eligibility (on the call, before a claim exists) ---------- */
function checkEligibility(order) {
  const hours = (now() - new Date(order.delivered)) / 36e5;
  const existing = claimForOrder(order.id);
  const checks = [
    { label: 'Order completed', status: 'pass', detail: `Delivered ${fmtTime(order.delivered)}` },
    { label: 'Vehicle can claim parking', status: SOP.eligibleVehicles.includes(DRIVER.vehicle.type) ? 'pass' : 'fail', detail: `${DRIVER.vehicle.type}, ${DRIVER.vehicle.plate}`, sop: '2.1' },
    { label: `Within ${SOP.filingWindowHours} h of delivery`, status: hours <= SOP.filingWindowHours ? 'pass' : 'fail', detail: `${Math.floor(hours)} h ago`, sop: '2.2' },
    { label: 'No claim for this order yet', status: existing ? 'fail' : 'pass', detail: existing ? existing.id : 'None found', sop: '6.1' },
  ];
  return { ok: checks.every(c => c.status === 'pass'), checks, existing };
}

function createClaim(order, channel) {
  const claim = {
    id: 'PK-' + store.nextId++, orderId: order.id, status: 'Created', amount: null, channel,
    createdAt: iso(now()), evidence: [], decision: null, payout: null, transcript: [],
    escalation: null, contested: false, csat: null, pendingMismatch: null, infoRequest: null, events: [],
  };
  store.claims.unshift(claim);
  logEvent(claim, 'AI assistant', 'Claim created', `Order ${order.id}, ${channel.toLowerCase()} call`);
  return claim;
}

function sendUploadLink(claim) {
  claim.status = 'Awaiting Evidence';
  const order = orderById(claim.orderId);
  logEvent(claim, 'System', 'Upload link sent', `grab://support/claims/${claim.id}/evidence`);
  const due = proofDeadline(claim);
  notify('Add your parking receipt', `${order.merchant}, ${order.pickup.name}. Add it by ${due.toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Singapore' })}, ${fmtTime(due)}.`, claim.id, 'evidence');
}

/* ---------- SOP evaluation ---------- */
function distanceM(a, b) {
  const R = 6371000, toR = x => x * Math.PI / 180;
  const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function locationFit(f, order) {
  const d = Math.min(distanceM(f.place, order.pickup), distanceM(f.place, order.dropoff));
  return { d: Math.round(d), ok: d <= SOP.locationRadiusM };
}

function timingFit(f, order) {
  const ws = new Date(order.arrivedPickup).getTime() - SOP.timeGraceMin * 6e4;
  const we = new Date(order.delivered).getTime() + SOP.timeGraceMin * 6e4;
  const ss = new Date(f.entry || f.exit).getTime();
  const se = new Date(f.exit || f.entry).getTime();
  const gap = Math.max(0, ws - se, ss - we) / 6e4;
  return { gap: Math.round(gap), ok: gap === 0, borderline: gap > 0 && gap <= SOP.ambiguousGapMin };
}

function evaluate(claim, ev) {
  const order = orderById(claim.orderId);
  const f = ev.fields;
  const checks = [];
  const add = (label, status, detail, sop) => checks.push({ label, status, detail, sop });
  const result = o => ({ ...o, checks, evidenceId: ev.uid });

  // §6.1 the same receipt can't pay twice
  const counts = e => [null, undefined, 'approve', 'escalate', 'decline'].includes(e.ruling);
  const reused = f.ref && store.claims.find(c => c.id !== claim.id && c.evidence.some(e => counts(e) && e.fields.ref === f.ref));
  add('Receipt not used before', reused ? 'fail' : 'pass', reused ? `Already used on ${reused.id}` : f.ref || 'No reference', '6.1');
  if (reused) return result({ outcome: 'duplicate', duplicateOf: reused.id, sop: ['6.1'] });

  // §3.1 / §3.2 accepted proof
  const accepted = SOP.primaryEvidence.includes(ev.type) || SOP.alternativeEvidence.includes(ev.type);
  add('Accepted type of proof', accepted ? 'pass' : 'fail', EVIDENCE_TYPES[ev.type].label, EVIDENCE_TYPES[ev.type].primary ? '3.1' : '3.2');
  if (!accepted) return result({ outcome: 'request_info', need: 'type', sop: ['3.2'] });

  // §3.3 readable
  const legible = ev.legibility >= SOP.minLegibility;
  add('Name, time and amount readable', legible ? 'pass' : 'fail', `Read confidence ${Math.round(ev.legibility * 100)}%`, '3.3');
  if (!legible) return result({ outcome: 'request_info', need: 'legibility', sop: ['3.3'] });

  // §4.1 location
  const loc = locationFit(f, order);
  add(`Within ${SOP.locationRadiusM} m of pickup or drop-off`, loc.ok ? 'pass' : 'fail', `${f.carPark}, ${loc.d >= 1000 ? (loc.d / 1000).toFixed(1) + ' km' : loc.d + ' m'} away`, '4.1');
  if (!loc.ok) {
    // AC-12: does it fit another order that has an open claim?
    const match = ORDERS.find(o => o.id !== order.id && locationFit(f, o).ok && timingFit(f, o).ok);
    const matchClaim = match && claimForOrder(match.id);
    if (matchClaim && isOpen(matchClaim)) return result({ outcome: 'mismatch', matchOrderId: match.id, matchClaimId: matchClaim.id, sop: ['4.1'] });
    return result({ outcome: 'decline', failed: 'location', sop: ['4.1'] });
  }

  // §4.2 / §4.3 timing
  const t = timingFit(f, order);
  const session = f.entry ? `${fmtTime(f.entry)} to ${fmtTime(f.exit)}` : `paid ${fmtTime(f.exit)}`;
  add('Parked during pickup or drop-off', t.ok ? 'pass' : t.borderline ? 'warn' : 'fail', t.ok ? session : `${session}, ${t.gap} min past the ${SOP.timeGraceMin}-min leeway`, t.borderline ? '4.3' : '4.2');
  if (!t.ok && !t.borderline) return result({ outcome: 'decline', failed: 'timing', gap: t.gap, sop: ['4.2'] });

  // §2.2 filing window
  const hrs = (new Date(claim.createdAt) - new Date(order.delivered)) / 36e5;
  add(`Claim opened within ${SOP.filingWindowHours} h`, hrs <= SOP.filingWindowHours ? 'pass' : 'fail', `${Math.max(0, Math.round(hrs))} h after delivery`, '2.2');
  if (hrs > SOP.filingWindowHours) return result({ outcome: 'decline', failed: 'filing', sop: ['2.2'] });

  // §5.1 amount limit
  const within = f.amount <= SOP.autoApproveLimit;
  add(`Amount within ${money(SOP.autoApproveLimit)}`, within ? 'pass' : 'warn', money(f.amount), '5.1');

  if (t.borderline) return result({ outcome: 'escalate', why: 'timing', gap: t.gap, sop: ['4.3'] });
  if (!within) return result({ outcome: 'escalate', why: 'limit', sop: ['5.1'] });
  return result({ outcome: 'approve', amount: f.amount, sop: ['4.1', '4.2', '5.1'] });
}

/* ---------- Applying decisions ---------- */
let evidenceSeq = 0;
function attachEvidence(claim, ev, by = 'Driver') {
  const item = { ...ev, uid: ev.uid || `${ev.id}-${++evidenceSeq}`, submittedAt: iso(now()), ruling: null };
  claim.evidence.push(item);
  claim.status = 'Under Evaluation';
  logEvent(claim, by, 'Evidence submitted', `${EVIDENCE_TYPES[ev.type].label}${ev.fields.ref ? ', ' + ev.fields.ref : ''}`);
  return item;
}

function applyResult(claim, res, item) {
  item.ruling = res.outcome;
  item.checks = res.checks;
  const order = orderById(claim.orderId);
  switch (res.outcome) {
    case 'approve':
      if (!(res.amount > 0) || res.amount > SOP.autoApproveLimit) {   // backend guard: the assistant can't exceed its limit
        claim.amount = item.fields.amount;
        logEvent(claim, 'System', 'Assistant approval refused', `${money(res.amount)} is above the ${money(SOP.autoApproveLimit)} limit`);
        escalate(claim, 'limit');
        break;
      }
      claim.amount = res.amount;
      claim.decision = { outcome: 'approve', by: 'AI assistant', at: iso(now()), reason: 'Proof matches the order\'s location and time, and the amount is within the limit.', sop: res.sop };
      claim.status = 'Approved';
      logEvent(claim, 'AI assistant', 'Approved', `SOP v${SOP.version} §${res.sop.join(' §')} passed, ${money(res.amount)}`);
      startPayout(claim);
      break;
    case 'decline': {
      const f = item.fields;
      const after = new Date(f.entry || f.exit) > new Date(order.delivered);
      const mins = Math.round(Math.abs(after ? new Date(f.entry || f.exit) - new Date(order.delivered) : new Date(order.arrivedPickup) - new Date(f.exit || f.entry)) / 6e4);
      const reason = res.failed === 'timing'
        ? (after
          ? `The parking session started at ${fmtTime(f.entry || f.exit)}, ${mins} minutes after you delivered the order at ${fmtTime(order.delivered)}.`
          : `The parking session ended at ${fmtTime(f.exit || f.entry)}, ${mins} minutes before you arrived for pickup at ${fmtTime(order.arrivedPickup)}.`)
        : res.failed === 'location'
          ? `${f.carPark} is not within ${SOP.locationRadiusM} m of the pickup or drop-off for this order.`
          : `The claim was opened more than ${SOP.filingWindowHours} hours after delivery.`;
      const g = res.failed === 'timing' ? sessionGap(f, order) : null;
      const spoken = res.failed === 'timing'
        ? (g.after ? `You parked ${g.mins} minutes after delivering the order.` : `Your parking ended ${g.mins} minutes before you reached the pickup.`)
        : res.failed === 'location' ? 'That car park is too far from the pickup and drop-off.' : `The claim was opened more than ${SOP.filingWindowHours} hours after delivery.`;
      claim.decision = { outcome: 'decline', by: 'AI assistant', at: iso(now()), reason, spoken, sop: res.sop };
      claim.amount = f.amount;
      claim.status = 'Declined';
      logEvent(claim, 'AI assistant', 'Declined', `SOP v${SOP.version} §${res.sop[0]}: ${reason}`);
      break;
    }
    case 'request_info':
      claim.status = 'Awaiting Evidence';
      claim.infoRequest = res.need === 'legibility' ? 'Retake the receipt photo in good light with the whole receipt in frame.' : 'Upload an accepted type of proof.';
      logEvent(claim, 'AI assistant', 'More information requested', claim.infoRequest);
      break;
    case 'mismatch':
      claim.status = 'Awaiting Evidence';
      claim.pendingMismatch = { evidenceUid: item.uid, toClaimId: res.matchClaimId, toOrderId: res.matchOrderId };
      logEvent(claim, 'AI assistant', 'Possible wrong claim', `Evidence ${item.fields.ref} matches ${res.matchOrderId} (claim ${res.matchClaimId}). Asked driver to confirm before moving.`);
      break;
    case 'duplicate':
      claim.status = 'Awaiting Evidence';
      logEvent(claim, 'AI assistant', 'Duplicate receipt blocked', `${item.fields.ref} already used on ${res.duplicateOf}. No payment made.`);
      break;
    case 'escalate':
      claim.amount = item.fields.amount;
      escalate(claim, res.why === 'limit' ? 'limit' : 'timing');
      break;
  }
  changed();
}

/* Reason and recommended next action for the agent (Section 8), built from the actual checks (A4). */
function latestChecked(claim) { return [...claim.evidence].reverse().find(e => e.checks); }
function escalationText(claim, type, extra) {
  const o = orderById(claim.orderId);
  const ev = latestChecked(claim) || claim.evidence[claim.evidence.length - 1];
  const f = ev && ev.fields;
  const amt = money(claim.amount);
  const notes = o.notes.length ? `Merchant note: ${o.notes.join(' ')}` : 'No merchant delay is logged for this order.';
  const overAgent = claim.amount > AGENT.approvalLimit;
  const stay = f && f.entry && f.exit ? Math.round((new Date(f.exit) - new Date(f.entry)) / 6e4) : null;
  switch (type) {
    case 'limit': return { sop: '5.1',
      reason: `Amount ${amt} is above the ${money(SOP.autoApproveLimit)} the assistant can approve. Location and timing pass.`,
      recommended: overAgent ? `${amt} is above your ${money(AGENT.approvalLimit)} limit. Refer it to a supervisor.`
        : `${stay ? `The driver parked for ${stay} min. ` : ''}${notes} ${o.notes.length ? `If the delay explains the stay, approve ${amt}.` : 'Check the stay length is reasonable before approving.'}` };
    case 'timing': {
      const g = f ? sessionGap(f, o) : { after: null, mins: 0 };
      return { sop: '4.3',
        reason: g.after === true ? `Parking started ${g.mins} min after delivery, just outside the window.` : g.after === false ? `Parking ended ${g.mins} min before pickup arrival, just outside the window.` : 'Parking is just outside the pickup and delivery window.',
        recommended: g.after === true ? `A session after delivery needs a reason from the driver; waiting at pickup can't explain it. ${notes}`
          : `Waiting before pickup can explain this. ${notes} Approve if the timeline supports it.` };
    }
    case 'contest': {
      const noProof = claim.amount == null;
      return { sop: '7.1', reason: `Driver contested the assistant's decline: ${claim.decision ? claim.decision.reason : ''}`.trim(),
        recommended: noProof ? 'The driver already said they have no proof of payment. Uphold the decline unless they can send some: use Request more info.'
          : `No policy rule covers the driver's reason, so this is your judgement. ${notes} If you overturn it, say why in your note.` };
    }
    case 'mismatch': {
      const mo = extra.matchOrderId && orderById(extra.matchOrderId), mc = extra.matchClaimId && claimById(extra.matchClaimId);
      return { sop: '4.1', reason: `Driver says a receipt that matches another order belongs to this claim${mo ? ` (it matches ${mo.merchant}, ${mo.id}${mc ? `, claim ${mc.id}, ${mc.status.toLowerCase()}` : ''})` : ''}.`,
        recommended: `Ask for the receipt from ${o.pickup.name} with Request more info. Don't approve this receipt for this order.` };
    }
    case 'more_info': {
      const fails = ev && ev.checks ? ev.checks.filter(c => c.status !== 'pass') : [];
      return { sop: '7.2', reason: 'The driver sent new proof after an agent was involved.',
        recommended: !ev ? 'Review the claim.' : fails.length ? `New proof: ${f.carPark}, ${money(f.amount)}. Automatic checks flag: ${fails.map(c => `${c.label.toLowerCase()} (${c.detail})`).join('; ')}. You decide.`
          : `New proof: ${f.carPark}, ${money(f.amount)}. All automatic checks pass. You decide.` };
    }
    case 'correction': {
      const c = extra.correction || {};
      return { sop: '3.3', reason: `The driver says the assistant misread the ${c.field}.`,
        recommended: `Driver says the ${c.field} is "${c.value}"; the assistant read "${c.read}". Check the photo, then decide.` };
    }
    case 'duplicate': return { sop: '6.1', reason: 'Driver reports a second parking fee on an order that already has a paid claim.',
      recommended: 'One claim per order. Decline unless the driver shows a second, separate parking session for this order.' };
  }
}
function escalate(claim, type, extra = {}) {
  const keep = claim.escalation ? { driverStatement: claim.escalation.driverStatement, previousType: claim.escalation.type !== type ? claim.escalation.type : claim.escalation.previousType } : {};
  const t = escalationText(claim, type, extra);
  claim.escalation = { type, ...keep, ...t, at: iso(now()), ...extra, resolvedAt: null, referred: null };
  claim.status = 'Under Human Review';
  logEvent(claim, 'AI assistant', 'Sent to human review', `${t.reason} (SOP §${t.sop})`);
}

/* A1 / D6: once an agent is involved, or the driver corrects what was read, new proof goes to an agent.
   The automatic checks still run, but only as information for the agent. */
function routeToAgent(claim, item, type = 'more_info', extra = {}) {
  const res = evaluate(claim, item);
  item.checks = res.checks; item.ruling = 'escalate'; item.aiSuggestion = res.outcome;
  if (item.fields.amount != null && res.outcome !== 'duplicate') claim.amount = type === 'correction' && extra.correction && extra.correction.field === 'amount' && Number(extra.correction.value) > 0 ? Number(extra.correction.value) : item.fields.amount;
  claim.infoRequest = null;
  claim.decision = null;
  escalate(claim, type, extra);
  changed();
  return { outcome: 'agent_review', checks: res.checks, aiSuggestion: res.outcome };
}

/* The one entry point for new proof: an escalated claim never goes back to the automatic decision. */
function decideProof(claim, item) {
  if (item.correction) return routeToAgent(claim, item, 'correction', { correction: item.correction });
  if (claim.escalation) return routeToAgent(claim, item, 'more_info');
  const res = evaluate(claim, item);
  applyResult(claim, res, item);
  return res;
}

/* D4: driver will look for proof later. The claim stays open until the deadline, with a reminder. */
function scheduleProofReminder(claim) {
  const due = proofDeadline(claim);
  claim.reminderAt = iso(new Date(due.getTime() - 24 * 36e5));
  logEvent(claim, 'Driver', 'Will send proof later', `Deadline ${fmtStamp(due)}`);
  logEvent(claim, 'System', 'Reminder scheduled', fmtStamp(claim.reminderAt));
  changed();
}

function reassociate(fromClaim, confirm) {
  const pm = fromClaim.pendingMismatch;
  if (!pm) return null;
  fromClaim.pendingMismatch = null;
  const item = fromClaim.evidence.find(e => e.uid === pm.evidenceUid);
  if (!confirm) {
    logEvent(fromClaim, 'Driver', 'Kept evidence on this claim', 'Driver said the receipt belongs to this order');
    return { kept: true, item, pm };
  }
  const to = claimById(pm.toClaimId);
  if (!to || !isOpen(to)) {
    // The other claim was decided meanwhile. Moving proof into it could overwrite a decision or a payment.
    if (item) item.ruling = 'mismatch';
    logEvent(fromClaim, 'System', 'Move refused', `${pm.toClaimId} is ${to ? to.status.toLowerCase() : 'missing'}, so the proof stays here and is not accepted`);
    return { refused: true, to, item };
  }
  fromClaim.evidence = fromClaim.evidence.filter(e => e.uid !== pm.evidenceUid);
  logEvent(fromClaim, 'Driver', 'Confirmed move of evidence', `${item.fields.ref} moved to ${to.id}`);
  const moved = attachEvidence(to, { ...item, uid: undefined }, 'System');
  logEvent(to, 'System', 'Evidence moved in', `From ${fromClaim.id} after driver confirmed`);
  const res = evaluate(to, moved);
  applyResult(to, res, moved);
  return { kept: false, to, res };
}

/* FR-11 + idempotency: one payout per claim, ever. */
function startPayout(claim) {
  const key = `${claim.id}:${claim.orderId}`;
  if (store.payouts[key]) {
    const p = store.payouts[key];
    claim.payout = p;
    claim.status = p.status === 'Credited' ? 'Reimbursed' : 'Payment Pending';
    logEvent(claim, 'System', 'Duplicate payout blocked', `Idempotency key ${key} already used`);
    return;
  }
  store.payouts[key] = { key, amount: claim.amount, status: 'Pending', at: iso(now()) };
  claim.payout = store.payouts[key];
  claim.status = 'Payment Pending';
  logEvent(claim, 'System', 'Payout requested', `Idempotency key ${key}, ${money(claim.amount)}`);
  later(() => {
    claim.payout.status = 'Credited';
    claim.payout.at = iso(now());
    claim.status = 'Reimbursed';
    logEvent(claim, 'System', 'Payout credited', `${money(claim.amount)} to ${DRIVER.wallet}`);
    notify(`${money(claim.amount)} parking fee paid`, `Your ${orderById(claim.orderId).merchant} claim is paid to your ${DRIVER.wallet}.`, claim.id);
    changed();
  }, 2600);
}

/* ---------- Agent actions (Section 8) ---------- */
function agentDecide(claim, action, note) {
  const by = `Agent ${AGENT.name}`;
  const refuse = error => { logEvent(claim, by, 'Action refused', error); changed(); return { ok: false, error }; };
  if (!claim || claim.status !== 'Under Human Review') return claim ? refuse(`Only claims under human review can be decided here (this one is ${claim.status.toLowerCase()}).`) : { ok: false, error: 'Claim not found.' };
  if (action === 'approve' && !(claim.amount > 0)) return refuse('There is no validated amount to approve.');
  if (action === 'approve' && claim.amount > AGENT.approvalLimit) return refuse(`${money(claim.amount)} is above your approval limit of ${money(AGENT.approvalLimit)}. Refer it to a supervisor.`);
  const latest = latestChecked(claim);
  if (action === 'approve' && latest && latest.checks.some(c => c.sop === '6.1' && c.status === 'fail')) return refuse('This receipt is already used on another claim, so it can\'t be paid again.');
  if (action === 'refer' && claim.escalation && claim.escalation.referred) return refuse('Already referred to a supervisor.');
  if (action !== 'refer' && !(note && note.trim())) return refuse({ approve: 'Add why you\'re approving. It\'s recorded and read to the driver.', decline: 'A decline needs a reason the driver will see.', info: 'Say what you need from the driver.' }[action]);
  // A3: record which automatic checks or decisions this agent decision overrides.
  const overridden = [...new Set([...(latest ? latest.checks.filter(c => c.status !== 'pass').map(c => c.sop) : []), ...(claim.events.some(e => e.actor === 'AI assistant' && e.action === 'Declined') ? [claim.events.filter(e => e.actor === 'AI assistant' && e.action === 'Declined').pop().detail.match(/§([\d.]+)/)?.[1]].filter(Boolean) : [])])];
  if (action === 'refer') {
    claim.escalation.referred = { to: 'Supervisor', by, at: iso(now()), note: note || '' };
    logEvent(claim, by, 'Referred to supervisor', `${money(claim.amount)} is above the agent limit. ${note || ''}`.trim());
    notify('Your claim needs a senior reviewer', `Your parking claim for ${orderById(claim.orderId).merchant} is with a senior reviewer. We'll tell you the decision here.`, claim.id, 'claim', 'agent');
    changed();
    return { ok: true };
  }
  if (action === 'approve') {
    claim.decision = { outcome: 'approve', by, at: iso(now()), reason: note, sop: [claim.escalation?.sop || '7.1'], overrides: overridden };
    claim.status = 'Approved';
    logEvent(claim, by, 'Approved', `${money(claim.amount)}. ${note}${overridden.length ? ` Overrides §${overridden.join(', §')}.` : ''}`);
    startPayout(claim);
    notify('Your claim was approved', `Your ${orderById(claim.orderId).merchant} claim: ${money(claim.amount)} is on its way to your ${DRIVER.wallet}. ${note}`, claim.id, 'claim', 'agent');
  } else if (action === 'decline') {
    claim.decision = { outcome: 'decline', by, at: iso(now()), reason: note, spoken: note, sop: [claim.escalation?.sop || '7.1'], final: true };
    claim.status = 'Declined';
    logEvent(claim, by, 'Declined after review', note);
    notify('Decision on your claim', `Your ${orderById(claim.orderId).merchant} claim was declined after review: ${note}`, claim.id, 'claim', 'agent');
  } else {
    claim.status = 'Awaiting Evidence';
    claim.decision = null;     // the earlier decision is superseded; it stays in the audit log
    claim.infoRequest = note;
    logEvent(claim, by, 'More information requested', note);
    notify('Support needs one more thing', `Your ${orderById(claim.orderId).merchant} claim: ${note}`, claim.id, 'evidence', 'agent');
  }
  claim.escalation.resolvedAt = iso(now());
  changed();
  return { ok: true };
}

/* Policy edits: validated, and each change bumps the version recorded on decisions. */
const SOP_LIMITS = { autoApproveLimit: [0, 1000], filingWindowHours: [1, 720], locationRadiusM: [0, 5000], timeGraceMin: [0, 120], ambiguousGapMin: [0, 240], minLegibility: [0, 1] };
let sopEdits = 0;
function setSopValue(key, value, role) {
  if (role !== 'policy_owner') return { ok: false, error: 'Only the policy owner can change policy values.' };
  const lim = SOP_LIMITS[key];
  if (!lim) return { ok: false, error: 'Unknown setting.' };
  if (!Number.isFinite(value) || value < lim[0] || value > lim[1]) return { ok: false, error: `Enter a number from ${lim[0]} to ${lim[1]}.` };
  const old = SOP[key];
  if (old === value) return { ok: true, unchanged: true };
  SOP[key] = value;
  SOP.version = `${SOP_DEFAULTS.version}.${++sopEdits}`;
  return { ok: true, old, version: SOP.version };
}

/* ---------- Formatting ---------- */
function money(n) { return n == null ? '—' : 'S$' + Number(n).toFixed(2); }
function fmtTime(d) {
  return new Date(d).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Singapore' }).replace(' ', '\u202f').toLowerCase();
}
function fmtDay(d) {
  const day = new Date(d).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', timeZone: 'Asia/Singapore' });
  const today = now().toLocaleDateString('en-SG', { day: 'numeric', month: 'short', timeZone: 'Asia/Singapore' });
  return day === today ? 'Today' : day === '20 Dec' ? 'Yesterday' : day;
}
function fmtStamp(d) { return `${fmtDay(d)}, ${fmtTime(d)}`; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
