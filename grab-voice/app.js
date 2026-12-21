/* UI: driver app (with simulated voice call) and agent console. */

const ui = {
  view: 'driver',                  // phone-width toggle
  screen: 'home', orderId: null, claimId: null, back: [],
  sheet: null,                     // {type:'help'|'upload', ...}
  call: null,
  push: null,
  scenario: '',
  agent: { tab: 'cases', caseId: null, note: '', say: '' },
  muted: false, speaker: false,
};
const $ = s => document.querySelector(s);

/* ---------- Icons ---------- */
const I = {
  history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20M16 15h2"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M9 6l6 6-6 6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>',
  micOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2l20 20M9 9v1a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.9-.7M17 16.9A7 7 0 0 1 5 10M19 10a7 7 0 0 1-.1 1.2M12 17v5"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
  hang: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.7 13.3a16 16 0 0 0 3.4 2.6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 4.2 2 2 0 0 1 5 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.4 2.1L9 9.8M22 2L2 22"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  claims: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h3"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M12 6v7M12 18h.01"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  wave: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/></svg>',
};

/* ---------- Small helpers ---------- */
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2800);
}
const initials = s => s.split(/\s+/).filter(w => /^[A-Z]/.test(w)).slice(0, 2).map(w => w[0]).join('');
const spacedId = id => id.replace('PK-', 'P K ').replace(/(\d)(?=\d)/g, '$1 ');
function statusChip(s) {
  const c = { 'Created': 'grey', 'Awaiting Evidence': 'amber', 'Under Evaluation': 'blue', 'Approved': 'green', 'Payment Pending': 'blue', 'Reimbursed': 'green', 'Declined': 'red', 'Under Human Review': 'amber' }[s] || 'grey';
  return `<span class="chip ${c}">${esc(s)}</span>`;
}
const spoken = name => name === name.toUpperCase() ? name.toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase()) : name;
function sessionText(f) { return f.entry ? `${fmtTime(f.entry)} to ${fmtTime(f.exit)}` : f.exit ? `paid at ${fmtTime(f.exit)}` : 'time unreadable'; }
function evHTML(ev) {
  const f = ev.fields;
  if (ev.imgUrl) return `<div class="ev photo" style="background-image:url('${ev.imgUrl}')"></div>`;
  if (ev.type === 'parkingsg') return `<div class="ev parkingsg"><div class="bar">Parking.sg</div>Session ended<br>${esc(f.carPark)}<br>${esc(sessionText(f))}<div class="big">${money(f.amount)}</div></div>`;
  if (ev.type === 'card') return `<div class="ev card"><div class="bar">Card transactions</div>${fmtDay(f.exit)}<br><b>${esc(f.carPark)}</b><br>${fmtTime(f.exit)}<div class="big">-${money(f.amount)}</div></div>`;
  const blur = ev.legibility < 0.6;
  const d = x => x ? new Date(x).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Singapore' }) : '--:--';
  return `<div class="ev receipt${blur ? ' blur' : ''}"><div class="paper"><b>${esc(f.carPark)}</b>IN&nbsp; ${d(f.entry || '2026-12-21T12:38:00+08:00')}<br>OUT ${d(f.exit || '2026-12-21T13:16:00+08:00')}<br>PAID ${money(f.amount ?? 2.4)}<br>${esc(f.ref || 'CP-118204')}</div></div>`;
}
function checksHTML(checks, title) {
  return `<div class="checks">${title ? `<div class="h"><span>${esc(title)}</span><span class="faint">SOP v${SOP.version}</span></div>` : ''}${checks.map(c => `
    <div class="check ${c.status}"><span class="ic">${c.status === 'pass' ? I.check : c.status === 'fail' ? I.x : I.warn}</span>
    <div><div>${esc(c.label)}</div><div class="d">${esc(c.detail || '')}</div></div>${c.sop ? `<span class="sop">§${c.sop}</span>` : ''}</div>`).join('')}</div>`;
}

/* ====================================================================
   Rendering: everything re-renders from state; scroll and focus are kept.
   ==================================================================== */
function keepState(root, fn) {
  const scrolls = [...root.querySelectorAll('[data-keep]')].map(el => [el.dataset.keep, el.scrollTop]);
  const a = document.activeElement;
  const focusId = a && root.contains(a) && a.id ? [a.id, a.selectionStart, a.selectionEnd] : null;
  fn();
  scrolls.forEach(([k, t]) => { const el = root.querySelector(`[data-keep="${k}"]`); if (el) el.scrollTop = t; });
  root.querySelectorAll('[data-bottom]').forEach(el => { el.scrollTop = el.scrollHeight; });
  if (focusId) { const el = document.getElementById(focusId[0]); if (el) { el.focus(); try { el.setSelectionRange(focusId[1], focusId[2]); } catch (e) {} } }
}
function renderAll() { renderDemoBar(); renderDriver(); renderAgent(); }
onStoreChange = renderAll;

