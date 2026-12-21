/* Mock data for the prototype. Everything here stands in for existing Grab
   services (driver profile, order management, CRM, SOP knowledge base). */

// The prototype runs on a fixed mock clock: Mon 21 Dec 2026, 3:40 pm SGT.
const MOCK_NOW = new Date('2026-12-21T15:40:00+08:00').getTime();
const PAGE_START = Date.now();
function now() { return new Date(MOCK_NOW + (Date.now() - PAGE_START)); }

const DRIVER = {
  id: 'DAX-SG-204173',
  name: 'Tan Wei Jie',
  firstName: 'Wei Jie',
  phone: '+65 9*** 4821',
  vehicle: { type: 'Car', model: 'Honda Fit', plate: 'SNB 4821 K' },
  tier: 'GrabFood Partner, Gold',
  wallet: 'Cash Wallet',
  joined: 'Mar 2023',
  // FR-03: reuse the app's existing signed-in session. No new auth is built.
  auth: { method: 'Signed-in app session and registered device', verifiedAt: null, sessionValid: true },
  history90d: { claims: 6, approved: 6, declined: 0, total: 17.40 },
};

const AGENT = { name: 'Priya Nair', role: 'Driver Support, Level 2', approvalLimit: 50 };
// Mock queue estimate shown to drivers waiting for an agent (would come from agent routing in production).
const QUEUE = { expectedWaitMin: 1 };

// Places used for orders and evidence (lat/lng for the 300 m location rule).
const PLACES = {
  chinatownPoint: { name: 'Chinatown Point', lat: 1.28500, lng: 103.84460 },
  upperCrossSt:   { name: 'Upper Cross Street (URA)', lat: 1.28555, lng: 103.84600 },
  pinnacle:       { name: 'The Pinnacle@Duxton, Cantonment Rd', lat: 1.27660, lng: 103.84130 },
  tampinesMall:   { name: 'Tampines Mall', lat: 1.35250, lng: 103.94470 },
  tampinesSt81:   { name: 'Blk 823 Tampines St 81', lat: 1.34780, lng: 103.93700 },
  rafflesCity:    { name: 'Raffles City', lat: 1.29370, lng: 103.85310 },
  suntec:         { name: 'Suntec Tower 3, Temasek Blvd', lat: 1.29500, lng: 103.85900 },
  mbs:            { name: 'Marina Bay Sands', lat: 1.28340, lng: 103.86070 },
  oneRafflesQuay: { name: 'One Raffles Quay', lat: 1.28100, lng: 103.85100 },
  jewel:          { name: 'Jewel Changi Airport', lat: 1.36020, lng: 103.98980 },
  changiBizPark:  { name: 'Changi Business Park Central 1', lat: 1.33490, lng: 103.96400 },
  vivocity:       { name: 'VivoCity', lat: 1.26440, lng: 103.82230 },
  keppelBay:      { name: 'Keppel Bay Tower', lat: 1.26620, lng: 103.81280 },
};

// Completed deliveries (FR-04 order context).
const ORDERS = [
  {
    id: 'GF-21D-7K2Q4', merchant: 'Song Fa Bak Kut Teh', pickup: PLACES.chinatownPoint, dropoff: PLACES.pinnacle,
    arrivedPickup: '2026-12-21T12:41:00+08:00', pickedUp: '2026-12-21T12:52:00+08:00', delivered: '2026-12-21T13:14:00+08:00',
    earnings: 9.40, items: 3, typicalFee: 2.40, notes: [],
  },
  {
    id: 'GF-21D-3M8T1', merchant: 'Ya Kun Kaya Toast', pickup: PLACES.tampinesMall, dropoff: PLACES.tampinesSt81,
    arrivedPickup: '2026-12-21T10:04:00+08:00', pickedUp: '2026-12-21T10:12:00+08:00', delivered: '2026-12-21T10:33:00+08:00',
    earnings: 7.80, items: 2, typicalFee: 1.80, notes: [],
  },
  {
    id: 'GF-21D-9P5W6', merchant: 'Din Tai Fung', pickup: PLACES.rafflesCity, dropoff: PLACES.suntec,
    arrivedPickup: '2026-12-21T11:20:00+08:00', pickedUp: '2026-12-21T11:31:00+08:00', delivered: '2026-12-21T11:47:00+08:00',
    earnings: 8.60, items: 4, typicalFee: 3.21, notes: [],
  },
  {
    id: 'GF-21D-4H1N8', merchant: 'Black Tap', pickup: PLACES.mbs, dropoff: PLACES.oneRafflesQuay,
    arrivedPickup: '2026-12-21T12:20:00+08:00', pickedUp: '2026-12-21T14:05:00+08:00', delivered: '2026-12-21T14:31:00+08:00',
    earnings: 11.20, items: 6, typicalFee: 12.80,
    notes: ['Merchant delay: food ready 1 h 45 min after driver arrived (logged by merchant at 2:03 pm)'],
  },
  {
    id: 'GF-21D-6R3V2', merchant: 'Paris Baguette', pickup: PLACES.jewel, dropoff: PLACES.changiBizPark,
    arrivedPickup: '2026-12-21T08:52:00+08:00', pickedUp: '2026-12-21T09:01:00+08:00', delivered: '2026-12-21T09:18:00+08:00',
    earnings: 12.50, items: 2, typicalFee: 2.14, notes: [],
  },
  {
    id: 'GF-20D-2L9X5', merchant: 'Haidilao Hot Pot', pickup: PLACES.vivocity, dropoff: PLACES.keppelBay,
    arrivedPickup: '2026-12-20T18:21:00+08:00', pickedUp: '2026-12-20T18:34:00+08:00', delivered: '2026-12-20T18:52:00+08:00',
    earnings: 9.10, items: 5, typicalFee: 3.80, notes: [],
  },
];

