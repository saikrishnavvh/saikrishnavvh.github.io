/* Voice layer for the demo.
   - Speech out: the assistant, the agent and (in simulated mode) the driver speak with the browser's
     speech synthesis, each with a different voice.
   - Speech in: in microphone mode the driver answers by speaking. The browser's speech recognition
     turns it into text, matchReply() maps the words to one of the answers the assistant is expecting,
     and each answer is recorded (MediaRecorder) so the agent can play it back.
   Everything stays in this browser tab. Chrome's speech recognition sends audio to Google to transcribe. */

const W = typeof window !== 'undefined' ? window : {};

/* ---------- Matching spoken words to the expected answers (mock language understanding) ---------- */
const REPLY_WORDS = {
  yes: ['yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'please', 'go ahead', 'open', 'correct', 'right', 'do it', 'sounds good', 'move it', 'can'],
  no: ['no', 'nope', 'nah', 'not now', "don't", 'dont', 'do not', 'keep it', 'this order', 'this claim', 'not that'],
  park: ['parking', 'park', 'car park', 'carpark', 'claim', 'reimburse', 'refund', 'fee', 'money back', 'get it back', 'paid'],
  park2: [],
  other: ['something else', 'another', 'different', 'other', 'not parking', 'not about parking'],
  now: ['now', 'add it', 'upload', 'ready', 'have it', 'send it', 'right now', 'retake', 'take it', 'okay', 'ok', 'yes', 'sure'],
  later: ['later', 'after', 'tomorrow', 'another time', 'busy', 'driving', 'not now', 'tonight'],
  nophoto: ['no photo', "didn't take", 'did not take', 'no receipt', 'lost', 'threw', 'no picture', "don't have the receipt", 'no slip', 'forgot'],
  altyes: ['yes', 'yeah', 'have', 'screenshot', 'card', 'parking.sg', 'parking sg', 'e-receipt', 'email', 'nets', 'send', 'sure', 'try'],
  altlater: ['look', 'later', 'not yet', 'find', 'check', 'tomorrow', 'bank', 'search'],
  altnone: ["can't", 'cannot', 'no proof', 'nothing', 'none', "don't have any", 'no way', 'not possible'],
  contest: ['contest', 'appeal', 'disagree', 'wrong', 'challenge', 'review', 'agent', 'person', 'human', 'not fair', 'unfair'],
  ok: ['ok', 'okay', 'thanks', 'thank', 'understand', 'fine', 'alright', 'all right', 'great', 'got it', 'bye', 'cool', 'noted'],
  r1: ['return', 'went back', 'wrong item', 'restaurant', 'customer asked', 'lost the receipt', 'lost it', 'paid'],
  r2: ['time', 'wrong time', 'clock', 'decision is wrong', 'wrong decision', 'unfair', 'mistake'],
  stay: ['stay', 'wait', 'hold', 'on the line', 'stay on'],
  notify: ['send', 'app', 'notification', 'decision', 'hang up', 'message', 'notify', "i'll wait", 'wait for'],
  connect: ['connect', 'talk', 'agent', 'person', 'now', 'yes', 'speak'],
  policy: ['what', 'which', 'policy', 'covered', 'how much', 'can i claim'],
  show: ['where', 'see', 'show', 'find', 'look'],
  r_yes: ['yes', 'yeah', 'yep', 'correct', 'right', 'sure'],
  r_no: ['no', 'nope', 'nah', 'not'],
  r_again: ['again', 'repeat', 'sorry', 'pardon', 'what', 'say that'],
};

function normalise(s) {
  return ' ' + String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'.\s-]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

/* Returns { k, score } for the best-matching expected answer, or null when it isn't clear. */
function matchReply(text, chips) {
  const t = normalise(text);
  if (t.trim().length === 0) return null;
  const scored = chips.map(ch => {
    let score = 0;
    for (const w of REPLY_WORDS[ch.k] || []) if (t.includes(' ' + w + ' ') || (w.includes(' ') && t.includes(w))) score += w.includes(' ') ? 2 : 1;
    // Words from the answer's own label count too, so new answers work without a word list.
    const label = normalise(ch.t).split(' ').filter(w => w.length > 3);
    for (const w of label) if (t.includes(' ' + w + ' ')) score += 0.5;
    // "No" at the start of a sentence is a strong signal; so is "yes".
    if (/^ (no|nope|nah)\b/.test(t) && REPLY_WORDS[ch.k] && REPLY_WORDS[ch.k].includes('no')) score += 2;
    if (/^ (yes|yeah|yep|sure|ok|okay)\b/.test(t) && REPLY_WORDS[ch.k] && REPLY_WORDS[ch.k].includes('yes')) score += 1.5;
    return { k: ch.k, score };
  }).sort((a, b) => b.score - a.score);
  if (!scored.length || scored[0].score < 1) return null;
  if (scored[1] && scored[1].score === scored[0].score) return null;   // tie: ask again rather than guess
  return scored[0];
}

/* ---------- Speech out ---------- */
const Voice = (() => {
  const store = { get() { try { return JSON.parse(W.localStorage.getItem('pk_voice') || 'null'); } catch (e) { return null; } },
    set(v) { try { W.localStorage.setItem('pk_voice', JSON.stringify(v)); } catch (e) {} } };
  const synth = W.speechSynthesis || null;
  const RecCtor = () => W.__FakeRecognition || W.SpeechRecognition || W.webkitSpeechRecognition || null;
  const canListen = () => !!RecCtor();
  const canSpeak = () => !!(synth && W.SpeechSynthesisUtterance);
  const saved = store.get();
  const S = { mode: saved && saved.mode ? saved.mode : (canListen() ? 'mic' : 'sim'), speaker: false };   // mode: 'mic' | 'sim' | 'off'
  const live = [];          // keep utterances referenced so Chrome doesn't drop their end events
  let micStream = null, currentRec = null, currentRecorder = null;

  function setMode(m) { S.mode = m; store.set({ mode: m }); if (m !== 'mic') stopListening(); }

  function pickVoices() {
    const all = canSpeak() ? synth.getVoices() : [];
    const en = all.filter(v => /^en(-|_|$)/i.test(v.lang));
    const pref = ['en-SG', 'en-GB', 'en-AU', 'en-IN', 'en-US'];
    en.sort((a, b) => (pref.indexOf(a.lang) + 99) % 99 - (pref.indexOf(b.lang) + 99) % 99);
    const byName = re => en.find(v => re.test(v.name));
    const assistant = byName(/Google UK English Female|Samantha|Karen|Serena|Kate/) || en[0];
    const agent = byName(/Moira|Tessa|Fiona|Google US English|Victoria/) || en.find(v => v !== assistant) || assistant;
    const driver = byName(/Daniel|Google UK English Male|Rishi|Aaron|Arthur|Fred/) || en.find(v => v !== assistant && v !== agent) || agent;
    return { assistant, agent, driver };
  }
  let voices = pickVoices();
  if (canSpeak()) synth.onvoiceschanged = () => { voices = pickVoices(); };

  /* Call volume follows the Speaker button: off = 10% of the system volume, on = full system volume. */
  const volume = () => (S.speaker ? 1 : 0.1);
  let speakGen = 0;

  /* Speaks text one sentence at a time, so a Speaker change applies from the next sentence.
     onWord(charIndex) follows along when the voice reports word boundaries. Always resolves. */
  function speak(text, role = 'assistant', onWord, opts = {}) {
    if (!canSpeak() || (S.mode === 'off' && !opts.force)) return Promise.resolve(false);
    const gen = speakGen;
    const parts = String(text).match(/[^.!?]+[.!?]*\s*/g) || [String(text)];
    let offset = 0, allOk = true;
    const one = (part, base) => new Promise(resolve => {
      const u = new W.SpeechSynthesisUtterance(part);
      const v = voices[role]; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
      u.rate = role === 'driver' ? 1.05 : 1.0;
      u.pitch = role === 'driver' ? 0.9 : role === 'agent' ? 1.1 : 1.0;
      u.volume = opts.volume != null ? opts.volume : volume();
      let done = false;
      const finish = ok => { if (done) return; done = true; clearTimeout(safety); live.splice(live.indexOf(u), 1); resolve(ok); };
      const safety = setTimeout(() => finish(false), 2000 + part.split(' ').length * 650);
      u.onboundary = e => { if (onWord && e.name !== 'sentence') onWord(base + e.charIndex); };
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      live.push(u);
      synth.speak(u);
    });
    return (async () => {
      for (const part of parts) {
        if (gen !== speakGen) return false;          // stopped
        allOk = (await one(part, offset)) && allOk;
        offset += part.length;
      }
      return allOk;
    })();
  }
  function stopSpeaking() { speakGen++; if (canSpeak()) synth.cancel(); }

  /* ---------- Speech in ---------- */
  async function ensureMic() {
    if (W.__FakeRecognition) return null;            // tests: no real microphone
    if (micStream && micStream.active) return micStream;
    if (!(W.navigator && navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return null;
    try { micStream = await navigator.mediaDevices.getUserMedia({ audio: true }); return micStream; }
    catch (e) { micStream = null; throw e; }
  }

  /* Listens for one answer. Resolves { text, audioUrl } or { error }. */
  function listen({ onInterim } = {}) {
    return new Promise(resolve => {
      const Ctor = RecCtor();
      if (!Ctor) return resolve({ error: 'unsupported' });
      const rec = new Ctor();
      rec.lang = 'en-SG'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      let finalText = '', error = null, chunks = [], recorder = null;
      if (micStream && W.MediaRecorder) {
        try { recorder = new MediaRecorder(micStream); recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); }; recorder.start(); } catch (e) { recorder = null; }
      }
      currentRec = rec; currentRecorder = recorder;
      rec.onresult = e => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript;
        }
        if (onInterim) onInterim((finalText + ' ' + interim).trim());
      };
      rec.onerror = e => { error = e.error || 'error'; };
      rec.onend = () => {
        currentRec = null;
        const done = audioUrl => resolve(finalText.trim() ? { text: finalText.trim(), audioUrl } : { error: error || 'no-speech', audioUrl });
        if (recorder && recorder.state !== 'inactive') {
          recorder.onstop = () => { currentRecorder = null; done(chunks.length ? URL.createObjectURL(new Blob(chunks, { type: chunks[0].type || 'audio/webm' })) : null); };
          recorder.stop();
        } else done(W.__FakeRecognition && finalText.trim() ? 'fake:recording' : null);
      };
      try { rec.start(); } catch (e) { resolve({ error: 'start-failed' }); }
    });
  }
  function stopListening() {
    if (currentRec) { try { currentRec.abort(); } catch (e) {} currentRec = null; }
    if (currentRecorder && currentRecorder.state !== 'inactive') { try { currentRecorder.stop(); } catch (e) {} }
  }
  function stopAll() { stopSpeaking(); stopListening(); }
  function releaseMic() { if (micStream) { micStream.getTracks().forEach(t => t.stop()); micStream = null; } }

  return { S, setMode, volume, speak, stopSpeaking, listen, stopListening, stopAll, ensureMic, releaseMic, canListen, canSpeak, voices: () => voices };
})();

if (typeof module !== 'undefined') module.exports = { matchReply, normalise };