/* ---------- Demo bar ---------- */
function renderDemoBar() {
  const bar = $('#demo-bar');
  const live = ui.call && ['live', 'transferring', 'agent'].includes(ui.call.phase);
  const sc = SCENARIOS.find(s => s.id === ui.scenario);
  const ringing = store.transfers.some(t => t.status === 'ringing');
  keepState(bar, () => {
    bar.innerHTML = `
      <div class="demo-title">Parking fee claims by voice <span class="tag">Interview prototype, mock data, not affiliated with Grab</span></div>
      <div class="view-switch" role="group" aria-label="Show">
        <button data-act="view" data-v="driver" aria-pressed="${ui.view === 'driver'}">Driver app</button>
        <button data-act="view" data-v="agent" aria-pressed="${ui.view === 'agent'}">Agent console${ringing ? ' (1)' : ''}</button>
      </div>
      <label class="sr" for="scenario">Demo scenario</label>
      <select id="scenario" data-change="scenario">
        <option value="">Choose a demo scenario</option>
        ${SCENARIOS.map((s, i) => `<option value="${s.id}" ${s.id === ui.scenario ? 'selected' : ''}>${i + 1}. ${esc(s.title)}</option>`).join('')}
      </select>
      <label class="sr" for="voice-mode">Voice</label>
      <select id="voice-mode" data-change="voice" title="How the call sounds">
        <option value="mic" ${Voice.S.mode === 'mic' ? 'selected' : ''} ${Voice.canListen() ? '' : 'disabled'}>Voice: driver speaks (microphone)${Voice.canListen() ? '' : ', not supported here'}</option>
        <option value="sim" ${Voice.S.mode === 'sim' ? 'selected' : ''}>Voice: simulated driver</option>
        <option value="off" ${Voice.S.mode === 'off' ? 'selected' : ''}>Voice off (tap only)</option>
      </select>
      <button class="btn btn-warn" data-act="drop" ${live ? '' : 'disabled'} title="Cut the call as if the network dropped"><span class="long">Simulate call drop</span><span class="short">Drop call</span></button>
      <button class="btn btn-ghost" data-act="reset"><span class="long">Reset demo</span><span class="short">Reset</span></button>
      ${sc ? `<div class="guide"><div class="g-head"><b>${SCENARIOS.indexOf(sc) + 1}. ${esc(sc.title)}</b><span>Covers ${esc(sc.covers)}</span></div><ol>${sc.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <button class="btn btn-primary" data-act="scenario-go" title="Resets the demo data and opens the order">Start scenario</button></div>` : ''}`;
  });
  document.documentElement.style.setProperty('--bar-h', bar.offsetHeight + 'px');
}

/* ---------- Driver app ---------- */
// Entrance animations play only the first time an overlay is drawn, not on every re-render.
const seen = { call: null, sheet: null, push: null, pin: null };
const enter = (k, obj) => { const fresh = obj !== seen[k]; seen[k] = obj; return fresh ? ' enter' : ''; };
function renderDriver() {
  const root = $('#phone-screen');
  keepState(root, () => {
    let h = screenHTML();
    const c = ui.call;
    if (c && !c.minimized) h += callHTML().replace('class="call"', `class="call${enter('call', c)}"`);
    if (ui.sheet) h += sheetHTML().replace('class="scrim"', `class="scrim${enter('sheet', ui.sheet)}"`);
    if (c && c.minimized) { seen.call = null; h += `<button class="call-mini${c.channel === 'Phone' ? ' on-phone' : ''}" data-act="mini-return">${c.channel === 'Phone' ? 'Phone call' : 'Support Assistant call'}, tap to return</button>`; }
    if (ui.dialer && !c) h += dialerHTML();
    if (!ui.sheet) seen.sheet = null;
    // On a phone call the driver is outside the app, so the upload link waits as a notification pinned over the call.
    const pin = c && c.channel === 'Phone' && c.waitEvidence && !c.minimized ? claimById(c.waitEvidence.claimId) : null;
    if (pin) h += `<button class="push pinned${enter('pin', c.waitEvidence)}" data-act="push-pin"><span class="app">Grab</span><span><div class="t">Add your parking receipt</div><div class="b">${esc(merchantOf(pin))} claim. You're still on the call.</div></span></button>`;
    else seen.pin = null;
    if (ui.push && !pin) h += `<button class="push${enter('push', ui.push)}" data-act="push-open"><span class="app">Grab</span><span><div class="t">${esc(ui.push.title)}</div><div class="b">${esc(ui.push.body)}</div></span></button>`;
    root.innerHTML = h;
  });
}

function statusbar() { return `<div class="statusbar"><span class="num">${fmtTime(now()).replace(/\s?[ap]m/, '')}</span><span>5G</span></div>`; }
/* Grab-style tabs: Home, History, Wallet, Account. Notifications sit on a bell on Home. */
const TAB_OF = { home: 'home', inbox: 'home', history: 'history', order: 'history', wallet: 'wallet', account: 'account', helpcentre: 'account', claims: 'account', claim: 'account' };
function bottomNav() {
  const cur = TAB_OF[ui.screen] || 'home';
  const b = (s, icon, label) => `<button data-act="nav" data-s="${s}" ${cur === s ? 'aria-current="page"' : ''}>${icon}${label}</button>`;
  return `<nav class="bottom-nav">${b('home', I.home, 'Home')}${b('history', I.history, 'History')}${b('wallet', I.wallet, 'Wallet')}${b('account', I.user, 'Account')}</nav>`;
}
function head(title, back = true, right = '') {
  return `<div class="app-head">${back ? `<button class="icon-btn" data-act="back" aria-label="Back">${I.back}</button>` : ''}<h1>${esc(title)}</h1>${right}</div>`;
}
function bell() {
  const unread = store.notifications.filter(n => !n.read).length;
  return `<button class="icon-btn bell" data-act="nav" data-s="inbox" aria-label="Notifications${unread ? `, ${unread} unread` : ''}">${I.inbox}${unread ? `<span class="badge">${unread}</span>` : ''}</button>`;
}
const listenBtn = text => `<button class="listen-btn" data-act="listen" data-text="${esc(text)}">${I.speaker.replace('<svg', '<svg width="14" height="14"')} Listen</button>`;

const DRIVER_STATUS = {
  'Created': ['Opened', 'grey'], 'Awaiting Evidence': ['Waiting for your receipt', 'amber'], 'Under Evaluation': ['Checking your receipt', 'blue'],
  'Approved': ['Approved', 'green'], 'Payment Pending': ['Approved, payment on the way', 'green'], 'Reimbursed': ['Paid', 'green'],
  'Declined': ['Not approved', 'red'], 'Under Human Review': ['With a support agent', 'amber'],
};
function driverChip(c) {
  let [label, tone] = DRIVER_STATUS[c.status] || [c.status, 'grey'];
  if (c.pendingMismatch) [label, tone] = ['Confirm which claim', 'amber'];
  else if (c.status === 'Awaiting Evidence' && c.infoRequest && c.escalation) label = 'Support needs one more thing';
  else if (c.status === 'Under Human Review' && c.escalation && c.escalation.referred) label = 'With a senior reviewer';
  return `<span class="chip ${tone}">${esc(label)}</span>`;
}
const merchantOf = c => orderById(c.orderId).merchant;
const pickupOf = c => orderById(c.orderId).pickup.name;
function fmtDeadline(d) {
  const day = new Date(d).toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Singapore' });
  return `${day}, ${fmtTime(d)}`;
}
function nextStep(c) {
  if (c.pendingMismatch) return 'Confirm which claim your receipt is for';
  if (c.infoRequest && c.escalation) return `Send what support asked for by ${fmtDeadline(proofDeadline(c))}`;
  return `Add the receipt by ${fmtDeadline(proofDeadline(c))}`;
}

function orderRow(o) {
  const c = claimForOrder(o.id);
  return `<button class="row-item" data-act="open-order" data-id="${o.id}">
    <span class="merchant-dot">${initials(o.merchant)}</span>
    <span class="main"><div class="t">${esc(o.merchant)}</div><div class="s">${esc(o.pickup.name)}, delivered ${fmtTime(o.delivered)}</div></span>
    <span class="end num">${money(o.earnings)}${c ? `<div>${driverChip(c)}</div>` : ''}</span></button>`;
}

function walletEntries() {
  const e = ORDERS.map(o => ({ at: o.delivered, t: `Job earnings, ${o.merchant}`, amt: o.earnings, kind: 'job' }));
  store.claims.filter(c => c.payout).forEach(c => e.push({ at: c.payout.at, t: `Parking fee reimbursement, ${merchantOf(c)}`, amt: c.amount, kind: c.payout.status === 'Credited' ? 'paid' : 'pending' }));
  return e.sort((a, b) => new Date(b.at) - new Date(a.at));
}

function screenHTML() {
  const s = ui.screen;
  const today = ORDERS.filter(o => fmtDay(o.delivered) === 'Today');
  const older = ORDERS.filter(o => fmtDay(o.delivered) !== 'Today');
  if (s === 'home') {
    const total = today.reduce((a, o) => a + o.earnings, 0);
    const todo = store.claims.filter(isOpen);
    const latest = [...today].sort((a, b) => new Date(b.delivered) - new Date(a.delivered))[0];
    return `${statusbar()}<div class="home-map" aria-hidden="true"><i class="pin"></i></div>
      <div class="map-top"><button class="avatar-btn" data-act="nav" data-s="account" aria-label="Account">WJ</button><span class="online">You're online</span>${bell()}</div>
      <div class="home-sheet" data-keep="home"><div class="grabber"></div>
        <div class="searching"><span class="pulse"></span>Finding you a job near Chinatown</div>
        <button class="earn-card" data-act="nav" data-s="wallet"><span><span class="l">Today's earnings</span><span class="v num">${money(total)}</span></span><span class="r">${today.length} jobs</span>${I.chev}</button>
        ${todo.length ? `<div class="action-card"><div class="ac-h">Needs your attention</div>${todo.map(c => `
          <button class="row-item" data-act="${c.pendingMismatch ? 'open-claim' : 'open-upload'}" data-id="${c.id}">
            <span class="main"><div class="t">Parking fee, ${esc(merchantOf(c))}</div><div class="s">${esc(nextStep(c))}</div></span>${I.chev}</button>`).join('')}</div>` : ''}
        <div class="group-h">Latest job</div><div class="list">${orderRow(latest)}</div>
        <button class="link-btn" style="margin:10px 4px 0" data-act="nav" data-s="history">See all jobs</button>
      </div>${bottomNav()}`;
  }
  if (s === 'history') {
    return `${statusbar()}${head('Job history', false)}<div class="screen-body" data-keep="history">
      <div class="group-h">Today</div><div class="list">${today.map(orderRow).join('')}</div>
      <div class="group-h">Yesterday</div><div class="list">${older.map(orderRow).join('')}</div>
    </div>${bottomNav()}`;
  }
  if (s === 'wallet') {
    const credited = store.claims.filter(c => c.payout && c.payout.status === 'Credited' && fmtDay(c.payout.at) === 'Today').reduce((a, c) => a + c.amount, 0);
    const bal = 342.60 + today.reduce((a, o) => a + o.earnings, 0) + credited;
    return `${statusbar()}${head('Wallet', false)}<div class="screen-body" data-keep="wallet">
      <div class="wallet-card"><div class="l">${DRIVER.wallet}</div><div class="v num">${money(bal)}</div><div class="s">Cash out any time to your bank account</div></div>
      <div class="group-h">Transactions</div><div class="list">${walletEntries().map(e => `<div class="row-item">
        <span class="main"><div class="t">${esc(e.t)}</div><div class="s">${fmtStamp(e.at)}${e.kind === 'pending' ? ', approved and on its way' : ''}</div></span>
        <span class="end num ${e.kind === 'pending' ? 'faint' : ''}">${e.kind === 'pending' ? '' : '+'}${money(e.amt)}</span></div>`).join('')}</div>
    </div>${bottomNav()}`;
  }
  if (s === 'account') {
    const open = store.claims.filter(c => isOpen(c) || c.status === 'Under Human Review').length;
    return `${statusbar()}${head('Account', false)}<div class="screen-body" data-keep="account">
      <div class="card profile"><span class="avatar big">WJ</span><div><div class="t">${esc(DRIVER.name)}</div><div class="muted">${esc(DRIVER.tier)}</div><div class="muted">${DRIVER.vehicle.model}, ${DRIVER.vehicle.plate}</div></div></div>
      <div class="list">
        <button class="row-item" data-act="nav" data-s="helpcentre"><span class="main"><div class="t">Help Centre</div><div class="s">Get help with jobs, earnings and your account</div></span>${I.chev}</button>
        <button class="row-item" data-act="nav" data-s="claims"><span class="main"><div class="t">My support requests</div><div class="s">Claims and requests you've made</div></span>${open ? `<span class="chip amber">${open} open</span>` : ''}${I.chev}</button>
        ${['Vehicle and documents', 'Preferences', 'Settings'].map(t => `<button class="row-item" data-act="legacy"><span class="main"><div class="t">${t}</div></span>${I.chev}</button>`).join('')}
      </div>
    </div>${bottomNav()}`;
  }
  if (s === 'helpcentre') {
    return `${statusbar()}${head('Help Centre')}<div class="screen-body" data-keep="helpcentre">
      <p class="muted" style="margin:0 4px 10px">What do you need help with?</p>
      <div class="list">
        <button class="row-item" data-act="help-pickjob"><span class="main"><div class="t">Parking fee reimbursement</div><div class="s">Paid to park at a pickup or drop-off</div></span>${I.chev}</button>
        ${['Earnings and payments', 'A job or a customer', 'Account and documents', 'Safety'].map(t => `<button class="row-item" data-act="legacy"><span class="main"><div class="t">${t}</div></span>${I.chev}</button>`).join('')}
      </div>
    </div>${bottomNav()}`;
  }
  if (s === 'order') {
    const o = orderById(ui.orderId); const c = claimForOrder(o.id);
    return `${statusbar()}${head(o.merchant)}<div class="screen-body" data-keep="order">
      <div class="card"><div class="route">
        <div class="stop"><div style="font-weight:700">${esc(o.pickup.name)}</div><div class="muted">Arrived ${fmtTime(o.arrivedPickup)}, picked up ${fmtTime(o.pickedUp)}</div></div>
        <div class="stop drop"><div style="font-weight:700">${esc(o.dropoff.name)}</div><div class="muted">Delivered ${fmtDay(o.delivered).toLowerCase()}, ${fmtTime(o.delivered)}</div></div>
      </div></div>
      <div class="card"><dl class="kv"><dt>Job</dt><dd class="num">${o.id}</dd><dt>Items</dt><dd>${o.items}</dd><dt>Your earnings</dt><dd class="num">${money(o.earnings)}</dd><dt>Vehicle</dt><dd>${DRIVER.vehicle.type}, ${DRIVER.vehicle.plate}</dd></dl></div>
      ${c ? `<button class="card row-item" style="border:1px solid var(--line)" data-act="open-claim" data-id="${c.id}"><span class="main"><div class="t">Parking fee claim</div><div class="s">${c.amount != null ? money(c.amount) + ', ' : ''}opened ${fmtStamp(c.createdAt)}</div></span>${driverChip(c)}${I.chev}</button>` : ''}
      <button class="btn btn-ghost btn-block" data-act="help" data-id="${o.id}">Get help with this job</button>
    </div>${bottomNav()}`;
  }
  if (s === 'inbox') {
    return `${statusbar()}${head('Notifications')}<div class="screen-body" data-keep="inbox"><div class="list">
      ${store.notifications.map(n => `<div class="row-item notif">
        <button class="main" data-act="open-notif" data-id="${n.id}"><div class="t">${n.read ? '' : '<span style="color:var(--grab)">●</span> '}${esc(n.title)}</div><div class="s" style="white-space:normal">${esc(n.body)}</div>${n.from === 'agent' ? `<div class="from">From ${esc(AGENT.name.split(' ')[0])}, Grab Support</div>` : ''}</button>
        <span class="end faint" style="font-weight:400;font-size:12px">${fmtDay(n.at)}<br>${fmtTime(n.at)}${n.from === 'agent' ? `<br>${listenBtn(n.body)}` : ''}</span></div>`).join('')}
    </div></div>${bottomNav()}`;
  }
  if (s === 'claims') {
    return `${statusbar()}${head('My support requests')}<div class="screen-body" data-keep="claims">
      <div class="list">${store.claims.map(c => `<button class="row-item" data-act="open-claim" data-id="${c.id}">
        <span class="main"><div class="t">Parking fee, ${esc(merchantOf(c))}</div><div class="s">${esc(pickupOf(c))}${isOpen(c) ? `. ${esc(nextStep(c))}` : ''}</div></span>
        <span class="end">${driverChip(c)}<div class="num faint" style="font-weight:400;font-size:12.5px">${c.amount == null ? '' : money(c.amount)}</div></span></button>`).join('')}</div>
    </div>${bottomNav()}`;
  }
  if (s === 'claim') return claimScreen(claimById(ui.claimId));
  return '';
}

/* D8: a four-step progress the driver can read at a glance. */
function driverProgress(c) {
  const first = a => (c.events.find(e => e.action === a) || {}).at;
  const last = a => ([...c.events].reverse().find(e => e.action === a) || {}).at;
  const sent = first('Evidence submitted') || first('Evidence moved in');
  const st = c.status;
  const steps = [['Claim opened', c.createdAt, 'done']];
  if (isOpen(c)) steps.push([sent ? 'Send another receipt' : 'Send the receipt', null, 'now']);
  else steps.push(['Receipt sent', sent, sent ? 'done' : '']);
  if (st === 'Under Evaluation') steps.push(['Checking your receipt', null, 'now']);
  else if (st === 'Under Human Review') steps.push([c.escalation && c.escalation.referred ? 'With a senior reviewer' : 'With a support agent', last('Sent to human review'), 'now']);
  else if (st === 'Declined') steps.push(['Not approved', c.decision && c.decision.at, 'now bad']);
  else if (['Approved', 'Payment Pending', 'Reimbursed'].includes(st)) steps.push(['Approved', c.decision && c.decision.at, 'done']);
  else steps.push(['Decision', null, '']);
  if (st !== 'Declined') steps.push([st === 'Payment Pending' || st === 'Approved' ? 'Payment on the way' : 'Paid', last('Payout credited'), st === 'Reimbursed' ? 'done' : st === 'Payment Pending' || st === 'Approved' ? 'now' : '']);
  return `<ol class="steps">${steps.map(([l, at, cls]) => `<li class="${cls}">${esc(l)}${at ? `<span class="when">${fmtTime(at)}</span>` : ''}</li>`).join('')}</ol>`;
}

function claimScreen(c) {
  const o = orderById(c.orderId);
  const pm = c.pendingMismatch;
  const d = c.decision;
  const byText = d && (d.by === 'AI assistant' ? 'the Support Assistant' : 'a support agent');
  return `${statusbar()}${head(o.merchant)}<div class="screen-body" data-keep="claim-${c.id}">
    <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px">${driverChip(c)}<span class="num" style="font-size:22px;font-weight:800">${c.amount == null ? '' : money(c.amount)}</span></div>
      <div style="margin-top:8px;font-weight:600">Parking at ${esc(o.pickup.name)}</div><div class="muted">Opened ${fmtStamp(c.createdAt)}. Claim ${c.id}.</div>
      ${isOpen(c) && !pm ? `<div style="margin-top:8px;font-weight:600">${esc(nextStep(c))}</div>${c.reminderAt ? `<div class="muted">We'll remind you on ${fmtDeadline(c.reminderAt)}.</div>` : ''}` : ''}</div>
    ${pm ? `<div class="callout amber"><b>Is this the right claim?</b> The receipt you added (${esc(c.evidence.find(e => e.uid === pm.evidenceUid)?.fields.carPark)}) looks like it's for your ${esc(orderById(pm.toOrderId).merchant)} order. Nothing moves until you confirm.
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn btn-primary" data-act="mm-yes" data-id="${c.id}">Move it to ${esc(orderById(pm.toOrderId).merchant)}</button><button class="btn btn-ghost" data-act="mm-no" data-id="${c.id}">It's for this claim</button></div></div>` : ''}
    ${c.infoRequest && c.status === 'Awaiting Evidence' ? `<div class="callout blue"><b>${c.escalation ? 'Support asked for this' : 'Needed from you'}:</b> ${esc(c.infoRequest)}${c.escalation ? `<div style="margin-top:6px">${listenBtn(c.infoRequest)}</div>` : ''}</div>` : ''}
    ${c.status === 'Under Human Review' ? `<div class="callout amber">${c.escalation && c.escalation.referred ? 'A senior reviewer is looking at this claim.' : 'A support agent is reviewing this claim.'} You'll get a notification with the decision.</div>` : ''}
    ${d ? `<div class="card"><h2>${d.outcome === 'approve' ? 'Approved' : 'Not approved'}</h2><p style="margin:0 0 8px">${esc(d.reason)}</p>
      <div class="faint" style="font-size:12.5px">${d.by === 'AI assistant' ? `Rule: ${esc(clause(d.sop[0]))}<br>` : ''}Decided by ${byText}, ${fmtStamp(d.at)}</div>
      ${d.by !== 'AI assistant' ? `<div style="margin-top:8px">${listenBtn(d.reason)}</div>` : ''}
      ${d.outcome === 'decline' && !c.contested && !d.final ? `<button class="btn btn-ghost btn-block" style="margin-top:12px" data-act="contest" data-id="${c.id}">Contest this decision</button>` : ''}
      ${d.final ? `<div class="faint" style="margin-top:8px;font-size:12.5px">A support agent made this decision after review. It's final.</div>` : ''}</div>` : ''}
    ${c.payout ? `<div class="callout ${c.payout.status === 'Credited' ? 'green' : 'blue'}">${c.payout.status === 'Credited' ? `${money(c.amount)} paid to your ${DRIVER.wallet}, ${fmtStamp(c.payout.at)}.` : `${money(c.amount)} is approved and on its way. We'll tell you when it's in your ${DRIVER.wallet}.`}</div>` : ''}
    <div class="card"><h2>Progress</h2>${driverProgress(c)}</div>
    <div class="card"><h2>Your proof</h2>${c.evidence.length ? c.evidence.map(e => `<div class="ev-row"><div>${evHTML(e)}</div><div><div style="font-weight:600">${esc(EVIDENCE_TYPES[e.type].label)}</div><div class="muted" style="font-size:13px">${esc(e.fields.carPark)}<br>${esc(sessionText(e.fields))}, ${money(e.fields.amount)}</div>
      ${e.ruling ? `<div style="margin-top:4px">${{ approve: '<span class="chip green">Accepted</span>', decline: '<span class="chip red">Not accepted</span>', request_info: '<span class="chip amber">Unreadable</span>', mismatch: '<span class="chip amber">Matches another claim</span>', duplicate: '<span class="chip red">Already used</span>', escalate: '<span class="chip amber">With a support agent</span>' }[e.ruling]}</div>` : ''}</div></div>`).join('') : '<p class="muted" style="margin:0">No proof added yet.</p>'}</div>
    ${isOpen(c) && !pm ? `<button class="btn btn-primary btn-block" data-act="open-upload" data-id="${c.id}">Add the receipt</button>` : ''}
    <button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="help-contact" data-id="${c.orderId}">Talk to the Support Assistant</button>
  </div>${bottomNav()}`;
}

/* Sheets */
const ALT_PROOF = [
  { type: 'parkingsg', t: 'Parking.sg screenshot', h: 'In the Parking.sg app, open History and screenshot the session.' },
  { type: 'card', t: 'Card or NETS payment', h: 'In your banking app, screenshot the payment to the car park. It can take a day or two to appear.' },
  { type: 'ereceipt', t: 'Car park e-receipt', h: 'Look in your email for a receipt from the car park operator.' },
];
function sheetHTML() {
  const s = ui.sheet;
  const z = ui.call ? ' style="z-index:35"' : '';
  if (s.type === 'pickjob') {
    const recent = ORDERS.filter(o => (now() - new Date(o.delivered)) / 36e5 <= SOP.filingWindowHours);
    return `<div class="scrim"${z} data-act="sheet-scrim"><div class="sheet" role="dialog" aria-label="Which job"><div class="grabber"></div>
      <h2>Which job was it?</h2><div class="muted">Parking fees can be claimed for jobs in the last ${SOP.filingWindowHours} hours.</div>
      <div class="list" style="margin-top:12px">${recent.map(o => `<button class="row-item" data-act="help-contact" data-id="${o.id}">
        <span class="main"><div class="t">${esc(o.merchant)}</div><div class="s">${esc(o.pickup.name)}, ${fmtDay(o.delivered).toLowerCase()} ${fmtTime(o.delivered)}</div></span>${I.chev}</button>`).join('')}</div>
      <button class="btn btn-ghost btn-block" style="margin-top:14px" data-act="sheet-close">Close</button></div></div>`;
  }
  if (s.type === 'help') {
    const o = orderById(s.orderId);
    if (s.step === 'contact') {
      const existing = claimForOrder(o.id);
      return `<div class="scrim"${z} data-act="sheet-scrim"><div class="sheet" role="dialog" aria-label="Parking fee"><div class="grabber"></div>
        <h2>Parking fee</h2><div class="muted">${esc(o.merchant)}, ${esc(o.pickup.name)}</div>
        ${existing ? `<button class="callout blue row-callout" data-act="open-claim" data-id="${existing.id}">You already have a parking fee claim for this job: ${esc(DRIVER_STATUS[existing.status][0].toLowerCase())}. View it</button>` : ''}
        <p style="margin:12px 0">Talk to the Support Assistant. It checks the job, opens a claim and tells you what proof to send. You can add the receipt during the call or later.</p>
        <div class="contact-opt"><span class="assist-icon">${I.phone}</span><span class="main"><span class="t">Call in the app</span><span class="s">Uses your data, not call minutes.</span></span>
          <button class="btn btn-primary" data-act="call-start" data-id="${o.id}" data-intent="parking" data-channel="In-app">Call</button></div>
        <div class="contact-opt"><span class="assist-icon alt">${I.phone}</span><span class="main"><span class="t">Phone call</span><span class="s">Opens your phone to call 6655 8000. Same assistant, voice only.</span></span>
          <button class="btn btn-ghost" data-act="dial" data-id="${o.id}">Call</button></div>
        <button class="btn btn-ghost btn-block" style="margin-top:14px" data-act="help-back">Choose another topic</button>
      </div></div>`;
    }
    return `<div class="scrim"${z} data-act="sheet-scrim"><div class="sheet" role="dialog" aria-label="Help with this job"><div class="grabber"></div>
      <h2>Help with this job</h2><div class="muted">${esc(o.merchant)}, ${o.id}</div>
      <div class="list" style="margin-top:12px">
        <button class="row-item" data-act="help-topic" data-k="parking" data-id="${o.id}"><span class="main"><div class="t">Parking fee</div><div class="s">I paid to park at the pickup or drop-off</div></span>${I.chev}</button>
        ${['Earnings for this job look wrong', 'Problem with the customer', 'Problem at the restaurant', 'Something else'].map(t => `<button class="row-item" data-act="legacy"><span class="main"><div class="t">${t}</div></span>${I.chev}</button>`).join('')}
      </div>
      <button class="btn btn-ghost btn-block" style="margin-top:14px" data-act="sheet-close">Close</button>
    </div></div>`;
  }
  // upload
  const c = claimById(s.claimId), o = orderById(c.orderId);
  const samples = SAMPLE_EVIDENCE.filter(e => s.mode === 'primary' ? e.type === 'receipt' : e.type !== 'receipt');
  let body;
  if (s.sel) {
    const f = s.sel.fields;
    const pc = s.correcting ? null : precheck(c, s.sel);
    let actions;
    if (s.correcting) actions = `
      <div class="read-box"><div style="font-weight:700;margin-bottom:8px">What should it say?</div>
        <label class="field-l" for="corr-field">What's wrong</label>
        <select id="corr-field" data-sinput="corrField" class="field">${[['amount', 'Amount'], ['time', 'Time'], ['car park', 'Car park']].map(([v, l]) => `<option value="${v}" ${s.corrField === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <label class="field-l" for="corr-value">Correct value</label>
        <input id="corr-value" class="field" data-sinput="corrValue" value="${esc(s.corrValue || '')}" placeholder="${(s.corrField || 'amount') === 'amount' ? 'For example 2.80' : 'Type it as it appears'}">
        <div class="faint" style="font-size:12px;margin-top:6px">A support agent checks corrected receipts before deciding.</div></div>
      <button class="btn btn-primary btn-block" data-act="send-correction">Send with my correction</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="correct-cancel">Cancel</button>`;
    else if (pc && pc.type === 'unreadable') actions = `
      <div class="callout amber">This photo looks hard to read, so the time and amount may not come through.</div>
      <button class="btn btn-primary btn-block" data-act="clear-sel">Retake the photo</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="send-proof">Send it anyway</button>`;
    else if (pc && pc.type === 'mismatch' && pc.matchClaim) actions = `
      <div class="callout amber">This receipt is from ${esc(spoken(f.carPark))}, ${esc(sessionText(f))}. It looks like it's for your <b>${esc(pc.matchOrder.merchant)}</b> claim, not ${esc(o.merchant)}.</div>
      <button class="btn btn-primary btn-block" data-act="send-other">Add it to ${esc(pc.matchOrder.merchant)}</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="send-proof">Send it here anyway</button>`;
    else if (pc && pc.type === 'mismatch') actions = `
      <div class="callout amber">This receipt doesn't look like it's from ${esc(o.pickup.name)} or the drop-off for this order.</div>
      <button class="btn btn-primary btn-block" data-act="clear-sel">Choose another</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="send-proof">Send it anyway</button>`;
    else actions = `
      <button class="btn btn-primary btn-block" style="margin-top:14px" data-act="send-proof">Send receipt</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="clear-sel">Choose a different one</button>`;
    body = `
      <div style="display:grid;grid-template-columns:110px 1fr;gap:14px;align-items:start">${evHTML(s.sel)}
        <div class="read-box" style="margin:0"><div style="font-weight:700;margin-bottom:6px">What the assistant read</div>
          <dl class="kv" style="font-size:13px"><dt>Car park</dt><dd>${esc(f.carPark)}</dd><dt>Time</dt><dd>${esc(sessionText(f))}</dd><dt>Amount</dt><dd>${money(f.amount)}</dd></dl>
          ${s.correcting ? '' : `<button class="link-btn" data-act="correct-open">Something's not right?</button>`}</div></div>
      ${actions}`;
  } else if (s.mode === 'alt') {
    body = `<p class="muted" style="margin:0 0 10px">No receipt photo? Any one of these works.</p>
      ${ALT_PROOF.map(a => `<div class="alt-card"><div class="t">${a.t}</div><div class="h">${a.h}</div>
        <label class="btn btn-ghost alt-up">${I.camera} Upload<input type="file" accept="image/*" data-file data-type="${a.type}"></label></div>`).join('')}
      <div class="group-h">Recent screenshots</div>
      <div class="gallery">${samples.map(e => `<button class="thumb" data-act="pick" data-id="${e.id}">${evHTML(e)}<div class="cap">${esc(e.title)}</div></button>`).join('')}</div>`;
  } else {
    body = `<label class="upload-btn">${I.camera} Take a photo of the receipt<input type="file" accept="image/*" capture="environment" data-file data-type="receipt"></label>
      <div class="group-h" style="margin-top:0">Recent photos</div>
      <div class="gallery">${samples.map(e => `<button class="thumb" data-act="pick" data-id="${e.id}">${evHTML(e)}<div class="cap">${esc(e.title)}</div></button>`).join('')}</div>`;
  }
  return `<div class="scrim"${z}><div class="sheet" role="dialog" aria-label="Add the receipt" data-keep="upload"><div class="grabber"></div>
    <h2>Add the receipt for ${esc(o.merchant)}</h2>
    <div class="muted">${esc(o.pickup.name)}, delivered ${fmtDay(o.delivered).toLowerCase()} at ${fmtTime(o.delivered)}. Send it by ${fmtDeadline(proofDeadline(c))}.</div>
    ${c.infoRequest ? `<div class="callout blue">${c.escalation ? 'Support asked for this: ' : ''}${esc(c.infoRequest)}</div>` : ''}
    <div class="seg" role="group"><button data-act="up-mode" data-m="primary" aria-pressed="${s.mode === 'primary'}">Receipt photo</button><button data-act="up-mode" data-m="alt" aria-pressed="${s.mode === 'alt'}">No receipt photo</button></div>
    ${body}
    <button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="sheet-close">${ui.call && ui.call.waitEvidence ? 'Back to the call' : 'Close'}</button>
  </div></div>`;
}

/* Call screen */
/* The phone's own call screen: voice only, no captions and no answer buttons. */
function phoneCallHTML(c) {
  const ended = ['ended', 'dropped'].includes(c.phase);
  const claim = c.claimId && claimById(c.claimId);
  const sub = c.phase === 'connecting' ? 'calling…' : ended ? (c.phase === 'dropped' ? 'Call failed' : `Call ended, ${c.length || ''}`)
    : `<span id="call-timer" class="num">${callClock()}</span>${c.phase === 'transferring' ? ', on hold' : ''}`;
  const last = [...c.lines].reverse().find(l => l.who === 'ai' || l.who === 'agent');
  const btn = (act, icon, label, pressed) => `<button class="pc-btn" data-act="${act}" ${pressed != null ? `aria-pressed="${pressed}"` : ''}><span class="c">${icon}</span>${label}</button>`;
  const keypadIcon = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="5" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="18" cy="5" r="1.6"/><circle cx="6" cy="11" r="1.6"/><circle cx="12" cy="11" r="1.6"/><circle cx="18" cy="11" r="1.6"/><circle cx="6" cy="17" r="1.6"/><circle cx="12" cy="17" r="1.6"/><circle cx="18" cy="17" r="1.6"/><circle cx="12" cy="22" r="1.6"/></svg>';
  const mid = ended
    ? `<div class="pc-ended">${claim ? `<div class="pc-note">Updates on your parking claim for ${esc(merchantOf(claim))} come to the Grab app.</div>` : ''}
        ${c.phase === 'dropped' ? `<button class="btn btn-primary btn-block" data-act="redial" data-id="${c.orderId}">Call again</button>` : ''}
        <button class="btn btn-block pc-done" data-act="pcall-done">Back to the Grab app</button></div>`
    : c.keypadOpen
      ? `<div class="pc-keypad">${c.dialed ? `<div class="pc-dialed num">${esc(c.dialed)}</div>` : ''}${['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(k => `<button class="pc-key" data-act="dtmf" data-d="${k}">${k}</button>`).join('')}</div>`
      : `<div class="pc-grid">${btn('mute', ui.muted ? I.micOff : I.mic, 'mute', ui.muted)}${btn('keypad', keypadIcon, 'keypad')}${btn('speaker', I.speaker, 'speaker', ui.speaker)}</div>`;
  return `<div class="call pcall" role="dialog" aria-label="Phone call">${statusbar()}
    <div class="pc-top"><div class="pc-avatar">GS</div><div class="pc-name">Grab Driver Support</div><div class="pc-sub">${sub}</div></div>
    <div class="sr" aria-live="polite">${esc(last ? last.text : '')}</div>
    <div class="pc-mid">${mid}</div>
    ${ended ? '' : `<div class="pc-bottom"><span></span><button class="pc-end" data-act="hangup" aria-label="End call">${I.hang}</button>${c.keypadOpen ? '<button class="pc-hide" data-act="keypad">Hide</button>' : '<span></span>'}</div>`}
  </div>`;
}
function dialerHTML() {
  return `<div class="dialer" role="dialog" aria-label="Phone">${statusbar()}
    <div class="dl-num num">6655 8000</div><div class="dl-name">Grab Driver Support</div>
    <div class="dl-pad" aria-hidden="true">${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']].map(([k, l]) => `<span class="dl-key">${k}<small>${l}</small></span>`).join('')}</div>
    <div class="dl-actions"><button class="dl-call" data-act="dial-call" aria-label="Call 6655 8000">${I.phone}</button></div>
    <button class="dl-cancel" data-act="dial-cancel">Back to Grab</button></div>`;
}

function callHTML() {
  const c = ui.call;
  if (c.channel === 'Phone') return phoneCallHTML(c);
  const o = orderById(c.orderId);
  const agentOn = c.phase === 'agent';
  const title = agentOn ? `${AGENT.name.split(' ')[0]}, Grab Support` : 'Grab Support Assistant';
  const meta = { connecting: 'Connecting…', live: c.channel === 'Phone' ? 'Phone call' : 'In-app call', transferring: 'Waiting for a support agent', agent: 'Support agent', ended: 'Call ended', dropped: 'Call dropped' }[c.phase];
  let body;
  if (c.phase === 'ended' || c.phase === 'dropped') body = callEndHTML(c, c.claimId && claimById(c.claimId));
  else {
    const shown = c.lines.slice(c.startIdx || 0).filter(l => l.who !== 'sys' && l.who !== 'checks');
    const lastAi = [...shown].reverse().find(l => l.who === 'ai' || l.who === 'agent');
    body = `
      <div class="orb ${c.speaking ? 'speaking' : ''} ${agentOn ? 'agent' : ''}">${agentOn ? initials(AGENT.name) : I.wave}</div>
      <div class="wave ${c.speaking ? 'on' : c.listening ? 'listen' : ''}">${'<i></i>'.repeat(7)}</div>
      <div class="transcript" data-bottom aria-live="polite">${shown.map(l => lineHTML(l, l !== lastAi)).join('')}
        ${c.listening && micActive() ? `<div class="ln driver interim"><span id="interim">${esc(c.interim ? c.interim + '…' : 'Listening…')}</span></div>` : ''}
        ${c.thinking ? '<div class="thinking" aria-label="Assistant is thinking"><i></i><i></i><i></i></div>' : ''}
        ${c.activity ? `<div class="activity"><span class="spin"></span>${esc(c.activity)}</div>` : ''}</div>
      <div class="replies">${c.phase === 'agent' ? (micActive()
        ? `<div class="hint">${c.listening ? `Speak normally. ${esc(AGENT.name.split(' ')[0])} can hear you.` : `${esc(AGENT.name.split(' ')[0])} is speaking`}</div>`
        : c.channel === 'Phone' ? '' : `<div class="hint">No microphone: quick replies</div>${['Yes', 'No', 'Okay, thanks', 'Sorry, can you repeat that?'].map(t => `<button class="reply small" data-act="human-reply" data-t="${esc(t)}">${I.mic}${esc(t)}</button>`).join('')}`)
      : c.chips.length ? (() => {
        const mic = micActive() && !c.tapHint;
        const hint = mic ? (c.free ? 'Say it in your own words, or tap an example' : 'Just say your answer, or tap one') : c.tapHint ? 'Tap one of these' : Voice.S.mode === 'sim' && voiceOn() ? 'Tap a reply and the driver\'s voice says it' : 'Tap a reply to say it';
        return `<div class="hint">${hint}</div>${c.chips.map(ch => `<button class="reply${mic ? ' small' : ''}" data-act="chip" data-k="${ch.k}">${I.mic}${esc(ch.t)}</button>`).join('')}`;
      })() : ''}</div>
      <div class="call-controls">
        <button class="cbtn" data-act="mute" aria-pressed="${ui.muted}"><span class="c">${ui.muted ? I.micOff : I.mic}</span>${ui.muted ? 'Unmute' : 'Mute'}</button>
        <button class="cbtn" data-act="speaker" aria-pressed="${ui.speaker}"><span class="c">${I.speaker}</span>Speaker</button>
        <button class="cbtn end" data-act="hangup"><span class="c">${I.hang}</span>End</button>
      </div>`;
  }
  return `<div class="call" role="dialog" aria-label="Support call">${statusbar()}
    <div class="call-top"><div class="who">${title}</div><div class="meta">${meta}${['live', 'transferring', 'agent'].includes(c.phase) ? `, <span id="call-timer" class="num">${callClock()}</span>` : ''}</div>
      <div class="call-ctx">${c.recorded ? '<span class="chip rec">Recorded</span>' : ''}<span class="chip">${esc(o.merchant)}</span></div></div>
    ${body}</div>`;
}
function lineHTML(l, old) {
  if (l.who === 'checks') return checksHTML(l.checks, l.text);
  if (l.who === 'sys') return `<div class="ln sys">${I.gear}<span>${esc(l.text)}</span></div>`;
  if (l.who === 'driver') return `<div class="ln driver${l.unmatched ? ' unmatched' : ''}">${l.audioUrl ? '<span class="rec-dot" title="Recorded"></span>' : ''}${esc(l.text)}</div>`;
  if (l.who === 'agent') return `<div class="ln agent ${old ? 'old' : ''}" id="ln-${l.id}"><span class="by">${esc(AGENT.name.split(' ')[0])}</span><span class="txt">${esc(l.text)}</span></div>`;
  return `<div class="ln ai ${old ? 'old' : ''}" id="ln-${l.id}"><span class="txt">${esc(l.text)}</span></div>`;
}
function callClock() { const s = Math.floor((Date.now() - ui.call.started) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function callEndHTML(c, claim) {
  const dropped = c.phase === 'dropped';
  const line = claim ? {
    'Awaiting Evidence': claim.pendingMismatch ? 'Confirm which claim your receipt is for, in My support requests.' : `${nextStep(claim)}. Use the link in your notifications or on Home.`,
    'Under Evaluation': 'Checking your receipt now.',
    'Approved': 'Approved. The payment is being sent.', 'Payment Pending': 'Approved. We\'ll tell you when the money is in your wallet.',
    'Reimbursed': `Paid. ${money(claim.amount)} is in your ${DRIVER.wallet}.`, 'Declined': claim.decision?.final ? 'Not approved after a support agent\'s review.' : 'Not approved. You can contest this from the claim page.',
    'Under Human Review': 'With a support agent. You\'ll get the decision in the app.',
  }[claim.status] : '';
  const csatOwner = claim || c;
  return `<div class="call-end">
    <div class="panel"><h3>${dropped ? 'The call dropped' : 'Call ended'}</h3>
      <div style="color:#CFE3D8">${dropped ? (claim ? 'Your claim and everything you said are saved. Call back or add the receipt any time.' : 'What you said is saved. Call back and the assistant will pick up from there.') : `Call length ${c.length || ''}`}</div></div>
    ${claim ? `<div class="panel"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>Parking claim, ${esc(merchantOf(claim))}</b>${driverChip(claim)}</div><div style="margin-top:6px;color:#CFE3D8">${esc(line)}</div></div>` : ''}
    ${c.endKind === 'auth' ? `<div class="panel">Nothing was looked up or changed on this call. Sign in again, then call back from the order.</div>` : ''}
    ${!dropped && !['out_of_scope', 'auth'].includes(c.endKind) ? `<div class="panel"><b>Did this call sort out your issue?</b><div class="csat">
      <button data-act="csat" data-v="yes" aria-pressed="${csatOwner.csat === 'yes'}">Yes</button><button data-act="csat" data-v="no" aria-pressed="${csatOwner.csat === 'no'}">Not really</button></div></div>` : ''}
    <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">
      ${dropped ? `<button class="btn btn-primary btn-block" data-act="call-start" data-id="${c.orderId}">Call back</button>` : ''}
      ${c.endKind === 'auth' ? `<button class="btn btn-primary btn-block" data-act="signin">Sign in again</button>` : ''}
      ${claim ? `<button class="btn btn-block" style="background:#fff;color:var(--night)" data-act="call-view-claim">View claim</button>` : ''}
      <button class="btn btn-block" style="background:rgba(255,255,255,.12);color:#fff" data-act="call-close">${c.endKind === 'out_of_scope' ? 'Back to help options' : 'Close'}</button></div></div>`;
}

/* ====================================================================
   Simulated voice conversation. The script decides what to say; the
   SOP engine (engine.js) makes every eligibility and claim decision.
   ==================================================================== */
let flowToken = 0;
class Abort extends Error {}
const guard = tok => { if (tok !== flowToken || !ui.call) throw new Abort(); };
const sleep = (tok, ms) => (PACE() === 0 ? Promise.resolve() : new Promise(r => setTimeout(r, ms * PACE()))).then(() => guard(tok));
let lineSeq = 0;
function pushLine(who, text, extra = {}) { const l = { id: ++lineSeq, who, text, at: iso(now()), ...extra }; ui.call.lines.push(l); return l; }

/* Shows a line and speaks it, with captions following the voice. stillOk() returns false if the call moved on. */
async function streamLine(line, text, role, stillOk) {
  const paint = () => { const el = document.querySelector(`#ln-${line.id} .txt`); if (el) { el.textContent = line.text; const t = el.closest('.transcript'); if (t) t.scrollTop = t.scrollHeight; } };
  const words = text.split(' '); let shown = 0;
  const reveal = n => { n = Math.min(n, words.length); if (n <= shown) return; shown = n; line.text = words.slice(0, shown).join(' '); paint(); };
  const timer = setInterval(() => { if (!stillOk()) return; reveal(shown + 1); }, 320);
  await Voice.speak(text, role, ci => reveal(text.slice(0, ci).split(' ').length), speakOpts());
  clearInterval(timer); line.text = text; paint();
}

async function say(tok, text, who = 'ai') {
  const c = ui.call;
  c.thinking = who === 'ai'; renderDriver();
  await sleep(tok, who === 'ai' ? 420 + Math.min(500, text.length * 3) : 300);
  c.thinking = false;
  if (c.disclose && who === 'ai') { text = 'This call is recorded. ' + text; c.disclose = false; }   // spoken recording notice
  const line = pushLine(who, '');
  c.speaking = true; renderDriver();
  const paint = () => { const el = document.querySelector(`#ln-${line.id} .txt`); if (el) { el.textContent = line.text; const t = el.closest('.transcript'); if (t) t.scrollTop = t.scrollHeight; } };
  if (audioOn()) {
    // Voice: captions follow the speech (word boundaries when the voice reports them, a timer otherwise).
    const words = text.split(' '); let shown = 0;
    const reveal = n => { n = Math.min(n, words.length); if (n <= shown) return; shown = n; line.text = words.slice(0, shown).join(' '); paint(); };
    const timer = setInterval(() => reveal(shown + 1), 320);
    await Voice.speak(text, who === 'agent' ? 'agent' : 'assistant', ci => reveal(text.slice(0, ci).split(' ').length), speakOpts());
    clearInterval(timer); line.text = text; paint(); guard(tok);
  } else {
    const words = PACE() === 0 ? [text] : text.split(' ');
    for (let i = 0; i < words.length; i++) {
      line.text += (i ? ' ' : '') + words[i];
      paint();
      await sleep(tok, 42 + (/[.,?:]$/.test(words[i]) ? 120 : 0));
    }
  }
  c.speaking = false;
  if (c.pendingEval && c.pendingEval.applied) c.pendingEval = null;   // the outcome has now been told to the driver
  renderAll();
}
async function sysLine(tok, text) { pushLine('sys', text); renderAll(); await sleep(tok, 380); }
async function showChecks(tok, title, checks) {
  const l = pushLine('checks', title, { checks: [] }); renderDriver();
  for (const ch of checks) { await sleep(tok, 330); l.checks.push(ch); renderDriver(); }
  await sleep(tok, 300); renderAll();
}
/* Voice helpers */
const voiceOn = () => Voice.S.mode !== 'off' && Voice.canSpeak();
const isPhone = () => !!(ui.call && ui.call.channel === 'Phone');
const audioOn = () => (isPhone() ? Voice.canSpeak() : voiceOn()) && PACE() !== 0;
const speakOpts = () => (isPhone() ? { force: true } : {});
/* Phone calls have no buttons for answers: the driver speaks, or uses the keypad when there's no microphone. */
const KEY_LABEL = { yes: 'yes', no: 'no', other: 'something else', now: 'add it now', later: 'add it later', nophoto: 'no receipt photo',
  altyes: 'you have other proof', altlater: "you'll look for it", altnone: 'you have no proof', contest: 'contest', ok: 'okay',
  stay: 'stay on the line', notify: 'get the decision in the app', connect: 'connect now', policy: 'what you can claim',
  show: 'where to see the claim', park: 'parking', park2: 'a parking claim', r_yes: 'yes', r_no: 'no', r_again: 'repeat' };
const keyLabel = ch => KEY_LABEL[ch.k] || ch.t.split(/[.?]/)[0].toLowerCase().replace(/\bi\b/g, 'I');
const keypadMenu = chips => `Press ${chips.map((ch, i) => `${i + 1} for ${keyLabel(ch)}`).join(', ')}.`;
const micActive = () => Voice.S.mode === 'mic' && Voice.canListen() && !ui.muted && (PACE() !== 0 || !!window.__FakeRecognition);

/* Waits for the driver's answer: spoken (microphone mode) or tapped. Resolves the chip key,
   or { k, said } when opts.free is set (any words are accepted, e.g. the reason for a contest). */
async function ask(tok, chips, opts = {}) {
  const c = ui.call;
  const signOff = chips.length === 1 && chips[0].k === 'ok';
  if (c.channel === 'Phone' && !micActive() && !signOff) {
    c.menuOpen = true;
    try { await say(tok, keypadMenu(chips)); } finally { c.menuOpen = false; }
  }
  const askId = (c.askId = (c.askId || 0) + 1);
  const v = await new Promise(res => {
    c.chips = chips; c.free = !!opts.free; c.tapHint = false; c.resolve = res; renderDriver();
    if (c.pendingKey && chips[Number(c.pendingKey) - 1]) { const d = c.pendingKey; c.pendingKey = null; c.resolve = null; res({ k: chips[Number(d) - 1].k, keypad: d }); return; }
    c.pendingKey = null;
    if (micActive()) listenLoop(tok, askId, chips, opts);
    else if (c.channel === 'Phone' && signOff) { c.resolve = null; res({ k: 'ok', auto: true }); }   // phone: nothing to press, carry on
  });
  guard(tok);
  Voice.stopListening();
  const r = typeof v === 'string' ? { k: v } : v;
  const chip = chips.find(x => x.k === r.k);
  c.chips = []; c.interim = ''; c.listening = false;
  if (r.auto) { await sleep(tok, 300); return opts.free ? { k: r.k, said: '' } : r.k; }
  const text = r.keypad ? `Pressed ${r.keypad}: ${chip ? chip.t : ''}` : (r.said || (chip ? chip.t : ''));
  if (!r.said && !r.keypad) { c.listening = true; renderDriver(); await sleep(tok, 520); c.listening = false; }
  const simulated = !r.said && !r.keypad && c.channel !== 'Phone' && Voice.S.mode === 'sim' && voiceOn();
  pushLine('driver', text, { audioUrl: r.audioUrl || null, simulated, keypad: r.keypad || null });
  renderAll();
  if (simulated && PACE() !== 0) { await Voice.speak(text, 'driver'); guard(tok); }
  await sleep(tok, 200);
  return opts.free ? { k: r.k, said: r.keypad ? (chip ? chip.t : '') : text } : r.k;
}

/* Microphone mode: listen, transcribe, record, match to the expected answers. */
async function listenLoop(tok, askId, chips, opts = {}) {
  const c = ui.call;
  const still = () => tok === flowToken && ui.call === c && c.askId === askId && !!c.resolve;
  let misses = 0;
  try {
    while (still() && micActive()) {
      c.listening = true; c.interim = ''; renderDriver();
      const r = await Voice.listen({ onInterim: t => { if (!still()) return; c.interim = t; const el = document.getElementById('interim'); if (el) el.textContent = t + '…'; else renderDriver(); } });
      c.listening = false; c.interim = '';
      if (!still()) return;
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'unsupported', 'start-failed', 'language-not-supported'].includes(r.error)) {
        Voice.setMode('sim'); renderAll();
        if (c.channel === 'Phone') { toast('The microphone isn\'t available. Use the keypad to answer.'); await say(tok, keypadMenu(chips)); return; }
        toast(r.error === 'network' ? 'Speech recognition needs an internet connection. Switched to the simulated driver voice.' : 'The microphone isn\'t available. Switched to the simulated driver voice; tap a reply.');
        return;
      }
      if (r.error === 'aborted') return;
      if (!r.text) {
        if (c.channel === 'Phone' && chips.length === 1) { const res = c.resolve; c.resolve = null; res({ k: chips[0].k, auto: true }); return; }   // phone sign-off: carry on
        misses++;
        if (misses >= 2) { if (c.channel === 'Phone') await say(tok, keypadMenu(chips)); c.tapHint = true; renderDriver(); return; }
        continue;   // silence: listen once more
      }
      const m = opts.free ? { k: 'free' } : matchReply(r.text, chips) || (chips.length === 1 ? { k: chips[0].k } : null);
      if (m) { const res = c.resolve; c.resolve = null; res({ k: m.k, said: r.text, audioUrl: r.audioUrl }); return; }
      // Not understood: keep what was said, ask again, then fall back to the options on screen.
      pushLine('driver', r.text, { audioUrl: r.audioUrl, unmatched: true }); renderAll();
      misses++;
      if (misses >= 2) { await say(tok, c.channel === 'Phone' ? `Sorry, I still didn't get that. ${keypadMenu(chips)}` : 'Sorry, I still didn\'t get that. Please tap one of the options on your screen.'); c.tapHint = true; renderDriver(); return; }
      await say(tok, `Sorry, I didn't catch that. You can say ${chips.map(keyLabel).join(', or ')}.`);
    }
  } catch (e) { if (!(e instanceof Abort)) console.error(e); }
}
function waitEvidence(tok, claim, mode) {
  const c = ui.call;
  return new Promise(res => {
    c.waitEvidence = { claimId: claim.id, res, mode };
    if (c.channel === 'Phone') ui.push = null;             // the pinned notification replaces the passing one
    else { c.minimized = true; ui.sheet = { type: 'upload', claimId: claim.id, mode, sel: null }; }
    renderDriver();
  })
    .then(item => { guard(tok); c.minimized = false; ui.sheet = null; renderDriver(); return item; });
}
const first = () => DRIVER.firstName;
// On a phone call the driver isn't looking at the app, so lines that point at the screen change.
const onPhone = () => !!ui.call && ui.call.channel === 'Phone';
const phoneHello = () => onPhone() ? ' I\'ve matched this number to your account.' : '';
const contestable = c => c.status === 'Declined' && !c.contested && !c.decision?.final;

function startCall(orderId, opts = {}) {
  if (ui.call && ['live', 'transferring', 'agent', 'connecting'].includes(ui.call.phase)) { toast('You are already on a call.'); return; }
  const tok = ++flowToken;
  ui.sheet = null; ui.push = null; ui.dialer = null;
  ui.call = { orderId, claimId: null, channel: opts.channel === 'Phone' ? 'Phone' : 'In-app', phase: 'connecting', started: Date.now(), lines: [], chips: [], verified: false, intent: null, entryIntent: opts.intent || null, minimized: false,
    recorded: Voice.S.mode === 'mic', disclose: Voice.S.mode === 'mic' && PACE() !== 0 };
  renderAll();
  if (Voice.S.mode === 'mic' && Voice.canListen()) Voice.ensureMic().catch(() => { Voice.setMode('sim'); ui.call && (ui.call.recorded = false); renderAll(); toast('Microphone blocked. Using the simulated driver voice; tap a reply.'); });
  callMain(tok, orderId, opts).catch(e => { if (!(e instanceof Abort)) console.error(e); });
}

async function callMain(tok, orderId, opts) {
  const c = ui.call, o = orderById(orderId);
  await sleep(tok, 1100);
  c.phase = 'live';
  // Business rule: no claim data or money without authentication. In the app that's the signed-in session;
  // on the phone line it's caller ID against the registered number.
  if (!DRIVER.auth.sessionValid && c.channel !== 'Phone') return unverifiedFlow(tok, o);
  const existing = claimForOrder(orderId);
  const fromDraft = !existing && !!store.drafts[orderId];
  if (existing) { c.lines = existing.transcript; c.claimId = existing.id; c.startIdx = c.lines.length; pushLine('sys', `New ${c.channel === 'Phone' ? 'phone' : 'in-app'} call, ${fmtStamp(now())}`); logEvent(existing, 'Driver', 'Called Support Assistant', `${c.channel} voice`); }
  else if (fromDraft) { c.lines = store.drafts[orderId]; delete store.drafts[orderId]; c.startIdx = c.lines.length; pushLine('sys', `New ${c.channel === 'Phone' ? 'phone' : 'in-app'} call, ${fmtStamp(now())}`); }
  // FR-03: reuse the signed-in app session; FR-04: load order and claim context.
  DRIVER.auth.verifiedAt = iso(now()); c.verified = true;
  c.activity = 'Pulling up your job…';
  await sysLine(tok, c.channel === 'Phone' ? `Verified ${DRIVER.name} by caller ID (registered number ${DRIVER.phone})` : `Verified ${DRIVER.name} from the signed-in app session`);
  await sysLine(tok, `Loaded order ${o.id} and this driver's claim history`);
  if (c.recorded) await sysLine(tok, 'Call recording on: the driver\'s answers are recorded for the claim');
  c.activity = null;

  if (opts.contest && existing && contestable(existing)) return contestFlow(tok, existing, false);
  if (existing) {
    const m = o.merchant;
    if (isOpen(existing)) return resumeFlow(tok, existing);
    if (existing.status === 'Under Human Review') {
      if (existing.escalation && existing.escalation.referred) {
        await say(tok, `Hi ${first()}. Your ${m} claim is with a senior reviewer. You'll get their decision in the app.`);
        await ask(tok, [{ k: 'ok', t: 'Okay, thanks' }]); return endCall(tok, 'info');
      }
      // A6: a driver calling back about a claim with an agent can reconnect.
      await say(tok, `Hi ${first()}. Your ${m} claim is with a support agent. Want me to connect you now, or wait for their decision in the app?`);
      return offerAgent(tok, existing, true);
    }
    if (existing.status === 'Under Evaluation') {
      await say(tok, `Hi ${first()}. I'm checking the receipt you just sent. You'll get the result in a moment.`);
      await ask(tok, [{ k: 'ok', t: 'Okay, thanks' }]); return endCall(tok, 'info');
    }
    if (existing.status === 'Declined') {
      if (existing.decision.final) {
        await say(tok, `Hi ${first()}. A support agent reviewed your ${m} claim and declined it. ${existing.decision.reason} That decision is final.`);
        await ask(tok, [{ k: 'ok', t: 'Okay, understood' }]); return endCall(tok, 'info');
      }
      await say(tok, `Hi ${first()}. Your ${m} claim was declined. ${existing.decision.spoken || existing.decision.reason} Do you want to contest it?`);
      const k = await ask(tok, [{ k: 'yes', t: 'Yes, I want to contest it' }, { k: 'no', t: 'No, that\'s fine' }]);
      if (k === 'yes') return contestFlow(tok, existing, true);
      return endCall(tok, 'info');
    }
    if (['Approved', 'Payment Pending', 'Reimbursed'].includes(existing.status)) return duplicateFlow(tok, existing);
    await say(tok, `Hi ${first()}. Your ${m} claim is ${DRIVER_STATUS[existing.status][0].toLowerCase()}. You can follow it in your Grab app, under My support requests.`);
    await ask(tok, [{ k: 'ok', t: 'Okay, thanks' }]); return endCall(tok, 'info');
  }
  if (fromDraft) {
    await say(tok, `Welcome back, ${first()}. We got cut off. Let me pick up your ${o.merchant} parking claim.`);
    c.intent = 'Parking fee claim';
    return eligibilityFlow(tok, o);
  }
  if (c.entryIntent === 'parking') {
    // D1: the driver already said why they're calling by tapping "Paid for parking?"
    c.intent = 'Parking fee claim';
    await sysLine(tok, 'Topic chosen in Help: parking fee reimbursement');
    await say(tok, onPhone()
      ? `Hi ${first()}, it's the Grab support assistant.${phoneHello()} You're calling about parking for ${o.merchant} at ${o.pickup.name}. Let me check the order.`
      : `Hi ${first()}. You're calling about parking for ${o.merchant} at ${o.pickup.name}. Let me check the order.`);
    return eligibilityFlow(tok, o, true);
  }
  return intentFlow(tok, o);
}

async function unverifiedFlow(tok, o) {
  ui.call.verified = false;
  await sysLine(tok, 'Could not verify the driver: app session expired. Claim details and payments are locked on this call.');
  await say(tok, 'Hi. Your app session has expired, so I can\'t confirm it\'s you or look up claims. Please sign in again, then call back.');
  const k = await ask(tok, [{ k: 'ok', t: 'Okay, I\'ll sign in again' }, { k: 'policy', t: 'What parking can I claim?' }]);
  if (k === 'policy') await say(tok, `Parking at pickup or drop-off is covered up to ${money(SOP.autoApproveLimit)} per order, with proof, if you claim within ${SOP.filingWindowHours} hours.`);
  else await say(tok, 'Thanks. Talk soon.');
  return endCall(tok, 'auth');
}

async function intentFlow(tok, o) {
  const c = ui.call;
  await say(tok, `Hi ${first()}, it's the Grab support assistant.${phoneHello()} How can I help with your ${o.merchant} order?`);
  const k = await ask(tok, [
    { k: 'park', t: 'I paid for parking at the pickup. Can I get it back?' },
    { k: 'park2', t: 'I want to claim the parking fee for this order' },
    { k: 'other', t: 'It\'s about something else on this order' },
  ]);
  if (k === 'other') return outOfScope(tok);
  c.intent = 'Parking fee claim';
  await sysLine(tok, 'Understood request: parking fee reimbursement (confidence 0.96)');
  return eligibilityFlow(tok, o);
}

async function outOfScope(tok) {
  await say(tok, 'I can only help with parking claims here. I\'ll take you back to this order\'s help options.');
  return endCall(tok, 'out_of_scope');
}

async function eligibilityFlow(tok, o, fromCard) {
  const c = ui.call;
  const el = checkEligibility(o);
  c.activity = 'Checking your job…';
  await showChecks(tok, 'Eligibility check', el.checks);
  c.activity = null;
  if (!el.ok) {
    const fail = el.checks.find(x => x.status === 'fail');
    await say(tok, `I can't open a claim for this order. ${clause(fail.sop)}`);
    return endCall(tok, 'info');
  }
  await say(tok, `It qualifies. Pickup or drop-off parking is covered up to ${money(SOP.autoApproveLimit)}, with proof. Shall I open a claim?`);
  const chips = [{ k: 'yes', t: 'Yes, open a claim' }, { k: 'no', t: 'No, not now' }];
  if (fromCard) chips.push({ k: 'other', t: 'It\'s about something else' });
  const k = await ask(tok, chips);
  if (k === 'other') return outOfScope(tok);
  if (k === 'no') {
    await say(tok, `Okay, nothing's opened. You can call back within ${SOP.filingWindowHours} hours of the delivery.`);
    return endCall(tok, 'info');
  }
  const claim = createClaim(o, c.channel);
  claim.transcript = c.lines; c.claimId = claim.id;
  await sysLine(tok, `Created claim ${claim.id}, linked to order ${o.id}`);
  sendUploadLink(claim); changed();
  await sysLine(tok, 'Sent the upload link to the driver app');
  await say(tok, onPhone()
    ? 'Done, your claim is open, and I\'ve sent the upload link to your Grab app. Add the receipt now, while we\'re on the call, or later?'
    : 'Done, your claim is open and the upload link is in your app. Add the receipt now, or later?');
  return evidenceLoop(tok, claim);
}

async function resumeFlow(tok, claim) {
  if (claim.pendingMismatch) {
    await say(tok, `Welcome back, ${first()}. The receipt you added looks like it's for your ${orderById(claim.pendingMismatch.toOrderId).merchant} claim. Move it there?`);
    const next = await mismatchFlow(tok, claim);
    if (next) return evidenceLoop(tok, claim, next);
    return;
  }
  const need = claim.infoRequest && claim.escalation ? `one more thing. Support asked for this: ${claim.infoRequest}` : 'the receipt.';
  await say(tok, `Welcome back, ${first()}. Your ${merchantOf(claim)} claim still needs ${need} Add it now?`);
  return evidenceLoop(tok, claim);
}

async function duplicateFlow(tok, claim) {
  ui.call.activity = 'Looking up your claims…';
  await showChecks(tok, 'Existing claim check', [{ label: 'No claim for this order yet', status: 'fail', detail: `${claim.id}, ${claim.status.toLowerCase()}`, sop: '6.1' }]);
  const state = claim.status === 'Reimbursed'
    ? `paid to your ${DRIVER.wallet} ${fmtDay(claim.payout.at).toLowerCase()}`
    : 'approved, but not paid yet. You\'ll get a notification when it is';
  ui.call.activity = null;
  logEvent(claim, 'AI assistant', 'Duplicate request blocked', 'Driver asked again about the same order. No new claim, no payment.');
  await say(tok, `Hi ${first()}. This order already has a claim for ${money(claim.amount)}, ${state}. Each order can have one parking claim, so I won't open another.`);
  await sysLine(tok, `Duplicate blocked: kept ${claim.id}, no new claim, no payment`);
  const k = await ask(tok, [{ k: 'ok', t: 'Okay, thanks' }, { k: 'show', t: 'Where can I see that claim?' }]);
  if (k === 'show') await say(tok, onPhone() ? 'In your Grab app, go to Account, then My support requests.' : 'It\'s under My support requests. I\'ll open it for you when we hang up.');
  else await say(tok, `Drive safe, ${first()}.`);
  return endCall(tok, 'info');
}

const OPENERS = [{ k: 'now', t: 'Add it now' }, { k: 'later', t: 'I\'ll add it later' }, { k: 'nophoto', t: 'I didn\'t take a photo of the receipt' }];
const ALT_CHIPS = [{ k: 'altyes', t: 'Yes, I\'ll send one' }, { k: 'altlater', t: 'Not yet, I\'ll look for it' }, { k: 'altnone', t: 'I can\'t get any proof' }];

async function evidenceLoop(tok, claim, chips = OPENERS) {
  let mode = 'primary';
  while (true) {
    const k = await ask(tok, chips);
    if (k === 'later') {
      await say(tok, `No problem. Use the link in your ${onPhone() ? 'Grab app ' : ''}notifications any time before ${fmtDeadline(proofDeadline(claim))}.`);
      return endCall(tok, 'saved');
    }
    if (k === 'nophoto') {
      await say(tok, 'That\'s okay. A Parking.sg screenshot, a card payment, or the car park\'s e-receipt also works. Do you have one?');
      mode = 'alt'; chips = ALT_CHIPS;
      continue;
    }
    if (k === 'altlater') {
      // D4: keep the claim open instead of declining; card payments can take a day or two to appear.
      scheduleProofReminder(claim);
      await say(tok, `No rush. Card payments can take a day or two to show. Send it before ${fmtDeadline(proofDeadline(claim))}, and I'll remind you the day before.`);
      return endCall(tok, 'saved');
    }
    if (k === 'altnone') return noProofDecline(tok, claim);
    await say(tok, onPhone()
      ? 'I\'ve sent a notification to your Grab app. Tap it to add the receipt. I\'ll stay on the line.'
      : 'I\'ve opened the upload screen. I\'ll wait.');
    const item = await waitEvidence(tok, claim, mode);
    if (!item) {
      await say(tok, onPhone() ? 'No worries. Want me to send the notification again, or will you add it later?' : 'No worries. Try again, or add it later?');
      chips = mode === 'alt' ? [{ k: 'altyes', t: 'Try again' }, ...ALT_CHIPS.slice(1)] : OPENERS;
      continue;
    }
    if (claim.escalation || item.correction) return agentReviewOnCall(tok, claim, item);
    const res = await evaluateOnCall(tok, claim, item);
    const next = await handleOutcome(tok, claim, res, item);
    if (!next) return;
    chips = next; mode = 'primary';
  }
}

/* A1 / D6: proof on an escalated claim, or a corrected reading, goes to an agent, not the automatic decision. */
async function agentReviewOnCall(tok, claim, item) {
  decideProof(claim, item);
  await sysLine(tok, item.correction ? 'Driver corrected the reading: sent to a support agent' : 'New proof on a claim with an agent: sent to that agent, no automatic decision');
  await say(tok, `${item.correction ? 'Thanks for the correction. A support agent will check it.' : 'Thanks. This goes to the support agent handling your claim.'} Want me to connect you now, or wait for their decision in the app?`);
  return offerAgent(tok, claim, false);
}

async function offerAgent(tok, claim, rejoin) {
  const k = await ask(tok, [{ k: 'connect', t: 'Connect me now' }, { k: 'notify', t: 'I\'ll wait for the decision' }]);
  if (k === 'connect') return transferFlow(tok, claim, { rejoin, holdChoice: false });
  logEvent(claim, 'Driver', 'Chose to get the decision as a notification', 'No live call');
  await say(tok, `Okay. You'll get the decision in the app. Drive safe, ${first()}.`);
  return endCall(tok, 'async');
}

async function evaluateOnCall(tok, claim, item) {
  // Decide first, narrate second. If the call ends mid-way, settlePendingEval() still applies and notifies.
  const res = evaluate(claim, item);
  ui.call.pendingEval = { claim, item, res, applied: false };
  await say(tok, 'Thanks. Checking it now.');
  const f = item.fields;
  ui.call.activity = 'Checking your receipt…';
  await sysLine(tok, item.legibility < SOP.minLegibility ? 'Read proof: text partly unreadable' : `Read proof: ${f.carPark}, ${sessionText(f)}, ${money(f.amount)}`);
  await showChecks(tok, 'Policy check', res.checks);
  ui.call.activity = null;
  applyResult(claim, res, item);
  ui.call.pendingEval.applied = true;
  return res;
}
function settlePendingEval(c) {
  const p = c && c.pendingEval; if (!p) return;
  c.pendingEval = null;
  if (!p.applied) applyResult(p.claim, p.res, p.item);
  notifyOutcome(p.claim, p.res);
}

/* Returns the next set of reply chips to keep collecting proof, or null when the call moves on. */
async function handleOutcome(tok, claim, res, item) {
  const f = item.fields;
  if (res.outcome === 'approve') {
    await say(tok, `All good. I've approved ${money(f.amount)} and started the payment to your ${DRIVER.wallet}. You'll get a notification ${onPhone() ? 'in the Grab app ' : ''}when it arrives.`);
    await ask(tok, [{ k: 'ok', t: 'Great, thanks' }]);
    await say(tok, claim.status === 'Reimbursed' ? `It's just been paid. Drive safe, ${first()}.` : `Drive safe, ${first()}.`);
    endCall(tok, 'resolved'); return null;
  }
  if (res.outcome === 'request_info') {
    await say(tok, 'I can\'t read this photo. Please retake it in good light, with the whole receipt showing.');
    return [{ k: 'now', t: 'Okay, I\'ll retake it' }, { k: 'later', t: 'I\'ll do it later' }, { k: 'nophoto', t: 'I don\'t have the receipt any more' }];
  }
  if (res.outcome === 'duplicate') {
    const d = claimById(res.duplicateOf);
    await say(tok, `That receipt is already used on your ${merchantOf(d)} claim${d.status === 'Reimbursed' ? ', which was paid' : ''}, so it can't be paid again. Do you have this order's receipt?`);
    return OPENERS;
  }
  if (res.outcome === 'mismatch') {
    await say(tok, `This receipt is from ${spoken(f.carPark)}. It looks like it's for your ${orderById(res.matchOrderId).merchant} claim, not this one. Move it there?`);
    return mismatchFlow(tok, claim);
  }
  if (res.outcome === 'decline') {
    await say(tok, `Sorry, I can't approve this. ${claim.decision.spoken} If you think that's wrong, you can contest it.`);
    const k = await ask(tok, [{ k: 'contest', t: 'I want to contest this' }, { k: 'ok', t: 'Okay, I understand' }]);
    if (k === 'contest') { await contestFlow(tok, claim, true); return null; }
    await say(tok, 'Understood. You can still contest it from the claim page. Drive safe.');
    endCall(tok, 'declined'); return null;
  }
  if (res.outcome === 'escalate') {
    await say(tok, res.why === 'limit'
      ? `The receipt checks out, but ${money(f.amount)} is above my ${money(SOP.autoApproveLimit)} limit, so a support agent needs to approve it.`
      : 'The parking time is just outside the delivery window, so a support agent needs to decide.');
    await transferFlow(tok, claim, { holdChoice: true }); return null;
  }
  return null;
}

async function mismatchFlow(tok, claim) {
  const pm = claim.pendingMismatch, mo = orderById(pm.toOrderId);
  const here = merchantOf(claim), place = pickupOf(claim);
  const k = await ask(tok, [{ k: 'yes', t: `Yes, move it to ${mo.merchant}` }, { k: 'no', t: `No, it's for ${here}` }]);
  if (k === 'yes') {
    const r = reassociate(claim, true);
    if (r.refused) {
      await sysLine(tok, `Move refused: ${pm.toClaimId} is already ${r.to ? r.to.status.toLowerCase() : 'closed'}`);
      await say(tok, `That claim is already decided, so I can't move it there. For ${here}, I still need the ${place} receipt. Add it now?`);
      changed(); return OPENERS;
    }
    await sysLine(tok, `Moved receipt to ${pm.toClaimId} after the driver confirmed. Re-checked against that claim.`);
    await say(tok, r.res.outcome === 'approve'
      ? `Done. It checks out, so your ${mo.merchant} claim is approved. For ${here}, I still need the ${place} receipt. Add it now?`
      : `Done, it's on your ${mo.merchant} claim now. For ${here}, I still need the ${place} receipt. Add it now?`);
    changed(); return OPENERS;
  }
  const r = reassociate(claim, false);
  escalate(claim, 'mismatch', { matchOrderId: r.pm.toOrderId, matchClaimId: r.pm.toClaimId }); changed();
  await say(tok, 'Okay, I\'ve kept it here. It doesn\'t match this order, so a support agent will check it.');
  await transferFlow(tok, claim, { holdChoice: true });
  return null;
}

async function noProofDecline(tok, claim) {
  const reason = 'No proof of payment was provided, and the policy needs at least one accepted form of proof.';
  claim.decision = { outcome: 'decline', by: 'AI assistant', at: iso(now()), reason, spoken: 'No proof of payment was sent.', sop: ['3.2'] };
  claim.status = 'Declined';
  logEvent(claim, 'AI assistant', 'Declined', `SOP v${SOP.version} §3.2: ${reason}`); changed();
  await say(tok, 'Then I can\'t approve it, as the policy needs proof of payment. If you find some later, you can contest the decision.');
  const k = await ask(tok, [{ k: 'contest', t: 'I want to contest this' }, { k: 'ok', t: 'Okay, I understand' }]);
  if (k === 'contest') return contestFlow(tok, claim, true);
  return endCall(tok, 'declined');
}

async function contestFlow(tok, claim, inCall) {
  if (!inCall) await say(tok, `Hi ${first()}. Your ${merchantOf(claim)} claim was declined. ${claim.decision.spoken || claim.decision.reason} Why should it be approved? I'll pass it on word for word.`);
  else await say(tok, 'Okay. Briefly, why should it be approved? I\'ll pass it on word for word.');
  const opts = claim.amount != null
    ? [{ k: 'r1', t: 'I went back to the restaurant to return a wrong item. The customer asked me to.' }, { k: 'r2', t: 'The time on the receipt is wrong' }]
    : [{ k: 'r1', t: 'I paid, but I lost the receipt' }, { k: 'r2', t: 'I think the decision is wrong' }];
  const r = await ask(tok, opts, { free: true });
  const statement = r.said;
  claim.contested = true;
  logEvent(claim, 'Driver', 'Contested decision', `"${statement}"`);
  escalate(claim, 'contest', { driverStatement: statement }); changed();
  await say(tok, 'Thanks, noted. I can\'t change this myself, so I\'m passing you to a support agent with everything you\'ve told me.');
  return transferFlow(tok, claim, { holdChoice: true });
}

/* Live handover. D3: the driver sees the expected wait and can choose to get the decision in the app instead. */
async function transferFlow(tok, claim, { rejoin = false, holdChoice = true } = {}) {
  const c = ui.call;
  await sysLine(tok, rejoin ? 'Reconnecting the driver to the support agent, with the full case' : 'Live handover started: transcript, summary, proof and order details sent with the call');
  c.phase = 'transferring';
  c.activity = `Waiting for a support agent, about ${QUEUE.expectedWaitMin} min`;
  const t = { id: 'T' + Date.now() + Math.random().toString(36).slice(2, 5), claimId: claim.id, status: 'ringing', at: iso(now()), rejoin };
  store.transfers.push(t); c.transferId = t.id;
  logEvent(claim, 'System', rejoin ? 'Driver calling back for the agent' : 'Live transfer to agent', 'Synchronous voice handover');
  if (!agentOnCall() && (!ui.agent.caseId || ui.agent.tab !== 'cases' || !claimById(ui.agent.caseId) || claimById(ui.agent.caseId).status !== 'Under Human Review')) { ui.agent.caseId = claim.id; ui.agent.tab = 'cases'; }
  const accepted = new Promise(res => { t.onAccept = res; });
  renderAll();
  if (window.innerWidth <= 960) toast('Incoming transfer: switch to Agent console to pick it up.');
  if (holdChoice) {
    await say(tok, `An agent should pick up in about ${QUEUE.expectedWaitMin} minute. Stay on the line, or get the decision in the app?`);
    if (t.status === 'ringing') {
      const pick = await Promise.race([accepted.then(() => 'accepted'), ask(tok, [{ k: 'stay', t: 'I\'ll stay on the line' }, { k: 'notify', t: 'Send me the decision' }])]);
      if (pick === 'accepted') { c.chips = []; c.resolve = null; renderDriver(); }
      else if (pick === 'notify') {
        t.status = 'left';
        c.activity = null;
        logEvent(claim, 'Driver', 'Chose to get the decision as a notification', 'Left the queue; the claim stays with an agent');
        await say(tok, 'Okay. Your claim stays with a support agent, and you\'ll get the decision in the app. Drive safe.');
        return endCall(tok, 'async');
      } else await accepted;
    }
  } else await accepted;
  guard(tok);
  // Handover: the assistant introduces the agent once, then leaves. From here it's a plain call between two people.
  c.chips = []; c.resolve = null; Voice.stopListening();
  await say(tok, `Connecting you to ${AGENT.name.split(' ')[0]} from Grab Support now.`);
  c.phase = 'agent'; c.activity = null;
  pushLine('sys', `Support Assistant left the call. ${AGENT.name} and the driver are talking directly.`);
  logEvent(claim, 'System', 'Assistant left the call', `${AGENT.name} is talking to the driver directly`);
  renderAll();
  humanListen(tok, c);
  await new Promise(res => { t.onEnd = res; }); guard(tok);
  t.status = 'ended';
  return endCall(tok, 'agent');
}

/* On the human part of the call the driver just talks: every sentence is transcribed, recorded and shown
   to the agent. Nothing is matched to options. Listening pauses while the agent's words are played. */
async function humanListen(tok, c) {
  if (c.humanLoop) return;
  c.humanLoop = true;
  const live = () => tok === flowToken && ui.call === c && c.phase === 'agent';
  try {
    while (live() && micActive()) {
      if (c.speaking) { await new Promise(r => setTimeout(r, 250)); continue; }
      c.listening = true; c.interim = ''; renderDriver();
      const r = await Voice.listen({ onInterim: t => { if (!live()) return; c.interim = t; const el = document.getElementById('interim'); if (el) el.textContent = t + '…'; else renderDriver(); } });
      c.listening = false; c.interim = '';
      if (!live()) break;
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'unsupported', 'start-failed', 'language-not-supported'].includes(r.error)) {
        Voice.setMode('sim'); toast('The microphone isn\'t available. Use the quick replies to talk to the agent.'); renderAll(); break;
      }
      if (r.text) { pushLine('driver', r.text, { audioUrl: r.audioUrl || null }); renderAll(); }
    }
  } finally {
    c.humanLoop = false;
    if (ui.call === c) { c.listening = false; renderDriver(); }
  }
}
/* The agent's typed message is read out to the driver in the agent's voice, with captions. */
async function speakAgentLine(c, text) {
  Voice.stopListening();
  if (!audioOn()) { pushLine('agent', text); renderAll(); return; }
  const line = pushLine('agent', ''); c.speaking = true; renderAll();
  await streamLine(line, text, 'agent', () => ui.call === c);
  c.speaking = false; renderAll();
  if (c.phase === 'agent' && micActive() && !c.humanLoop) humanListen(flowToken, c);
}
function agentOnCall() { return store.transfers.find(t => t.status === 'connected'); }

function endCall(tok, kind) {
  const c = ui.call; if (!c) return;
  c.activity = null;
  flowToken++;
  Voice.stopListening(); Voice.releaseMic();
  c.phase = 'ended'; c.endKind = kind; c.chips = []; c.speaking = c.thinking = c.listening = false;
  c.length = callClock();
  const claim = c.claimId && claimById(c.claimId);
  if (claim) logEvent(claim, 'System', 'Call ended', `Length ${c.length}`);
  renderAll();
}

function hangUp() {
  const c = ui.call; if (!c) return;
  Voice.stopAll();
  const claim = c.claimId && claimById(c.claimId);
  const t = c.transferId && store.transfers.find(x => x.id === c.transferId);
  if (t && ['ringing', 'connected'].includes(t.status)) t.status = 'left';
  if (c.waitEvidence) { c.waitEvidence = null; ui.sheet = null; c.minimized = false; }
  settlePendingEval(c);
  if (claim) logEvent(claim, 'Driver', 'Driver ended the call', '');
  endCall(null, 'hangup');
}

function dropCall() {
  const c = ui.call; if (!c || !['live', 'transferring', 'agent'].includes(c.phase)) return;
  flowToken++;
  Voice.stopAll(); Voice.releaseMic();
  c.phase = 'dropped'; c.chips = []; c.speaking = c.thinking = c.listening = false; c.resolve = null; c.activity = null;
  pushLine('sys', `Call disconnected at ${fmtTime(now())}. Claim and conversation saved.`);
  settlePendingEval(c);
  const claim = c.claimId && claimById(c.claimId);
  const t = c.transferId && store.transfers.find(x => x.id === c.transferId);
  if (t && ['ringing', 'connected'].includes(t.status)) { t.wasConnected = t.status === 'connected'; t.status = 'dropped'; }
  if (claim) {
    logEvent(claim, 'System', 'Call disconnected', `Claim kept in ${claim.status}`);
    notify('Your call ended unexpectedly', claim.status === 'Under Human Review'
      ? `Your ${merchantOf(claim)} claim is still with a support agent. Call back to reconnect, or wait for the decision here.`
      : `Your ${merchantOf(claim)} claim is saved. Pick up where you left off any time.`, claim.id, isOpen(claim) ? 'evidence' : 'claim');
  } else store.drafts[c.orderId] = c.lines;
  // If the upload screen was open, it stays open: proof sent now is checked without the call (AC-04).
  if (c.waitEvidence) { c.waitEvidence = null; c.minimized = false; }
  renderAll();
}

/* Proof sent outside a call: checked in the background (or routed to an agent) and the driver is notified. */
function asyncEvaluate(claim, item) {
  toast('Receipt sent. Checking it now.');
  renderAll();
  later(() => {
    const res = decideProof(claim, item);
    notifyOutcome(claim, res);
    renderAll();
  }, 1600);
}
function notifyOutcome(claim, res) {
  const m = merchantOf(claim);
  const n = {
    approve: ['Claim approved', `Your ${m} parking claim: ${money(claim.amount)} approved. We'll tell you when it's paid.`, 'claim'],
    decline: ['Claim not approved', `Your ${m} parking claim: ${claim.decision?.spoken || claim.decision?.reason} You can contest this decision.`, 'claim'],
    request_info: ['We need a clearer photo', `Your ${m} parking claim: ${claim.infoRequest}`, 'evidence'],
    mismatch: ['Is this the right claim?', `The receipt you added to your ${m} claim looks like it's for ${res.matchOrderId && orderById(res.matchOrderId).merchant}. Confirm before we move it.`, 'claim'],
    duplicate: ['Receipt already used', `That receipt is already used on another claim, so it can't be paid again. Add the receipt for ${m}.`, 'evidence'],
    escalate: ['A support agent will review your claim', `Your ${m} parking claim is with a support agent. We'll tell you the decision here.`, 'claim'],
    agent_review: ['Sent to your support agent', `Your ${m} parking claim: the agent handling it will review what you sent. We'll tell you the decision here.`, 'claim'],
  }[res.outcome];
  if (n) notify(n[0], n[1], claim.id, n[2]);
}

function showPush(n) {
  ui.push = n; renderDriver();
  clearTimeout(showPush.t); showPush.t = setTimeout(() => { if (ui.push === n) { ui.push = null; renderDriver(); } }, 4200);
}

/* ====================================================================
   Agent console
   ==================================================================== */
function renderAgent() {
  const root = $('#agent-col');
  keepState(root, () => {
    const a = ui.agent;
    root.innerHTML = `
      <div class="con-head"><div class="brand"><i></i><span class="brand-t">Support Console</span></div>
        <div class="con-tabs" role="tablist">${[['cases', 'Cases'], ['policy', 'Policy'], ['audit', 'Audit log']].map(([k, l]) => `<button role="tab" aria-selected="${a.tab === k}" data-act="agent-tab" data-t="${k}">${l}</button>`).join('')}</div>
        <div class="con-agent"><span class="who"><b>${AGENT.name}</b><br><span class="faint">${AGENT.role}</span></span><span class="avatar">${initials(AGENT.name)}</span></div></div>
      ${metricsHTML()}
      ${a.tab === 'cases' ? casesHTML() : a.tab === 'policy' ? policyHTML() : auditHTML()}`;
  });
}

function metricsHTML() {
  const handled = store.claims.filter(c => c.decision || c.escalation);
  const auto = handled.filter(c => !c.escalation && c.decision?.by === 'AI assistant');
  const esc_ = store.claims.filter(c => c.escalation);
  const blocked = store.claims.reduce((n, c) => n + c.events.filter(e => /Duplicate/.test(e.action)).length, 0);
  const rated = store.claims.filter(c => c.csat);
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
  return `<div class="metrics">
    <div class="metric"><div class="v num">${pct(auto.length, handled.length)}</div><div class="l">Resolved by the assistant alone (${auto.length} of ${handled.length})</div></div>
    <div class="metric"><div class="v num">${esc_.length}</div><div class="l">Handed to an agent</div></div>
    <div class="metric"><div class="v num">${blocked}</div><div class="l">Duplicate requests blocked</div></div>
    <div class="metric"><div class="v num">${pct(rated.filter(c => c.csat === 'yes').length, rated.length)}</div><div class="l">Drivers who said it was sorted (${rated.length} rated)</div></div></div>`;
}

function liveTransfer(claimId) { return [...store.transfers].reverse().find(t => t.claimId === claimId); }

function casesHTML() {
  const a = ui.agent;
  const ringing = store.transfers.filter(t => t.status === 'ringing');
  const onCall = store.transfers.filter(t => t.status === 'connected');
  const liveIds = [...ringing, ...onCall].map(t => t.claimId);
  const review = store.claims.filter(c => c.status === 'Under Human Review' && !liveIds.includes(c.id) && !(c.escalation && c.escalation.referred));
  const referred = store.claims.filter(c => c.status === 'Under Human Review' && !liveIds.includes(c.id) && c.escalation && c.escalation.referred);
  const waiting = store.claims.filter(c => isOpen(c) && c.escalation && !liveIds.includes(c.id));
  const grouped = [...review, ...referred, ...waiting];
  const rest = store.claims.filter(c => !liveIds.includes(c.id) && !grouped.includes(c));
  const item = (c, cls = '', note = '') => { const o = orderById(c.orderId); return `<button class="q-item ${cls}" data-act="agent-case" data-id="${c.id}" aria-current="${a.caseId === c.id}">
      <div class="t"><span>${c.id}</span>${cls ? '' : statusChip(c.status)}</div><div class="s">${note ? `<b>${esc(note)}</b> ` : ''}${esc(DRIVER.name)}, ${esc(o.merchant)}</div>${c.escalation && !c.escalation.resolvedAt ? `<div class="s">${esc(c.escalation.reason)}</div>` : ''}</button>`; };
  const queue = `<div class="queue" data-keep="queue">
      <h3>Incoming transfers</h3>${ringing.length ? ringing.map(t => item(claimById(t.claimId), 'ringing', t.rejoin ? 'Driver calling back.' : '')).join('') : '<div class="q-empty">None right now</div>'}
      ${onCall.length ? `<h3>On call</h3>${onCall.map(t => item(claimById(t.claimId))).join('')}` : ''}
      <h3>Needs review</h3>${review.length ? review.map(c => item(c)).join('') : '<div class="q-empty">Nothing waiting</div>'}
      ${waiting.length ? `<h3>Waiting for the driver</h3>${waiting.map(c => item(c)).join('')}` : ''}
      ${referred.length ? `<h3>Referred to a supervisor</h3>${referred.map(c => item(c)).join('')}` : ''}
      <h3>Other claims</h3>${rest.map(c => item(c)).join('')}</div>`;
  const c = a.caseId && claimById(a.caseId);
  return `<div class="con-body">${queue}<div class="case" data-keep="case">${c ? caseHTML(c) : `<div class="empty"><h2>No case open</h2><p>When the assistant hands a call over, it rings here with the transcript, summary, proof and order details already attached.</p></div>`}</div></div>`;
}

function summaryText(c) {
  const o = orderById(c.orderId);
  const out = [`${DRIVER.firstName} called about parking for order ${o.id}, ${o.merchant} at ${o.pickup.name}, and was verified from the app session.`];
  const ev = c.evidence[c.evidence.length - 1];
  if (ev) {
    const f = ev.fields;
    out.push(`The driver sent a ${EVIDENCE_TYPES[ev.type].label.toLowerCase()}: ${f.carPark}, ${sessionText(f)}, ${money(f.amount)}.`);
    if (ev.checks) {
      const pass = ev.checks.filter(x => x.status === 'pass').map(x => x.label.toLowerCase());
      const flag = ev.checks.filter(x => x.status !== 'pass').map(x => `${x.label.toLowerCase()} (${x.detail})`);
      if (pass.length) out.push(`Passed: ${pass.join('; ')}.`);
      if (flag.length) out.push(`Flagged: ${flag.join('; ')}.`);
    }
  } else out.push('No proof of payment has been sent.');
  const declined = c.events.find(e => e.actor === 'AI assistant' && e.action === 'Declined');
  if (declined) out.push(`The assistant declined it under ${declined.detail.replace(/\.$/, '')}.`);
  if (c.escalation?.driverStatement) out.push(`The driver contested, saying: "${c.escalation.driverStatement}"`);
  if (c.escalation) out.push(`Sent to an agent because: ${c.escalation.reason}`);
  return out.join(' ');
}

function caseHTML(c) {
  const o = orderById(c.orderId);
  const t = liveTransfer(c.id);
  const e = c.escalation;
  const review = c.status === 'Under Human Review';
  const others = store.claims.filter(x => x.id !== c.id);
  let banner = '';
  const busy = agentOnCall();
  if (t && t.status === 'ringing') banner = `<div class="banner ring"><div class="grow"><b>${t.rejoin ? 'The driver is calling back.' : 'Incoming transfer from the Support Assistant.'}</b> ${esc(DRIVER.name)} is on the line and waiting${t.rejoin ? ' to reconnect with you' : ''}. Everything below came with the call.${busy && busy.id !== t.id ? '<div class="faint" style="margin-top:4px">Finish your current call before taking this one.</div>' : ''}</div><button class="btn btn-primary" data-act="agent-accept" data-id="${t.id}" ${busy && busy.id !== t.id ? 'disabled title="You are already on a call"' : ''}>${I.phone.replace('<svg', '<svg width="16" height="16"')} Accept</button></div>`;
  else if (t && t.status === 'connected') {
    const af = AGENT.name.split(' ')[0];
    const phrases = [`Hi ${DRIVER.firstName}, it's ${af} from Grab Support. I've got your claim and everything you told the assistant.`, 'Give me a moment to check this.', 'Can you tell me a bit more about what happened?', 'Is there anything else I can help with?', `Thanks, ${DRIVER.firstName}. Drive safe.`];
    banner = `<div class="banner live"><div class="grow"><b>On the call with ${esc(DRIVER.name)}.</b> The assistant has left the call. Type what you want to say and the driver hears it in your voice; their replies appear in the conversation below.
      ${ui.agent.tell ? '<div class="tell">Decision saved. Tell the driver, then end the call.</div>' : ''}
      <div class="say"><input id="agent-say" placeholder="Say something to the driver" value="${esc(ui.agent.say)}" data-input="say"><button class="btn btn-ghost" data-act="agent-say" data-id="${c.id}">Say</button></div>
      <div class="phrases">${phrases.map(p => `<button class="phrase" data-act="agent-phrase" data-t="${esc(p)}">${esc(p.length > 46 ? p.slice(0, 44) + '…' : p)}</button>`).join('')}</div></div>
      <button class="btn btn-danger" data-act="agent-end" data-id="${t.id}">End call</button></div>`;
  }
  else if (review && t && ['dropped', 'left'].includes(t.status)) banner = `<div class="banner off"><div class="grow">The driver is no longer on the line (${t.status === 'dropped' ? 'call dropped. If they call back, it rings here so you can reconnect' : 'driver chose to get the decision in the app'}). Decide here and the driver gets it as a notification.</div></div>`;
  else if (review && e && e.referred) banner = `<div class="banner off"><div class="grow">Referred to a supervisor by ${esc(e.referred.by.replace('Agent ', ''))} at ${fmtTime(e.referred.at)}. The driver has been told a senior reviewer will decide.</div></div>`;
  else if (review) banner = `<div class="banner off"><div class="grow">Review without a call. The driver gets your decision as a notification.</div></div>`;
  else if (isOpen(c) && e) banner = `<div class="banner off"><div class="grow">Waiting for the driver. When they send what you asked for, it comes back to this queue, not to the automatic check.</div></div>`;

  return `
    <div class="case-head"><h2>${c.id}</h2>${statusChip(c.status)}<span class="chip grey">${esc(c.channel)} voice call</span><span class="faint">Opened ${fmtStamp(c.createdAt)}</span></div>
    ${banner}
    <div class="case-grid"><div>
      ${e ? `<div class="pane why"><h3>Why this came to you <span class="faint">SOP §${e.sop}${e.resolvedAt ? ', resolved' : ''}</span></h3><div>${esc(e.reason)}${e.previousType ? ` <span class="faint">(Earlier: ${esc(e.previousType.replace('_', ' '))}.)</span>` : ''}</div>
        <div class="faint" style="font-size:12.5px;margin-top:4px">§${e.sop}: ${esc(clause(e.sop))}</div>
        ${e.driverStatement ? `<div class="callout blue" style="margin-bottom:0">Driver says: "${esc(e.driverStatement)}"</div>` : ''}
        <div class="rec"><b>Recommended next action</b><div>${esc(e.recommended)}</div></div></div>` : ''}
      <div class="pane"><h3>Summary <span class="faint">Written by the assistant</span></h3><div>${esc(summaryText(c))}</div></div>
      <div class="pane"><h3>Proof and checks <span class="faint">${c.evidence.length} item${c.evidence.length === 1 ? '' : 's'}</span></h3>
        ${c.evidence.length ? c.evidence.map(ev => `<div class="ev-row"><div>${evHTML(ev)}</div><div><b>${esc(EVIDENCE_TYPES[ev.type].label)}</b><div class="muted" style="font-size:13px">${esc(ev.fields.carPark)}, ${esc(sessionText(ev.fields))}, ${money(ev.fields.amount)}${ev.fields.ref ? `, ref ${esc(ev.fields.ref)}` : ''}<br>Sent ${fmtStamp(ev.submittedAt)}</div>
          ${ev.checks ? checksHTML(ev.checks) .replace('class="checks"', 'class="checks" style="padding:6px 0 0;animation:none"') : ''}</div></div>`).join('') : '<div class="muted">No proof sent yet.</div>'}</div>
      <div class="pane"><h3>Conversation <span class="faint">Full transcript, all calls${(c.transcript || []).some(l => l.audioUrl) ? `, ${(c.transcript || []).filter(l => l.audioUrl).length} recorded answers` : ''}</span></h3><div class="tx" data-bottom>${(c.transcript || []).map(l => {
        if (l.who === 'checks') return `<div class="r sys"><span class="w">Check</span><span>${esc(l.text)}: ${l.checks.map(x => `${x.label} ${x.status === 'pass' ? 'passed' : x.status === 'warn' ? 'flagged' : 'failed'}`).join('; ')}</span></div>`;
        const who = { ai: 'Assistant', driver: 'Driver', agent: AGENT.name.split(' ')[0], sys: 'System' }[l.who];
        const play = l.who === 'driver' && (l.audioUrl || l.simulated) ? ` <button class="play-btn" data-act="play-rec" data-claim="${c.id}" data-line="${l.id}">${l.audioUrl ? 'Play recording' : 'Play (simulated voice)'}</button>` : '';
        return `<div class="r ${l.who}"><span class="w">${who}</span><span>${esc(l.text)}${l.unmatched ? ' <span class="faint">(not understood)</span>' : ''}${play}</span></div>`; }).join('')}</div></div>
    </div><div>
      <div class="pane"><h3>Driver</h3><dl class="kv"><dt>Name</dt><dd>${esc(DRIVER.name)}</dd><dt>Driver ID</dt><dd class="num">${DRIVER.id}</dd><dt>Vehicle</dt><dd>${DRIVER.vehicle.type}, ${DRIVER.vehicle.plate}</dd><dt>Phone</dt><dd>${DRIVER.phone}</dd>
        <dt>Identity</dt><dd>${DRIVER.auth.sessionValid ? '<span class="chip green">Verified</span>' : '<span class="chip amber">Not verified</span>'}</dd></dl>
        <div class="faint" style="font-size:12.5px;margin-top:6px">${esc(DRIVER.auth.method)}</div></div>
      <div class="pane"><h3>Order</h3><dl class="kv"><dt>Order</dt><dd class="num">${o.id}</dd><dt>Merchant</dt><dd>${esc(o.merchant)}</dd><dt>Pickup</dt><dd>${esc(o.pickup.name)}</dd><dt>Drop-off</dt><dd>${esc(o.dropoff.name)}</dd>
        <dt>Arrived</dt><dd>${fmtTime(o.arrivedPickup)}</dd><dt>Picked up</dt><dd>${fmtTime(o.pickedUp)}</dd><dt>Delivered</dt><dd>${fmtDay(o.delivered)}, ${fmtTime(o.delivered)}</dd><dt>Earnings</dt><dd>${money(o.earnings)}</dd></dl>
        ${o.notes.map(n => `<div class="callout amber" style="margin-bottom:0">${esc(n)}</div>`).join('')}</div>
      <div class="pane"><h3>Claim</h3><dl class="kv"><dt>Claim ID</dt><dd>${c.id}</dd><dt>Amount</dt><dd class="num">${c.amount == null ? 'No valid proof' : money(c.amount)}</dd><dt>Status</dt><dd>${statusChip(c.status)}</dd>
        <dt>Payout</dt><dd>${c.payout ? `${c.payout.status}${c.payout.status === 'Credited' ? ' ' + fmtTime(c.payout.at) : ''}` : 'None'}</dd></dl>
        ${c.payout ? `<div class="faint" style="font-size:12px;margin-top:6px">Idempotency key ${c.payout.key}</div>` : ''}</div>
      <div class="pane"><h3>Previous claims</h3>
        ${others.map(x => `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;font-size:13px"><span>${x.id}, ${esc(orderById(x.orderId).merchant)}</span><span>${money(x.amount)} ${statusChip(x.status)}</span></div>`).join('')}
        <div class="faint" style="font-size:12.5px;margin-top:6px">Last 90 days before these: ${DRIVER.history90d.claims} claims, all approved, ${money(DRIVER.history90d.total)} in total.</div></div>
      <div class="pane"><h3>Audit log</h3><div class="audit">${c.events.map(ev => `<div class="e"><span class="faint num">${fmtTime(ev.at)}</span><span><span class="a">${esc(ev.actor)}:</span> ${esc(ev.action)}${ev.detail ? `<div class="d">${esc(ev.detail)}</div>` : ''}</span></div>`).join('')}</div></div>
    </div></div>
    <div class="actionbar${review && !(t && t.status === 'ringing') ? '' : ' idle'}">${t && t.status === 'ringing' ? '<span class="faint">Accept the transfer to talk to the driver and decide.</span>' : review ? `
      <label class="sr" for="agent-note">Note to the driver</label>
      <textarea id="agent-note" data-input="note" placeholder="Note for the driver. Needed for every decision; it's read out and recorded.">${esc(ui.agent.note)}</textarea>
      ${(c.amount || 0) > AGENT.approvalLimit && !(e && e.referred)
        ? `<button class="btn btn-primary" data-act="agent-decide" data-a="refer">Refer to supervisor</button>`
        : `<button class="btn btn-primary" data-act="agent-decide" data-a="approve" ${c.amount == null ? 'disabled title="No valid proof, so no amount to approve"' : (c.amount || 0) > AGENT.approvalLimit ? 'disabled title="Above your approval limit"' : ''}>Approve ${c.amount == null ? '' : money(c.amount)}</button>`}
      <button class="btn btn-danger" data-act="agent-decide" data-a="decline">Decline</button>
      <button class="btn btn-ghost" data-act="agent-decide" data-a="info">Request more info</button>
      <span class="faint limit">You can approve up to ${money(AGENT.approvalLimit)} per claim. Overriding an automatic check is recorded with your note.</span>`
      : `<span class="faint">No action needed. This claim is ${c.status.toLowerCase()}${c.decision ? `, decided by ${esc(c.decision.by)}` : ''}.</span>`}</div>`;
}

function policyHTML() {
  const rows = [
    ['autoApproveLimit', 'Most the assistant can approve per order (S$)', '5.1', 0.5],
    ['filingWindowHours', 'Hours after delivery to open a claim', '2.2', 1],
    ['locationRadiusM', 'Car park distance from pickup or drop-off (m)', '4.1', 50],
    ['timeGraceMin', 'Minutes of leeway around pickup and delivery', '4.2', 1],
    ['ambiguousGapMin', 'Minutes beyond that which go to an agent', '4.3', 1],
    ['minLegibility', 'How readable a photo must be (0 to 1)', '3.3', 0.05],
  ];
  return `<div class="policy"><h2 style="margin:0 0 2px">${esc(SOP.title)}</h2><div class="muted" style="margin-bottom:6px">Version ${SOP.version}, effective ${SOP.effective}. The assistant applies these values exactly and can't make up its own.</div>
    <div class="callout blue" style="margin:0 0 14px">Read-only. Only the policy owner can change these values; agents can't raise the assistant's limits.</div>
    <table><thead><tr><th>Setting</th><th>Value</th><th>Rule it feeds</th></tr></thead><tbody>
    ${rows.map(([k, l, s, step]) => `<tr><td>${l}</td><td><input id="sop-${k}" type="number" step="${step}" value="${SOP[k]}" data-sop="${k}" aria-label="${l}" disabled></td><td class="muted">§${s}: ${esc(clause(s))}</td></tr>`).join('')}
    <tr><td>Accepted proof</td><td colspan="2" class="muted">Receipt photo (§3.1). Without one: ${SOP.alternativeEvidence.map(t => EVIDENCE_TYPES[t].label.toLowerCase()).join(', ')} (§3.2).</td></tr>
    <tr><td>Claims per order</td><td colspan="2" class="muted">${SOP.claimsPerOrder}. §6.1: ${esc(clause('6.1'))}</td></tr>
    <tr><td>Escalation</td><td colspan="2" class="muted">§7.1: ${esc(clause('7.1'))}</td></tr>
    </tbody></table></div>`;
}

function auditHTML() {
  const all = store.claims.flatMap(c => c.events.map(e => ({ ...e, claim: c.id }))).concat(sopLog).sort((a, b) => new Date(b.at) - new Date(a.at));
  return `<div class="audit-wrap"><table class="audit-table"><thead><tr><th>Time</th><th>Claim</th><th>Who</th><th>What happened</th></tr></thead><tbody>
    ${all.map(e => `<tr><td class="num" style="white-space:nowrap">${fmtStamp(e.at)}</td><td>${e.claim || '–'}</td><td>${esc(e.actor)}</td><td><b>${esc(e.action)}</b>${e.detail ? `<div class="muted">${esc(e.detail)}</div>` : ''}</td></tr>`).join('')}
  </tbody></table></div>`;
}
const sopLog = [];

/* ====================================================================
   Events
   ==================================================================== */
function navTo(screen, extra = {}) {
  ui.back.push({ screen: ui.screen, orderId: ui.orderId, claimId: ui.claimId });
  Object.assign(ui, { screen, ...extra });
  ui.sheet = null;
  renderDriver();
}
function openNotification(n) {
  n.read = true; ui.push = null;
  const c = ui.call;
  if (c && ['live', 'connecting'].includes(c.phase)) {
    if (c.resolve && c.chips.some(x => x.k === 'now') && n.claimId === c.claimId && n.link === 'evidence') { const r = c.resolve; c.resolve = null; r('now'); return; }
    toast('You\'re on a call. The link stays in your Inbox.'); renderDriver(); return;
  }
  if (c && ['ended', 'dropped'].includes(c.phase)) ui.call = null;
  const claim = claimById(n.claimId);
  navTo('claim', { claimId: claim.id, orderId: claim.orderId });
  if (n.link === 'evidence' && isOpen(claim) && !claim.pendingMismatch) { ui.sheet = { type: 'upload', claimId: claim.id, mode: 'primary', sel: null }; renderDriver(); }
}

const actions = {
  view: el => { ui.view = el.dataset.v; document.body.dataset.view = ui.view; renderDemoBar(); },
  reset: () => { resetDemo(); toast('Demo reset to the starting data.'); },
  signin: () => { DRIVER.auth.sessionValid = true; ui.call = null; renderAll(); toast('Signed in. You can call the assistant again.'); },
  drop: () => dropCall(),
  'scenario-go': () => {
    const sc = SCENARIOS.find(s => s.id === ui.scenario); if (!sc) return;
    resetDemo();                                  // every scenario starts from the same clean data
    if (sc.setup === 'authFail') DRIVER.auth.sessionValid = false;
    ui.view = 'driver'; document.body.dataset.view = 'driver';
    navTo('order', { orderId: sc.order }); renderDemoBar();
    toast('Scenario started from fresh demo data.');
  },
  nav: el => {
    const to = el.dataset.s;
    if (['home', 'history', 'wallet', 'account'].includes(to)) { ui.back = []; ui.screen = to; ui.sheet = null; renderDriver(); }
    else navTo(to);
  },
  back: () => { const p = ui.back.pop(); if (p) Object.assign(ui, p); else ui.screen = 'home'; renderDriver(); },
  'open-order': el => navTo('order', { orderId: el.dataset.id }),
  'open-claim': el => navTo('claim', { claimId: el.dataset.id }),
  'open-notif': el => openNotification(store.notifications.find(n => n.id === el.dataset.id)),
  'push-open': () => ui.push && openNotification(ui.push),
  'push-pin': () => {
    const c = ui.call; if (!c || !c.waitEvidence) return;
    c.minimized = true; ui.sheet = { type: 'upload', claimId: c.waitEvidence.claimId, mode: c.waitEvidence.mode || 'primary', sel: null };
    renderDriver();
  },
  help: el => { ui.sheet = { type: 'help', step: 'topics', orderId: el.dataset.id }; renderDriver(); },
  'help-topic': el => { ui.sheet = { type: 'help', step: 'contact', orderId: el.dataset.id }; renderDriver(); },
  'help-back': () => { ui.sheet = { type: 'help', step: 'topics', orderId: ui.sheet.orderId }; renderDriver(); },
  'help-contact': el => { ui.sheet = { type: 'help', step: 'contact', orderId: el.dataset.id }; renderDriver(); },
  'help-pickjob': () => { ui.sheet = { type: 'pickjob' }; renderDriver(); },
  listen: el => { if (!Voice.canSpeak()) { toast('Speech isn\'t available in this browser.'); return; } Voice.stopSpeaking(); Voice.speak(el.dataset.text, 'agent', null, { force: true, volume: 1 }); },
  'sheet-scrim': (el, e) => { if (e.target === el) { ui.sheet = null; renderDriver(); } },
  'sheet-close': () => closeSheet(),
  legacy: () => toast('Opens the existing help flow for this topic. Unchanged in this prototype.'),
  telephony: () => toast('The phone line reaches the same assistant. It isn\'t connected in this prototype.'),
  'call-start': el => startCall(el.dataset.id, { intent: el.dataset.intent, channel: el.dataset.channel }),
  chip: el => { const c = ui.call; if (ui.muted) { toast('You\'re on mute. Unmute to reply.'); return; } Voice.stopListening(); if (c && c.resolve) { const r = c.resolve; c.resolve = null; r(el.dataset.k); } },
  mute: () => {
    ui.muted = !ui.muted;
    const c = ui.call;
    if (ui.muted) Voice.stopListening();
    else if (c && c.phase === 'agent' && micActive()) humanListen(flowToken, c);
    else if (c && c.resolve && micActive()) listenLoop(flowToken, c.askId, c.chips, { free: c.free });
    renderDriver();
  },
  'play-rec': el => {
    const claim = claimById(el.dataset.claim); const l = claim && (claim.transcript || []).find(x => String(x.id) === el.dataset.line);
    if (!l) return;
    if (l.audioUrl && !l.audioUrl.startsWith('fake:')) new Audio(l.audioUrl).play().catch(() => toast('Couldn\'t play the recording.'));
    else if (Voice.canSpeak()) Voice.speak(l.text, 'driver', null, { force: true, volume: 1 });
  },
  speaker: () => { ui.speaker = !ui.speaker; Voice.S.speaker = ui.speaker; renderDriver(); toast(ui.speaker ? 'Speaker on: full volume.' : 'Speaker off: quieter, like holding the phone to your ear.'); },
  dial: el => { ui.sheet = null; ui.dialer = { orderId: el.dataset.id }; renderDriver(); },
  'dial-call': () => { const id = ui.dialer.orderId; ui.dialer = null; startCall(id, { intent: 'parking', channel: 'Phone' }); },
  'dial-cancel': () => { ui.dialer = null; renderDriver(); },
  redial: el => { ui.call = null; startCall(el.dataset.id, { intent: 'parking', channel: 'Phone' }); },
  keypad: () => { if (ui.call) { ui.call.keypadOpen = !ui.call.keypadOpen; renderDriver(); } },
  dtmf: el => {
    const c = ui.call; if (!c) return;
    const d = el.dataset.d;
    c.dialed = ((c.dialed || '') + d).slice(-10);
    const idx = Number(d) - 1;
    if (c.resolve && c.chips[idx]) { Voice.stopListening(); const r = c.resolve; c.resolve = null; r({ k: c.chips[idx].k, keypad: d }); }
    else if (c.menuOpen && /[1-9]/.test(d)) { c.pendingKey = d; Voice.stopSpeaking(); }   // pressed during the menu: answer straight away
    renderDriver();
  },
  'pcall-done': () => { const c = ui.call; ui.call = null; if (c && c.claimId) navTo('claim', { claimId: c.claimId }); renderAll(); },
  hangup: () => hangUp(),
  'mini-return': () => { const c = ui.call; if (c.waitEvidence) { const w = c.waitEvidence; c.waitEvidence = null; w.res(null); } else { c.minimized = false; ui.sheet = null; renderDriver(); } },
  'call-close': () => { const c = ui.call; ui.call = null; if (c.endKind === 'out_of_scope') ui.sheet = { type: 'help', step: 'topics', orderId: c.orderId }; renderAll(); },
  'call-view-claim': () => { const id = ui.call.claimId; ui.call = null; navTo('claim', { claimId: id }); renderAll(); },
  csat: el => {
    const c = ui.call; const claim = c.claimId && claimById(c.claimId);
    (claim || c).csat = el.dataset.v;
    if (claim) logEvent(claim, 'Driver', 'Rated the call', el.dataset.v === 'yes' ? 'Issue sorted' : 'Issue not sorted');
    renderAll();
  },
  'open-upload': el => { ui.sheet = { type: 'upload', claimId: el.dataset.id, mode: 'primary', sel: null }; renderDriver(); },
  'up-mode': el => { ui.sheet.mode = el.dataset.m; ui.sheet.sel = null; renderDriver(); },
  pick: el => { ui.sheet.sel = { ...SAMPLE_EVIDENCE.find(e => e.id === el.dataset.id) }; ui.sheet.correcting = false; renderDriver(); },
  'clear-sel': () => { ui.sheet.sel = null; ui.sheet.correcting = false; renderDriver(); },
  'correct-open': () => { Object.assign(ui.sheet, { correcting: true, corrField: 'amount', corrValue: '' }); renderDriver(); },
  'correct-cancel': () => { ui.sheet.correcting = false; renderDriver(); },
  'send-correction': () => {
    const s = ui.sheet; const val = (s.corrValue || '').trim();
    if (!val) { toast('Type what it should say.'); return; }
    if (s.corrField === 'amount' && !(Number(val.replace(/[^\d.]/g, '')) > 0)) { toast('Enter the amount as a number, for example 2.80.'); return; }
    const f = s.sel.fields;
    const read = s.corrField === 'amount' ? money(f.amount) : s.corrField === 'time' ? sessionText(f) : f.carPark;
    s.sel = { ...s.sel, correction: { field: s.corrField, value: s.corrField === 'amount' ? val.replace(/[^\d.]/g, '') : val, read } };
    actions['send-proof']();
  },
  'send-other': () => {
    // D5: the driver picks the matching claim before anything is sent (driver-confirmed, AC-12).
    const s = ui.sheet, here = claimById(s.claimId), pc = precheck(here, s.sel);
    if (!pc || !pc.matchClaim || !isOpen(pc.matchClaim)) { toast('That claim is no longer waiting for a receipt.'); return; }
    const target = pc.matchClaim;
    const item = attachEvidence(target, s.sel);
    logEvent(target, 'Driver', 'Chose the matching claim before sending', `From the ${merchantOf(here)} upload screen`);
    s.sel = null; s.correcting = false;
    toast(`Added to your ${merchantOf(target)} claim. Now add the receipt for ${merchantOf(here)}.`);
    asyncEvaluate(target, item);
  },
  'send-proof': () => {
    const s = ui.sheet, claim = claimById(s.claimId);
    if (!isOpen(claim)) { toast(`Claim ${claim.id} isn't waiting for proof any more.`); ui.sheet = null; renderDriver(); return; }
    const item = attachEvidence(claim, s.sel);
    claim.infoRequest = null;
    ui.sheet = null;
    const c = ui.call;
    if (c && c.waitEvidence && c.waitEvidence.claimId === claim.id) { const w = c.waitEvidence; c.waitEvidence = null; w.res(item); }
    else asyncEvaluate(claim, item);
  },
  contest: el => { const claim = claimById(el.dataset.id); startCall(claim.orderId, { contest: true }); },
  'mm-yes': el => {
    const claim = claimById(el.dataset.id);
    const r = reassociate(claim, true); if (!r) return;
    if (r.refused) { toast('That claim is already decided, so the receipt wasn\'t moved.'); renderAll(); return; }
    toast(`Moved to your ${merchantOf(r.to)} claim and checked again.`);
    if (r.res.outcome !== 'approve') notifyOutcome(r.to, r.res);
    renderAll();
  },
  'mm-no': el => {
    const claim = claimById(el.dataset.id);
    const r = reassociate(claim, false); if (!r) return;
    escalate(claim, 'mismatch', { matchOrderId: r.pm.toOrderId, matchClaimId: r.pm.toClaimId });
    notify('A support agent will review your claim', `Your ${merchantOf(claim)} claim: the receipt doesn't match this order, so a person will check it.`, claim.id);
    renderAll();
  },
  'agent-tab': el => { ui.agent.tab = el.dataset.t; renderAgent(); },
  'agent-case': el => { ui.agent.caseId = el.dataset.id; ui.agent.note = ''; renderAgent(); },
  'agent-accept': el => {
    const t = store.transfers.find(x => x.id === el.dataset.id); if (!t || t.status !== 'ringing') return;
    const busy = agentOnCall();
    if (busy && busy.id !== t.id) { toast('Finish your current call before taking another.'); return; }   // A7
    t.status = 'connected';
    logEvent(claimById(t.claimId), `Agent ${AGENT.name}`, 'Accepted transfer', 'Joined the call with full context');
    t.onAccept && t.onAccept();
    renderAll();
  },
  'agent-say': el => {
    const text = ui.agent.say.trim(); const c = ui.call;
    const caseId = (el && el.dataset && el.dataset.id) || ui.agent.caseId;
    if (!text || !c || c.phase !== 'agent' || c.claimId !== caseId) { if (text) toast('You can only speak on the case you\'re on a call for.'); return; }   // A7
    ui.agent.say = ''; ui.agent.tell = false;
    speakAgentLine(c, text);
    renderAll();
  },
  'agent-phrase': el => { ui.agent.say = el.dataset.t; actions['agent-say']({ dataset: { id: ui.agent.caseId } }); },
  'agent-end': el => {
    const t = store.transfers.find(x => x.id === el.dataset.id);
    if (!t || t.status !== 'connected' || !t.onEnd) return;
    logEvent(claimById(t.claimId), `Agent ${AGENT.name}`, 'Ended the call', '');
    ui.agent.tell = false;
    t.onEnd(); renderAll();
  },
  'human-reply': el => {
    const c = ui.call; if (!c || c.phase !== 'agent') return;
    if (ui.muted) { toast('You\'re on mute. Unmute to reply.'); return; }
    const text = el.dataset.t; const simulated = Voice.S.mode === 'sim' && voiceOn();
    pushLine('driver', text, { simulated }); renderAll();
    if (simulated && PACE() !== 0) Voice.speak(text, 'driver');
  },
  'agent-decide': el => {
    const claim = claimById(ui.agent.caseId); const action = el.dataset.a; const note = ui.agent.note.trim();
    const r = agentDecide(claim, action, note);   // permissions and state are enforced in the engine
    if (!r.ok) { toast(r.error); renderAll(); document.getElementById('agent-note')?.focus(); return; }
    ui.agent.note = '';
    const t = liveTransfer(claim.id);
    if (t && t.status === 'connected') {
      // The driver is on the line: the agent tells them, in their own words. A suggested sentence is filled in.
      ui.agent.say = {
        approve: `I've approved ${money(claim.amount)}. ${note} The payment is on its way to your ${DRIVER.wallet}.`,
        decline: `I'm sorry, I can't approve it. ${note} You'll also get this in your notifications.`,
        info: `I need one more thing: ${note} I've sent you the upload link.`,
        refer: 'This is above what I can approve, so a senior reviewer will decide. You\'ll get their decision in the app.',
      }[action];
      ui.agent.tell = true;
      toast('Decision saved. Tell the driver, then end the call.');
    } else toast({ approve: 'Approved. Payout started.', decline: 'Declined. The driver has been told why.', info: 'Request sent to the driver.', refer: 'Referred to a supervisor. The driver has been told.' }[action]);
    renderAll();
  },
};

function resetDemo() {
  flowToken++;
  Voice.stopAll(); Voice.releaseMic();
  resetStore();
  sopLog.length = 0;
  Object.assign(ui, { screen: 'home', orderId: null, claimId: null, back: [], sheet: null, call: null, push: null,
    agent: { tab: 'cases', caseId: null, note: '', say: '' }, muted: false, speaker: false, dialer: null });
  Voice.S.speaker = false;
  seen.call = seen.sheet = seen.push = null;
  renderAll();
}

function closeSheet() {
  const c = ui.call;
  if (c && c.waitEvidence) { const w = c.waitEvidence; c.waitEvidence = null; w.res(null); return; }
  ui.sheet = null; renderDriver();
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) fn(el, e);
});
document.addEventListener('input', e => {
  const k = e.target.dataset.input;
  if (k) ui.agent[k] = e.target.value;
  const sk = e.target.dataset.sinput;
  if (sk && ui.sheet) ui.sheet[sk] = e.target.value;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'agent-say') actions['agent-say']({ dataset: { id: ui.agent.caseId } });
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.change === 'scenario') { ui.scenario = t.value; renderDemoBar(); }
  if (t.dataset.change === 'voice') {
    Voice.setMode(t.value);
    const c = ui.call;
    if (t.value === 'off' || t.value === 'sim') Voice.stopListening();
    if (c) c.recorded = c.recorded || t.value === 'mic';
    if (t.value === 'mic' && c && c.phase === 'agent') Voice.ensureMic().then(() => humanListen(flowToken, c)).catch(() => {});
    else if (t.value === 'mic' && c && c.resolve) Voice.ensureMic().then(() => listenLoop(flowToken, c.askId, c.chips, { free: c.free })).catch(() => { Voice.setMode('sim'); toast('Microphone blocked. Using the simulated driver voice.'); renderAll(); });
    toast({ mic: 'The driver answers by speaking. Answers are recorded.', sim: 'Tapped replies are spoken in the driver\'s voice.', off: 'Voice off. Replies are tapped.' }[t.value]);
    renderAll();
  }
  if (t.dataset.sinput && ui.sheet) { ui.sheet[t.dataset.sinput] = t.value; if (t.tagName === 'SELECT') renderDriver(); }
  if (t.dataset.sop) {
    const r = t.value.trim() === '' ? { ok: false, error: 'Enter a value.' } : setSopValue(t.dataset.sop, Number(t.value), 'agent');
    if (!r.ok) { toast(r.error); renderAgent(); return; }
    if (!r.unchanged) {
      sopLog.push({ at: iso(now()), actor: `Agent ${AGENT.name}`, action: 'Policy value changed', detail: `${t.dataset.sop}: ${r.old} to ${SOP[t.dataset.sop]}. Policy is now v${r.version}.` });
      toast(`Policy updated to v${r.version}. The next check uses it.`);
    }
    renderAgent();
  }
  if (t.matches('[data-file]') && t.files[0]) {
    const s = ui.sheet, claim = claimById(s.claimId), o = orderById(claim.orderId), file = t.files[0];
    // Same file -> same reference, so one photo can't be paid on two claims.
    const fp = [...`${file.name}|${file.size}|${file.lastModified}`].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36).toUpperCase();
    const at = (iso, min) => new Date(new Date(iso).getTime() + min * 6e4).toISOString();
    // Simulated extraction: reads the photo as a receipt from this order's pickup car park.
    s.sel = { id: 'upload', uid: undefined, type: t.dataset.type || (s.mode === 'primary' ? 'receipt' : 'parkingsg'), title: t.files[0].name, imgUrl: URL.createObjectURL(t.files[0]), legibility: 0.93,
      fields: { carPark: `${o.pickup.name} Car Park`, place: o.pickup, entry: at(o.arrivedPickup, -3), exit: at(o.pickedUp, 4), amount: o.typicalFee, ref: 'IMG-' + fp } };
    renderDriver();
  }
});

setInterval(() => {
  const el = document.getElementById('call-timer'); if (el && ui.call) el.textContent = callClock();
}, 1000);
window.addEventListener('resize', () => document.documentElement.style.setProperty('--bar-h', $('#demo-bar').offsetHeight + 'px'));

document.body.dataset.view = ui.view;
renderAll();