/* Reimbursement SOP. The PRD has no real values, so these are realistic mock
   values. Agents can edit them in the console (FR-09: configurable SOP). */
const SOP = {
  version: '2.3',
  title: 'Driver parking fee reimbursement, Singapore',
  effective: '1 Nov 2026',
  eligibleVehicles: ['Car', 'Motorcycle'],
  autoApproveLimit: 10.00,     // §5.1 AI may approve up to this; above goes to an agent
  filingWindowHours: 72,       // §2.2 claim must be opened within this of delivery
  locationRadiusM: 300,        // §4.1 car park within this distance of pickup or drop-off
  timeGraceMin: 10,            // §4.2 session must overlap pickup→drop-off window ± grace
  ambiguousGapMin: 20,         // §4.3 gap up to this beyond grace is a judgement call → agent
  minLegibility: 0.80,         // §3.3 photo must be readable
  claimsPerOrder: 1,           // §6.1 one parking claim per order
  primaryEvidence: ['receipt'],
  alternativeEvidence: ['parkingsg', 'card', 'ereceipt'],
};

const EVIDENCE_TYPES = {
  receipt:   { label: 'Car park receipt photo', primary: true },
  parkingsg: { label: 'Parking.sg session screenshot', primary: false },
  card:      { label: 'Card or NETS transaction', primary: false },
  ereceipt:  { label: 'Car park operator e-receipt', primary: false },
};

/* Sample photos in the driver's gallery. "fields" is what the assistant reads
   off the image (simulated extraction). */
const SAMPLE_EVIDENCE = [
  { id: 'ev-ctp', type: 'receipt', title: 'Chinatown Point car park receipt',
    fields: { carPark: 'Chinatown Point Car Park', place: PLACES.chinatownPoint, entry: '2026-12-21T12:38:00+08:00', exit: '2026-12-21T13:16:00+08:00', amount: 2.40, ref: 'CP-118204' }, legibility: 0.96 },
  { id: 'ev-ctp-blur', type: 'receipt', title: 'Chinatown Point receipt (blurry)',
    fields: { carPark: 'Chinatown Point Car Park', place: PLACES.chinatownPoint, entry: null, exit: null, amount: null, ref: null }, legibility: 0.41 },
  { id: 'ev-tm', type: 'receipt', title: 'Tampines Mall car park receipt',
    fields: { carPark: 'Tampines Mall Car Park', place: PLACES.tampinesMall, entry: '2026-12-21T09:58:00+08:00', exit: '2026-12-21T10:41:00+08:00', amount: 1.80, ref: 'TM-552310' }, legibility: 0.94 },
  { id: 'ev-mbs', type: 'receipt', title: 'Marina Bay Sands car park receipt',
    fields: { carPark: 'Marina Bay Sands Car Park', place: PLACES.mbs, entry: '2026-12-21T12:16:00+08:00', exit: '2026-12-21T14:09:00+08:00', amount: 12.80, ref: 'MBS-90217' }, legibility: 0.92 },
  { id: 'ev-jewel', type: 'receipt', title: 'Jewel Changi car park receipt',
    fields: { carPark: 'Jewel Changi Airport Car Park', place: PLACES.jewel, entry: '2026-12-21T10:02:00+08:00', exit: '2026-12-21T10:26:00+08:00', amount: 2.14, ref: 'JCA-44871' }, legibility: 0.95 },
  { id: 'ev-vivo', type: 'receipt', title: 'VivoCity car park receipt',
    fields: { carPark: 'VivoCity Car Park', place: PLACES.vivocity, entry: '2026-12-20T18:17:00+08:00', exit: '2026-12-20T18:39:00+08:00', amount: 3.80, ref: 'VC-339018' }, legibility: 0.97 },
  { id: 'ev-psg', type: 'parkingsg', title: 'Parking.sg session, Upper Cross St',
    fields: { carPark: 'Upper Cross Street (URA coupon area)', place: PLACES.upperCrossSt, entry: '2026-12-21T12:39:00+08:00', exit: '2026-12-21T13:12:00+08:00', amount: 0.98, ref: 'PSG-7Q2K9F' }, legibility: 1 },
  { id: 'ev-card', type: 'card', title: 'Card transaction, Raffles City Carpark',
    fields: { carPark: 'RAFFLES CITY CARPARK', place: PLACES.rafflesCity, entry: null, exit: '2026-12-21T11:52:00+08:00', amount: 3.21, ref: 'VISA-8812-1152' }, legibility: 1 },
];

/* Existing claims, as the CRM would return them. */
function seedClaims() {
  return [
    {
      id: 'PK-47702', orderId: 'GF-20D-2L9X5', status: 'Reimbursed', amount: 3.80, channel: 'In-app',
      createdAt: '2026-12-20T19:11:00+08:00', evidence: [{ ...SAMPLE_EVIDENCE.find(e => e.id === 'ev-vivo'), uid: 'ev-vivo-seed', submittedAt: '2026-12-20T19:14:00+08:00', ruling: 'approve' }],
      decision: { outcome: 'approve', by: 'AI assistant', at: '2026-12-20T19:15:00+08:00', reason: 'Receipt matches order location and time; amount within limit.', sop: ['4.1', '4.2', '5.1'] },
      payout: { key: 'PK-47702:GF-20D-2L9X5', amount: 3.80, status: 'Credited', at: '2026-12-20T19:22:00+08:00' },
      transcript: [
        { who: 'ai', text: 'Hi Wei Jie, I\'m Grab\'s support assistant. I can see order GF-20D-2L9X5 from Haidilao Hot Pot at VivoCity. What do you need help with?' },
        { who: 'driver', text: 'I paid for parking at VivoCity, can I claim it?' },
        { who: 'ai', text: 'Yes. I\'ve opened claim PK-47702 and sent you a link to add the receipt.' },
        { who: 'sys', text: 'Receipt checked and approved. S$3.80 credited to Cash Wallet.' },
      ],
      escalation: null, contested: false, csat: 'yes',
      events: [
        { at: '2026-12-20T19:11:00+08:00', actor: 'AI assistant', action: 'Claim created', detail: 'Order GF-20D-2L9X5, in-app voice call' },
        { at: '2026-12-20T19:14:00+08:00', actor: 'Driver', action: 'Evidence submitted', detail: 'Car park receipt VC-339018' },
        { at: '2026-12-20T19:15:00+08:00', actor: 'AI assistant', action: 'Approved', detail: 'SOP v2.3 §4.1 §4.2 §5.1 passed' },
        { at: '2026-12-20T19:15:00+08:00', actor: 'System', action: 'Payout requested', detail: 'Idempotency key PK-47702:GF-20D-2L9X5' },
        { at: '2026-12-20T19:22:00+08:00', actor: 'System', action: 'Payout credited', detail: 'S$3.80 to Cash Wallet' },
      ],
    },
    {
      id: 'PK-48190', orderId: 'GF-21D-3M8T1', status: 'Awaiting Evidence', amount: null, channel: 'In-app',
      createdAt: '2026-12-21T10:52:00+08:00', evidence: [], decision: null, payout: null,
      transcript: [
        { who: 'ai', text: 'Hi Wei Jie, I\'m Grab\'s support assistant. I can see order GF-21D-3M8T1 from Ya Kun Kaya Toast at Tampines Mall. What do you need help with?' },
        { who: 'driver', text: 'I parked at Tampines Mall for this one. Can I get the parking back?' },
        { who: 'ai', text: 'Yes, this order qualifies. I\'ve opened claim PK-48190 and sent a link to your app to add the receipt.' },
        { who: 'sys', text: 'Call disconnected at 10:56 am. Claim and conversation saved.' },
      ],
      escalation: null, contested: false, csat: null,
      events: [
        { at: '2026-12-21T10:52:00+08:00', actor: 'AI assistant', action: 'Claim created', detail: 'Order GF-21D-3M8T1, in-app voice call' },
        { at: '2026-12-21T10:53:00+08:00', actor: 'System', action: 'Upload link sent', detail: 'grab://support/claims/PK-48190/evidence' },
        { at: '2026-12-21T10:56:00+08:00', actor: 'System', action: 'Call disconnected', detail: 'Claim kept in Awaiting Evidence' },
      ],
    },
  ];
}

function seedNotifications() {
  return [
    { id: 'n3', at: '2026-12-21T10:56:00+08:00', title: 'Your call ended unexpectedly', body: 'Your Ya Kun Kaya Toast claim is saved. Add the receipt any time.', claimId: 'PK-48190', link: 'evidence', read: false },
    { id: 'n2', at: '2026-12-21T10:53:00+08:00', title: 'Add your parking receipt', body: 'Ya Kun Kaya Toast, Tampines Mall. Add it by Thu 24 Dec, 10:33 am.', claimId: 'PK-48190', link: 'evidence', read: false },
    { id: 'n1', at: '2026-12-20T19:22:00+08:00', title: 'S$3.80 parking fee credited', body: 'Your Haidilao Hot Pot claim is paid to your Cash Wallet.', claimId: 'PK-47702', link: 'claim', read: true },
  ];
}

/* Guided demo scenarios for presenting the prototype. */
const SCENARIOS = [
  { id: 'a', title: 'Valid receipt, approved on the call', covers: 'Journey A; AC-01, AC-02, AC-03, AC-05', order: 'GF-21D-7K2Q4',
    steps: ['On the job, tap Get help, choose Parking fee, then Call in the app', 'Say yes to opening a claim, then add the receipt now', 'Pick the Chinatown Point receipt and send it'] },
  { id: 'later', title: 'Receipt sent later, checked after the call', covers: 'AC-04; FR-07, FR-08', order: 'GF-21D-7K2Q4',
    steps: ['Start a parking fee call for this job and open the claim', 'Say you\'ll add the receipt later', 'Tap the bell on Home, open the upload link and send the receipt'] },
  { id: 'drop', title: 'Call drops, claim resumes', covers: 'Edge case: call disconnects', order: 'GF-21D-7K2Q4',
    steps: ['Start a parking fee call for this job and open the claim', 'Press Simulate call drop in this bar', 'Tap Call back: the assistant picks up where it stopped'] },
  { id: 'b', title: 'No receipt photo, other proof accepted', covers: 'Journey B; AC-06; edge case: no photo', order: 'GF-21D-9P5W6',
    steps: ['Start a parking fee call for this job and open the claim', 'Say you didn\'t take a photo of the receipt', 'Send the card payment for Raffles City Carpark'] },
  { id: 'wrong', title: 'Receipt on the wrong claim, moved after checking', covers: 'AC-12; edge case: wrong ticket', order: 'GF-21D-7K2Q4',
    steps: ['Start a parking fee call for this job and open the claim', 'Pick the Tampines Mall receipt: the app says it belongs to the Ya Kun claim', 'Add it to Ya Kun, or send it anyway and confirm the move on the call'] },
  { id: 'c', title: 'Claim declined, driver contests, agent decides', covers: 'Journey C; AC-07, AC-09; FR-13, FR-14', order: 'GF-21D-6R3V2',
    steps: ['Start a parking fee call for this job and send the Jewel Changi receipt', 'It\'s declined: contest it and give your reason', 'Accept the transfer in the agent console and decide with a note'] },
  { id: 'amb', title: 'Amount over the limit, agent decides', covers: 'AC-08, AC-09; business rule: limits', order: 'GF-21D-4H1N8',
    steps: ['Start a parking fee call for this job and send the Marina Bay Sands receipt (S$12.80)', 'Choose to stay on the line', 'Accept the transfer in the agent console and approve with a note'] },
  { id: 'dup', title: 'Claim already exists, no new claim opened', covers: 'AC-11; edge case: duplicate', order: 'GF-20D-2L9X5',
    steps: ['On yesterday\'s Haidilao Hot Pot job, tap Get help and choose Parking fee', 'Call in the app', 'The assistant finds the paid claim and opens no new one'] },
  { id: 'auth', title: 'Driver not verified, no claim details shared', covers: 'Business rule: authentication; FR-03', order: 'GF-21D-7K2Q4', setup: 'authFail',
    steps: ['The app session has expired in this scenario', 'Start a parking fee call in the app for this job', 'The assistant shares no claim details and takes no money action. A phone call would verify by caller ID'] },
];
